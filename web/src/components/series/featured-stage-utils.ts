import type { HeroBannerItem, SeriesCard } from '@/lib/api/types'
import { resolveSeriesRating } from '@/components/ui/star-rating'

export type StageSpotlight = {
  id: string
  title: string
  subtitle?: string
  imageUrl: string
  href: string
  readHref: string
  rating?: number
  ratingCount?: number
  viewCount?: number
  chapterLabel?: string
  formatLabel?: string
}

function seriesToSpotlight(series: SeriesCard): StageSpotlight {
  const readHref =
    series.latestChapter != null
      ? `/chuong/${series.latestChapter.id}`
      : `/truyen/${series.slug}`

  const formatLabel =
    series.format === 'light_novel' || series.format === 'novel' || series.format === 'text'
      ? 'Light novel'
      : 'Manga'

  return {
    id: series.id,
    title: series.titleVn,
    subtitle: series.synopsisVn?.slice(0, 110) || series.author,
    imageUrl: series.bannerUrl ?? series.thumbnailUrl ?? '',
    href: `/truyen/${series.slug}`,
    readHref,
    rating: resolveSeriesRating(series),
    ratingCount: series.ratingCount,
    viewCount: series.viewCount,
    chapterLabel: series.latestChapter
      ? `Ch. ${series.latestChapter.chapterNumber}`
      : undefined,
    formatLabel,
  }
}

function bannerToSpotlight(banner: HeroBannerItem): StageSpotlight {
  return {
    id: banner.id,
    title: banner.title,
    subtitle: banner.subtitle,
    imageUrl: banner.imageUrl,
    href: banner.href || '#',
    readHref: banner.href || '#',
  }
}

/** Nhóm spotlight 3-up: 1 primary + tối đa 2 satellite */
export function buildStageSets(
  banners: HeroBannerItem[],
  featured: SeriesCard[]
): StageSpotlight[][] {
  const sets: StageSpotlight[][] = []
  const featuredSpots = featured.map(seriesToSpotlight).filter((s) => s.imageUrl)

  if (banners.length > 0) {
    const bannerSpot = bannerToSpotlight(banners[0])
    if (bannerSpot.imageUrl) {
      sets.push([bannerSpot, ...featuredSpots.slice(0, 2)])
    }
    const rest = featuredSpots.slice(2)
    for (let i = 0; i < rest.length; i += 3) {
      const chunk = rest.slice(i, i + 3)
      if (chunk.length > 0) sets.push(chunk)
    }
  } else if (featuredSpots.length > 0) {
    for (let i = 0; i < featuredSpots.length; i += 3) {
      sets.push(featuredSpots.slice(i, i + 3))
    }
  }

  return sets.filter((set) => set.length > 0)
}
