import catalogSeed from '../data/liaoning-catalog-seed.json'
import producersSeed from '../data/liaoning-producers-seed.json'
import { cityToSlug, slugToCity } from '../utils/cities'

export type SourceRef = {
  title: string
  url: string | null
  publisher?: string | null
  date?: string | null
}

export type Product = {
  id: string
  name: string
  city: string
  category: string
  seasonMonths: number[]
  verificationStatus: 'sourced' | 'estimated' | 'unknown'
  sources: SourceRef[]
  giOrCatalogNotes?: string
  reviewStatus: string
  summary: string
  county?: string | null
}

export type Producer = {
  id: string
  name: string
  isSample: boolean
  sampleKind: string
  uiLabel: string
  orgType: string
  location: {
    text: string
    lat: number
    lng: number
    precision: string
    precisionNote: string
  }
  videoUrl: string | null
  videoNote: string
  externalLinks: { title: string; url: string }[]
  products: string[]
  shortStory: string
  storySource: string
}

const products = catalogSeed.products as Product[]
const producers = producersSeed.producers as Producer[]

function chinaMonth(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    month: 'numeric'
  }).formatToParts(now)
  return Number(parts.find((p) => p.type === 'month')?.value || 1)
}

export function useCatalog() {
  const currentMonth = chinaMonth()

  const isInSeason = (product: Product) =>
    product.verificationStatus !== 'unknown' && product.seasonMonths.includes(currentMonth)

  const seasonLabel = (product: Product) => {
    if (product.verificationStatus === 'unknown') return '季节未核验'
    if (!isInSeason(product)) return null
    if (product.verificationStatus === 'sourced') return '当季·有来源'
    return '当季·待核验'
  }

  const reviewLabel = (product: Product) => {
    if (product.reviewStatus === 'pending_manual_review') return '待人工审核'
    return product.reviewStatus
  }

  const getProduct = (id: string) => products.find((p) => p.id === id)

  const getProducer = (id: string) => producers.find((p) => p.id === id)

  const productsForCity = (city: string) => products.filter((p) => p.city === city)

  const productsForCitySlug = (slug: string) => productsForCity(slugToCity(slug))

  const producersForProduct = (productId: string) =>
    producers.filter((p) => p.products.includes(productId))

  const productsForProducer = (producer: Producer) =>
    producer.products.map((id) => getProduct(id)).filter(Boolean) as Product[]

  const inSeasonNow = products.filter(isInSeason)

  const byMonth = (month: number) =>
    products.filter(
      (p) => p.verificationStatus !== 'unknown' && p.seasonMonths.includes(month)
    )

  const cities = [...new Set(products.map((p) => p.city))].sort((a, b) =>
    a.localeCompare(b, 'zh-CN')
  )

  const categories = [...new Set(products.map((p) => p.category))].sort((a, b) =>
    a.localeCompare(b, 'zh-CN')
  )

  const meta = catalogSeed.meta
  const producerMeta = producersSeed.meta

  return {
    products,
    producers,
    meta,
    producerMeta,
    currentMonth,
    isInSeason,
    seasonLabel,
    reviewLabel,
    getProduct,
    getProducer,
    productsForCity,
    productsForCitySlug,
    producersForProduct,
    productsForProducer,
    inSeasonNow,
    byMonth,
    cities,
    categories,
    cityToSlug,
    slugToCity
  }
}
