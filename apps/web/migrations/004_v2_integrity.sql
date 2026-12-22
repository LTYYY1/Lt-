-- One-time operator bootstrap, and composite foreign keys for producer relations.
-- The bootstrap secret is never stored here. This table only records that init already happened.

CREATE TABLE IF NOT EXISTS platform_bootstrap (
  singleton integer PRIMARY KEY CHECK (singleton = 1),
  completed_at timestamptz NOT NULL DEFAULT now(),
  completed_by text
);

INSERT INTO platform_bootstrap (singleton)
SELECT 1
WHERE EXISTS (SELECT 1 FROM platform_roles WHERE role = 'admin')
ON CONFLICT (singleton) DO NOTHING;

CREATE UNIQUE INDEX IF NOT EXISTS ux_offering_id_org
  ON producer_offerings (id, org_id);

CREATE UNIQUE INDEX IF NOT EXISTS ux_offering_id_org_product
  ON producer_offerings (id, org_id, public_product_id);

CREATE TABLE IF NOT EXISTS base_org_membership (
  base_id text NOT NULL REFERENCES bases(id),
  org_id text NOT NULL REFERENCES organizations(id),
  PRIMARY KEY (base_id, org_id)
);

INSERT INTO base_org_membership (base_id, org_id)
SELECT DISTINCT base_id, org_id FROM base_parties
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION sync_base_org_membership()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO base_org_membership (base_id, org_id)
    VALUES (NEW.base_id, NEW.org_id)
    ON CONFLICT DO NOTHING;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' THEN
    IF NOT EXISTS (
      SELECT 1 FROM base_parties
      WHERE base_id = OLD.base_id AND org_id = OLD.org_id
    ) THEN
      DELETE FROM base_org_membership
      WHERE base_id = OLD.base_id AND org_id = OLD.org_id;
    END IF;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_base_parties_membership ON base_parties;
CREATE TRIGGER trg_base_parties_membership
AFTER INSERT OR DELETE ON base_parties
FOR EACH ROW
EXECUTE FUNCTION sync_base_org_membership();

ALTER TABLE offering_base_relations ADD COLUMN IF NOT EXISTS org_id text;

UPDATE offering_base_relations AS rel
SET org_id = offering.org_id
FROM producer_offerings AS offering
WHERE rel.offering_id = offering.id
  AND rel.org_id IS NULL;

ALTER TABLE offering_base_relations ALTER COLUMN org_id SET NOT NULL;

ALTER TABLE offering_base_relations
  DROP CONSTRAINT IF EXISTS fk_rel_offering_org;
ALTER TABLE offering_base_relations
  ADD CONSTRAINT fk_rel_offering_org
  FOREIGN KEY (offering_id, org_id) REFERENCES producer_offerings (id, org_id);

ALTER TABLE offering_base_relations
  DROP CONSTRAINT IF EXISTS fk_rel_base_org;
ALTER TABLE offering_base_relations
  ADD CONSTRAINT fk_rel_base_org
  FOREIGN KEY (base_id, org_id) REFERENCES base_org_membership (base_id, org_id);

ALTER TABLE production_records
  DROP CONSTRAINT IF EXISTS fk_record_offering_org;
ALTER TABLE production_records
  ADD CONSTRAINT fk_record_offering_org
  FOREIGN KEY (offering_id, org_id) REFERENCES producer_offerings (id, org_id);

ALTER TABLE production_records
  DROP CONSTRAINT IF EXISTS fk_record_offering_product;
ALTER TABLE production_records
  ADD CONSTRAINT fk_record_offering_product
  FOREIGN KEY (offering_id, org_id, public_product_id)
  REFERENCES producer_offerings (id, org_id, public_product_id);

ALTER TABLE production_records
  DROP CONSTRAINT IF EXISTS fk_record_base_org;
ALTER TABLE production_records
  ADD CONSTRAINT fk_record_base_org
  FOREIGN KEY (base_id, org_id) REFERENCES base_org_membership (base_id, org_id);

ALTER TABLE supply_listings
  DROP CONSTRAINT IF EXISTS fk_supply_offering_org;
ALTER TABLE supply_listings
  ADD CONSTRAINT fk_supply_offering_org
  FOREIGN KEY (offering_id, org_id) REFERENCES producer_offerings (id, org_id);

ALTER TABLE supply_listings
  DROP CONSTRAINT IF EXISTS fk_supply_base_org;
ALTER TABLE supply_listings
  ADD CONSTRAINT fk_supply_base_org
  FOREIGN KEY (base_id, org_id) REFERENCES base_org_membership (base_id, org_id);
