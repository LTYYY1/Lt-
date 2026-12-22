-- Allow an offering to change its public product in one transaction,
-- while its production records are updated to the same product before commit.
-- The foreign key still rejects a committed mismatch.

ALTER TABLE production_records DROP CONSTRAINT IF EXISTS fk_record_offering_product;
ALTER TABLE production_records
  ADD CONSTRAINT fk_record_offering_product
  FOREIGN KEY (offering_id, org_id, public_product_id)
  REFERENCES producer_offerings (id, org_id, public_product_id)
  DEFERRABLE INITIALLY IMMEDIATE;
