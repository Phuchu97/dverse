"use client";

import { useQuery } from "@tanstack/react-query";
import { Compass } from "lucide-react";
import { appApi } from "@/lib/api/app";
import { RevealSection } from "@/components/react-bits";
import {
  ContinueReadingSection,
  HOME_READING_LIMIT,
} from "@/components/series/continue-reading-section";
import { EditorialHotSection } from "@/components/series/editorial-hot-section";
import { FeaturedEditorialSection } from "@/components/series/featured-editorial-section";
import { FormatCatalogSection } from "@/components/series/format-catalog-section";
import {
  FollowingSection,
  HOME_FOLLOWING_LIMIT,
} from "@/components/series/following-section";
import { HeroBanner } from "@/components/series/hero-banner";
import {
  RankingMobileStrip,
  RankingSidebar,
} from "@/components/series/ranking-sidebar";
import { UpcomingSection } from "@/components/series/upcoming-section";
import { TrendingInfiniteSection } from "@/components/series/trending-infinite-section";
import { HomeSkeleton } from "@/components/series/home-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { PageTransition } from "@/lib/gsap/PageTransition";
import { CONTENT_SHELL } from "@/lib/layout";
import { cn } from "@/lib/utils";
import { useIsAuthenticated } from "@/stores/auth-store";

export default function HomePage() {
  const isAuth = useIsAuthenticated();
  const homeQuery = useQuery({
    queryKey: ["home"],
    queryFn: () => appApi.home(),
  });

  const followingQuery = useQuery({
    queryKey: ["following", "home", HOME_FOLLOWING_LIMIT],
    queryFn: () => appApi.listFollowing(1, HOME_FOLLOWING_LIMIT),
    enabled: isAuth,
  });

  const readingQuery = useQuery({
    queryKey: ["reading", "home", HOME_READING_LIMIT],
    queryFn: () => appApi.listReading(1, HOME_READING_LIMIT),
    enabled: isAuth,
  });

  const { data, isLoading, isError, refetch, isRefetching } = homeQuery;

  const bannersQuery = useQuery({
    queryKey: ["banners", "home_hero"],
    queryFn: () =>
      appApi.listBanners({ position: "home_hero", platform: "web" }),
  });

  const bannerItems = bannersQuery.data ?? [];
  const featuredItems =
    data?.blocks.find((b) => b.id === "featured")?.items ?? [];
  const trendingItems =
    data?.blocks.find((b) => b.id === "trending")?.items ?? [];
  const recentItems = data?.blocks.find((b) => b.id === "recent")?.items ?? [];
  const upcomingItems =
    data?.blocks.find((b) => b.id === "upcoming")?.items ?? [];

  const hasContent = (data?.blocks ?? []).some((b) => b.items.length > 0);
  const showLibraryCta = !isAuth;

  const hotFeaturedQuery = useQuery({
    queryKey: ["rankings", "favorites", 10],
    queryFn: () => appApi.rankings("favorites", 10),
    enabled: !isLoading && hasContent && trendingItems.length === 0,
  });

  // Không gate theo homeQuery: hai query này độc lập hoàn toàn, gate lại thì
  // chúng chỉ bắt đầu sau khi home xong → tạo đợt layout shift thứ hai.
  const mangaQuery = useQuery({
    queryKey: ["series", "home", "manga", 10],
    queryFn: () =>
      appApi.searchSeries({ format: "manga", sort: "rating", limit: 10 }),
  });

  const novelQuery = useQuery({
    queryKey: ["series", "home", "light_novel", 10],
    queryFn: () =>
      appApi.searchSeries({ format: "light_novel", sort: "rating", limit: 10 }),
  });

  const hotItems =
    trendingItems.length > 0
      ? trendingItems
      : (hotFeaturedQuery.data?.items ?? []);

  /**
   * Chờ TẤT CẢ query của khung đầu tiên rồi mới đổi skeleton → dữ liệu.
   * Mọi query chạy song song nên thời gian chờ = query chậm nhất, không phải
   * tổng. Đổi một lần thay vì 5 đợt pop-in là cách duy nhất hết giật.
   */
  const contentLoading =
    isLoading ||
    bannersQuery.isLoading ||
    mangaQuery.isLoading ||
    novelQuery.isLoading ||
    (isAuth && (readingQuery.isLoading || followingQuery.isLoading)) ||
    // hot: chỉ chờ khi home không trả trending (lúc đó mới cần query dự phòng)
    (!isLoading && hasContent && trendingItems.length === 0 && hotFeaturedQuery.isPending);

  return (
    <PageTransition className={cn(CONTENT_SHELL, "space-y-12 py-8 sm:py-10")}>
      {contentLoading && !isError && (
        <>
          <Skeleton className="aspect-[21/9] min-h-[200px] w-full rounded-2xl sm:min-h-[240px] md:min-h-[280px]" />
          <HomeSkeleton isAuth={isAuth} />
        </>
      )}

      {!contentLoading && bannerItems.length > 0 && (
        <RevealSection className="w-full" aria-label="Banner">
          <HeroBanner items={bannerItems} />
        </RevealSection>
      )}

      {isError && (
        <ErrorState
          title="Không tải được trang chủ"
          onRetry={() => refetch()}
          retrying={isRefetching}
        />
      )}

      {!contentLoading && !isError && !hasContent && (
        <EmptyState
          icon={Compass}
          title="Chưa có nội dung"
          description="Kho truyện đang được cập nhật. Quay lại sau nhé."
          action={{ label: "Tìm truyện", href: "/tim-kiem" }}
        />
      )}

      {/* contentLoading đã chờ xong mọi query của khung đầu, nên ở đây không
          còn skeleton lồng trong từng section — tất cả hiện cùng một lúc. */}
      {!contentLoading && hasContent && (
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_260px]">
          <div className="min-w-0 space-y-12">
            {isAuth && (
              <ContinueReadingSection items={readingQuery.data?.items ?? []} />
            )}

            {isAuth && (followingQuery.data?.items.length ?? 0) > 0 && (
              <FollowingSection items={followingQuery.data?.items ?? []} />
            )}

            {/* Boolean() bắt buộc: `0 && <jsx/>` trả về 0 và React in ra "0". */}
            {Boolean(
              mangaQuery.data?.items.length || novelQuery.data?.items.length
            ) && (
              <FormatCatalogSection
                manga={mangaQuery.data?.items ?? []}
                lightNovel={novelQuery.data?.items ?? []}
              />
            )}

            {hotItems.length > 0 && <EditorialHotSection items={hotItems} />}

            <RankingMobileStrip showLibraryCta={showLibraryCta} />

            {upcomingItems.length > 0 && (
              <UpcomingSection items={upcomingItems} />
            )}

            {featuredItems.length > 0 && (
              <FeaturedEditorialSection items={featuredItems} />
            )}

            <TrendingInfiniteSection fallbackItems={recentItems} />
          </div>

          <RankingSidebar
            showLibraryCta={showLibraryCta}
            className="hidden lg:block"
          />
        </div>
      )}
    </PageTransition>
  );
}
