package router

import (
	"context"

	"github.com/dverse/backend/internal/auth"
	"github.com/dverse/backend/internal/cache"
	"github.com/dverse/backend/internal/config"
	apphandler "github.com/dverse/backend/internal/handler/app"
	cmshandler "github.com/dverse/backend/internal/handler/cms"
	"github.com/dverse/backend/internal/handlers"
	"github.com/dverse/backend/internal/middleware"
	"github.com/dverse/backend/internal/repository"
	"github.com/dverse/backend/internal/service"
	"github.com/dverse/backend/internal/storage"
	"github.com/gin-gonic/gin"
	swaggerFiles "github.com/swaggo/files"
	ginSwagger "github.com/swaggo/gin-swagger"
	"gorm.io/gorm"

	_ "github.com/dverse/backend/docs"
)

func Setup(cfg *config.Config, db *gorm.DB, redisCache *cache.RedisCache, minioStorage *storage.MinioStorage) *gin.Engine {
	if cfg.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery(), middleware.CORS(cfg.CORSOrigins))

	authSvc := auth.NewService(cfg)
	repo := repository.New(db)
	healthHandler := handlers.NewHealthHandler()

	// notifications: FCM push (nil-safe when not configured) + in-app feed
	fcmClient := service.NewFCMClient(context.Background(), cfg.FirebaseCredentialsPath, cfg.FirebaseProjectID)
	notifSvc := service.NewNotificationService(repo, fcmClient)

	authHandler := cmshandler.NewAuthHandler(repo, authSvc, redisCache)
	cpHandler := cmshandler.NewContentProviderHandler(repo)
	seriesHandler := cmshandler.NewSeriesHandler(repo, notifSvc)
	chapterHandler := cmshandler.NewChapterHandler(repo, minioStorage, notifSvc)
	appUserHandler := cmshandler.NewAppUserHandler(repo)
	cmsUserHandler := cmshandler.NewCmsUserHandler(repo)
	roleHandler := cmshandler.NewRoleHandler(repo, redisCache)
	taxonomyHandler := cmshandler.NewTaxonomyHandler(repo)
	metadataHandler := cmshandler.NewMetadataHandler(repo)
	layoutHandler := cmshandler.NewLayoutHandler(repo)
	moderationHandler := cmshandler.NewModerationHandler(repo)
	dashboardHandler := cmshandler.NewDashboardHandler(repo)
	uploadHandler := cmshandler.NewUploadHandler(minioStorage)
	systemHandler := cmshandler.NewSystemHandler(repo, redisCache, notifSvc)
	appHandler := apphandler.NewHandler(repo, authSvc, redisCache, cfg)

	// background schedule worker
	worker := service.NewScheduleWorker(repo, notifSvc)
	go worker.Run(context.Background())

	// background view-count flush worker (Redis -> Postgres)
	viewWorker := service.NewViewFlushWorker(repo, redisCache)
	go viewWorker.Run(context.Background())

	// background campaign worker (scheduled notification campaigns)
	campaignWorker := service.NewCampaignWorker(repo, notifSvc)
	go campaignWorker.Run(context.Background())

	r.GET("/health", healthHandler.Check)
	r.GET("/api/v1/health", healthHandler.Check)
	r.GET("/swagger/*any", ginSwagger.WrapHandler(swaggerFiles.Handler))

	v1 := r.Group("/api/v1")
	cms := v1.Group("/cms")
	{
		cms.POST("/auth/login", authHandler.Login)

		protected := cms.Group("")
		protected.Use(middleware.CmsAuth(authSvc, redisCache, repo))
		{
			protected.POST("/auth/logout", authHandler.Logout)
			protected.POST("/auth/logout-all", authHandler.LogoutAll)
			protected.GET("/auth/me", authHandler.Me)

			protected.GET("/dashboard/stats",
				middleware.RequireAnyPermission(authSvc, "analytics.view", "analytics.view_own_cp"),
				dashboardHandler.Stats)
			protected.GET("/dashboard/pending-chapters",
				middleware.RequireAnyPermission(authSvc, "analytics.view", "analytics.view_own_cp"),
				dashboardHandler.PendingChapters)
			protected.GET("/dashboard/cp/:id/stats",
				middleware.RequireAnyPermission(authSvc, "analytics.view", "analytics.view_own_cp"),
				dashboardHandler.CPStats)
			protected.GET("/dashboard/analytics/views-trend",
				middleware.RequireAnyPermission(authSvc, "analytics.view", "analytics.view_own_cp"),
				dashboardHandler.ViewsTrend)
			protected.GET("/dashboard/analytics/output-trend",
				middleware.RequireAnyPermission(authSvc, "analytics.view", "analytics.view_own_cp"),
				dashboardHandler.OutputTrend)
			protected.GET("/dashboard/analytics/dau-trend",
				middleware.RequirePermission(authSvc, "analytics.view"),
				dashboardHandler.DAUTrend)
			protected.GET("/dashboard/analytics/kpi",
				middleware.RequireAnyPermission(authSvc, "analytics.view", "analytics.view_own_cp"),
				dashboardHandler.KPI)
			protected.GET("/dashboard/analytics/completion-rate",
				middleware.RequireAnyPermission(authSvc, "analytics.view", "analytics.view_own_cp"),
				dashboardHandler.CompletionRate)
			protected.GET("/dashboard/analytics/top-series",
				middleware.RequireAnyPermission(authSvc, "analytics.view", "analytics.view_own_cp"),
				dashboardHandler.TopSeries)

			protected.GET("/content-providers", middleware.RequirePermission(authSvc, "cp_management.view"), cpHandler.List)
			protected.GET("/content-providers/export", middleware.RequirePermission(authSvc, "cp_management.view"), cpHandler.ExportCSV)
			protected.POST("/content-providers", middleware.RequirePermission(authSvc, "cp_management.create"), cpHandler.Create)
			protected.GET("/content-providers/:id", middleware.RequirePermission(authSvc, "cp_management.view"), cpHandler.Get)
			protected.GET("/content-providers/:id/summary", middleware.RequirePermission(authSvc, "cp_management.view"), cpHandler.Summary)
			protected.GET("/content-providers/:id/storage-stats", middleware.RequirePermission(authSvc, "cp_management.view"), cpHandler.StorageStats)
			protected.PUT("/content-providers/:id", middleware.RequirePermission(authSvc, "cp_management.edit"), cpHandler.Update)
			protected.PATCH("/content-providers/:id/status", middleware.RequirePermission(authSvc, "cp_management.edit"), cpHandler.PatchStatus)

			protected.GET("/genres", middleware.RequirePermission(authSvc, "metadata.view"), metadataHandler.ListGenres)
			protected.POST("/genres", middleware.RequirePermission(authSvc, "metadata.create"), metadataHandler.CreateGenre)
			protected.PUT("/genres/:id", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.UpdateGenre)
			protected.PATCH("/genres/:id/visibility", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.SetGenreVisibility)
			protected.DELETE("/genres/:id", middleware.RequirePermission(authSvc, "metadata.delete"), metadataHandler.DeleteGenre)

			protected.GET("/tropes", middleware.RequirePermission(authSvc, "metadata.view"), metadataHandler.ListTropes)
			protected.POST("/tropes", middleware.RequirePermission(authSvc, "metadata.create"), metadataHandler.CreateTrope)
			protected.PUT("/tropes/:id", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.UpdateTrope)
			protected.PATCH("/tropes/:id/visibility", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.SetTropeVisibility)
			protected.DELETE("/tropes/:id", middleware.RequirePermission(authSvc, "metadata.delete"), metadataHandler.DeleteTrope)

			protected.GET("/moods", middleware.RequirePermission(authSvc, "metadata.view"), metadataHandler.ListMoods)
			protected.POST("/moods", middleware.RequirePermission(authSvc, "metadata.create"), metadataHandler.CreateMood)
			protected.PUT("/moods/:id", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.UpdateMood)
			protected.PATCH("/moods/:id/visibility", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.SetMoodVisibility)
			protected.DELETE("/moods/:id", middleware.RequirePermission(authSvc, "metadata.delete"), metadataHandler.DeleteMood)

			protected.GET("/authors", middleware.RequirePermission(authSvc, "metadata.view"), metadataHandler.ListAuthors)
			protected.POST("/authors", middleware.RequirePermission(authSvc, "metadata.create"), metadataHandler.CreateAuthor)
			protected.PUT("/authors/:id", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.UpdateAuthor)
			protected.PATCH("/authors/:id/visibility", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.SetAuthorVisibility)
			protected.DELETE("/authors/:id", middleware.RequirePermission(authSvc, "metadata.delete"), metadataHandler.DeleteAuthor)

			protected.GET("/publishers", middleware.RequirePermission(authSvc, "metadata.view"), metadataHandler.ListPublishers)
			protected.POST("/publishers", middleware.RequirePermission(authSvc, "metadata.create"), metadataHandler.CreatePublisher)
			protected.PUT("/publishers/:id", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.UpdatePublisher)
			protected.PATCH("/publishers/:id/visibility", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.SetPublisherVisibility)
			protected.DELETE("/publishers/:id", middleware.RequirePermission(authSvc, "metadata.delete"), metadataHandler.DeletePublisher)

			protected.GET("/countries", middleware.RequirePermission(authSvc, "metadata.view"), metadataHandler.ListCountries)
			protected.POST("/countries", middleware.RequirePermission(authSvc, "metadata.create"), metadataHandler.CreateCountry)
			protected.PUT("/countries/:id", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.UpdateCountry)
			protected.PATCH("/countries/:id/visibility", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.SetCountryVisibility)
			protected.DELETE("/countries/:id", middleware.RequirePermission(authSvc, "metadata.delete"), metadataHandler.DeleteCountry)

			protected.GET("/translators", middleware.RequirePermission(authSvc, "metadata.view"), metadataHandler.ListTranslators)
			protected.POST("/translators", middleware.RequirePermission(authSvc, "metadata.create"), metadataHandler.CreateTranslator)
			protected.PUT("/translators/:id", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.UpdateTranslator)
			protected.PATCH("/translators/:id/visibility", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.SetTranslatorVisibility)
			protected.DELETE("/translators/:id", middleware.RequirePermission(authSvc, "metadata.delete"), metadataHandler.DeleteTranslator)

			protected.GET("/content-formats", middleware.RequirePermission(authSvc, "metadata.view"), metadataHandler.ListContentFormats)
			protected.PUT("/content-formats/:code", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.UpdateContentFormat)
			protected.PATCH("/content-formats/:code/visibility", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.SetContentFormatVisibility)
			protected.DELETE("/content-formats/:code", middleware.RequirePermission(authSvc, "metadata.delete"), metadataHandler.DeleteContentFormat)

			protected.GET("/age-ratings", middleware.RequirePermission(authSvc, "metadata.view"), metadataHandler.ListAgeRatings)
			protected.PUT("/age-ratings/:code", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.UpdateAgeRating)
			protected.PATCH("/age-ratings/:code/visibility", middleware.RequirePermission(authSvc, "metadata.edit"), metadataHandler.SetAgeRatingVisibility)
			protected.DELETE("/age-ratings/:code", middleware.RequirePermission(authSvc, "metadata.delete"), metadataHandler.DeleteAgeRating)

			// Legacy taxonomy list for series forms (visible entries only)
			protected.GET("/taxonomy/options", taxonomyHandler.ListOptions)

			protected.GET("/banners", middleware.RequirePermission(authSvc, "layout.view"), layoutHandler.ListBanners)
			protected.POST("/banners", middleware.RequirePermission(authSvc, "layout.create"), layoutHandler.CreateBanner)
			protected.PUT("/banners/reorder", middleware.RequirePermission(authSvc, "layout.edit"), layoutHandler.ReorderBanners)
			protected.PUT("/banners/:id", middleware.RequirePermission(authSvc, "layout.edit"), layoutHandler.UpdateBanner)
			protected.PATCH("/banners/:id/visibility", middleware.RequirePermission(authSvc, "layout.edit"), layoutHandler.SetBannerVisibility)
			protected.DELETE("/banners/:id", middleware.RequirePermission(authSvc, "layout.delete"), layoutHandler.DeleteBanner)

			protected.GET("/info-pages", middleware.RequirePermission(authSvc, "layout.view"), layoutHandler.ListInfoPages)
			protected.GET("/info-pages/:slug", middleware.RequirePermission(authSvc, "layout.view"), layoutHandler.GetInfoPage)
			protected.PUT("/info-pages/:slug", middleware.RequirePermission(authSvc, "layout.edit"), layoutHandler.UpdateInfoPage)

			protected.GET("/faq", middleware.RequirePermission(authSvc, "layout.view"), layoutHandler.ListFaq)
			protected.POST("/faq", middleware.RequirePermission(authSvc, "layout.create"), layoutHandler.CreateFaq)
			protected.PUT("/faq/reorder", middleware.RequirePermission(authSvc, "layout.edit"), layoutHandler.ReorderFaq)
			protected.PUT("/faq/:id", middleware.RequirePermission(authSvc, "layout.edit"), layoutHandler.UpdateFaq)
			protected.PATCH("/faq/:id/visibility", middleware.RequirePermission(authSvc, "layout.edit"), layoutHandler.SetFaqVisibility)
			protected.DELETE("/faq/:id", middleware.RequirePermission(authSvc, "layout.delete"), layoutHandler.DeleteFaq)

			protected.GET("/contact-settings", middleware.RequirePermission(authSvc, "layout.view"), layoutHandler.GetContactSettings)
			protected.PUT("/contact-settings", middleware.RequirePermission(authSvc, "layout.edit"), layoutHandler.UpdateContactSettings)
			protected.GET("/contact-messages", middleware.RequirePermission(authSvc, "layout.view"), layoutHandler.ListContactMessages)
			protected.PATCH("/contact-messages/:id", middleware.RequirePermission(authSvc, "layout.edit"), layoutHandler.PatchContactMessage)

			protected.GET("/reports", middleware.RequirePermission(authSvc, "moderation.view"), moderationHandler.ListReports)
			protected.GET("/reports/:id", middleware.RequirePermission(authSvc, "moderation.view"), moderationHandler.GetReport)
			protected.PATCH("/reports/:id", middleware.RequirePermission(authSvc, "moderation.edit"), moderationHandler.PatchReport)

			protected.GET("/forbidden-words", middleware.RequirePermission(authSvc, "moderation.view"), moderationHandler.ListForbiddenWords)
			protected.POST("/forbidden-words", middleware.RequirePermission(authSvc, "moderation.edit"), moderationHandler.CreateForbiddenWord)
			protected.POST("/forbidden-words/import", middleware.RequirePermission(authSvc, "moderation.import"), moderationHandler.ImportForbiddenWords)
			protected.PUT("/forbidden-words/:id", middleware.RequirePermission(authSvc, "moderation.edit"), moderationHandler.UpdateForbiddenWord)
			protected.DELETE("/forbidden-words/:id", middleware.RequirePermission(authSvc, "moderation.delete"), moderationHandler.DeleteForbiddenWord)

			protected.POST("/series/list", middleware.RequirePermission(authSvc, "series.view"), seriesHandler.List)
			protected.GET("/series/export", middleware.RequirePermission(authSvc, "series.view"), seriesHandler.ExportCSV)
			protected.POST("/series/export", middleware.RequirePermission(authSvc, "series.view"), seriesHandler.ExportCSVFiltered)
			protected.POST("/series", middleware.RequirePermission(authSvc, "series.create"), seriesHandler.Create)
			protected.GET("/series/:id/chapters", middleware.RequirePermission(authSvc, "chapter.view"), chapterHandler.ListBySeries)
			protected.PUT("/series/:id/chapters/reorder", middleware.RequirePermission(authSvc, "chapter.edit"), chapterHandler.ReorderChapters)
			protected.POST("/series/:id/chapters", middleware.RequirePermission(authSvc, "chapter.upload"), chapterHandler.Create)
			protected.POST("/series/:id/chapters/bulk-publish", middleware.RequirePermission(authSvc, "chapter.publish"), chapterHandler.BulkPublish)
			protected.PATCH("/series/:id", middleware.RequirePermission(authSvc, "series.edit"), seriesHandler.Patch)
			protected.PATCH("/series/:id/archive", middleware.RequirePermission(authSvc, "series.edit"), seriesHandler.Archive)
			protected.PATCH("/series/:id/unarchive", middleware.RequirePermission(authSvc, "series.edit"), seriesHandler.Unarchive)
			protected.POST("/series/:id/duplicate", middleware.RequirePermission(authSvc, "series.create"), seriesHandler.Duplicate)
			protected.GET("/series/:id/audit-logs", middleware.RequirePermission(authSvc, "series.view"), seriesHandler.AuditLogs)
			protected.GET("/series/:id/summary", middleware.RequirePermission(authSvc, "series.view"), seriesHandler.Summary)
			protected.GET("/series/:id/storage-stats", middleware.RequirePermission(authSvc, "series.view"), seriesHandler.StorageStats)
			protected.GET("/series/:id/related", middleware.RequirePermission(authSvc, "series.view"), seriesHandler.GetRelated)
			protected.PUT("/series/:id/related", middleware.RequirePermission(authSvc, "series.edit"), seriesHandler.PutRelated)
			protected.GET("/series/:id", middleware.RequirePermission(authSvc, "series.view"), seriesHandler.Get)
			protected.PUT("/series/:id", middleware.RequirePermission(authSvc, "series.edit"), seriesHandler.Update)
			protected.DELETE("/series/:id", middleware.RequirePermission(authSvc, "series.delete"), seriesHandler.Delete)

			protected.POST("/chapters/list", middleware.RequirePermission(authSvc, "chapter.view"), chapterHandler.List)
			protected.GET("/chapters/:id", middleware.RequirePermission(authSvc, "chapter.view"), chapterHandler.Get)
			protected.PUT("/chapters/:id", middleware.RequirePermission(authSvc, "chapter.edit"), chapterHandler.Update)
			protected.PATCH("/chapters/:id", middleware.RequirePermission(authSvc, "chapter.edit"), chapterHandler.Patch)
			protected.DELETE("/chapters/:id", middleware.RequirePermission(authSvc, "chapter.delete"), chapterHandler.Delete)
			protected.POST("/chapters/:id/pages", middleware.RequirePermission(authSvc, "chapter.upload"), chapterHandler.UploadPages)
			protected.PUT("/chapters/:id/pages/reorder", middleware.RequirePermission(authSvc, "chapter.edit"), chapterHandler.ReorderPages)
			protected.DELETE("/chapters/:id/pages/:pageId", middleware.RequirePermission(authSvc, "chapter.edit"), chapterHandler.DeletePage)
			protected.POST("/chapters/:id/submit", middleware.RequirePermission(authSvc, "chapter.edit"), chapterHandler.Submit)
			protected.POST("/chapters/:id/approve", middleware.RequirePermission(authSvc, "chapter.approve"), chapterHandler.Approve)
			protected.POST("/chapters/:id/reject", middleware.RequirePermission(authSvc, "chapter.approve"), chapterHandler.Reject)
			protected.POST("/chapters/:id/publish", middleware.RequirePermission(authSvc, "chapter.publish"), chapterHandler.Publish)
			protected.POST("/chapters/:id/unpublish", middleware.RequirePermission(authSvc, "chapter.publish"), chapterHandler.Unpublish)
			protected.POST("/chapters/:id/schedule", middleware.RequirePermission(authSvc, "chapter.schedule"), chapterHandler.Schedule)
			protected.POST("/chapters/:id/unschedule", middleware.RequirePermission(authSvc, "chapter.schedule"), chapterHandler.Unschedule)
			protected.GET("/chapters/:id/preview", middleware.RequirePermission(authSvc, "chapter.view"), chapterHandler.Preview)
			protected.GET("/chapters/:id/approval-logs", middleware.RequirePermission(authSvc, "chapter.view"), chapterHandler.ApprovalLogs)
			protected.GET("/chapters/:id/audit-logs", middleware.RequirePermission(authSvc, "chapter.view"), chapterHandler.AuditLogs)
			protected.GET("/chapters/:id/versions", middleware.RequirePermission(authSvc, "chapter.view"), chapterHandler.Versions)
			protected.PUT("/chapters/:id/text-content", middleware.RequirePermission(authSvc, "chapter.edit"), chapterHandler.PutTextContent)
			protected.GET("/chapters/:id/text-content", middleware.RequirePermission(authSvc, "chapter.view"), chapterHandler.GetTextContent)
			protected.POST("/chapters/:id/files", middleware.RequirePermission(authSvc, "chapter.upload"), chapterHandler.UploadFile)

			protected.POST("/app-users/list", middleware.RequirePermission(authSvc, "user.view"), appUserHandler.List)
			protected.GET("/app-users/:id", middleware.RequirePermission(authSvc, "user.view"), appUserHandler.Get)
			protected.PATCH("/app-users/:id/status", middleware.RequirePermission(authSvc, "user.ban"), appUserHandler.UpdateStatus)
			protected.POST("/app-users/:id/ban", middleware.RequirePermission(authSvc, "user.ban"), appUserHandler.Ban)

			protected.GET("/users", middleware.RequirePermission(authSvc, "cms_user.view"), cmsUserHandler.List)
			protected.POST("/users", middleware.RequirePermission(authSvc, "cms_user.create"), cmsUserHandler.Create)
			protected.PUT("/users/:id", middleware.RequirePermission(authSvc, "cms_user.edit"), cmsUserHandler.Update)
			protected.PATCH("/users/:id/status", middleware.RequirePermission(authSvc, "cms_user.edit"), cmsUserHandler.PatchStatus)
			protected.POST("/users/:id/reset-password", middleware.RequirePermission(authSvc, "cms_user.edit"), cmsUserHandler.ResetPassword)
			protected.GET("/users/:id/cp-assignments", middleware.RequirePermission(authSvc, "cms_user.view"), cmsUserHandler.GetCPAssignments)
			protected.PUT("/users/:id/cp-assignments", middleware.RequirePermission(authSvc, "cms_user.edit"), cmsUserHandler.SetCPAssignments)

			protected.GET("/roles", middleware.RequirePermission(authSvc, "cms_user.view"), roleHandler.List)
			protected.POST("/roles", middleware.RequirePermission(authSvc, "cms_user.edit"), roleHandler.Create)
			protected.PUT("/roles/:id", middleware.RequirePermission(authSvc, "cms_user.edit"), roleHandler.Update)
			protected.DELETE("/roles/:id", middleware.RequirePermission(authSvc, "cms_user.edit"), roleHandler.Delete)
			protected.GET("/permissions", middleware.RequirePermission(authSvc, "cms_user.view"), roleHandler.ListPermissions)
			protected.GET("/roles/permissions-matrix", middleware.RequirePermission(authSvc, "cms_user.view"), roleHandler.PermissionsMatrix)
			protected.PUT("/roles/:id/permissions", middleware.RequirePermission(authSvc, "cms_user.edit"), roleHandler.SetPermissions)

			protected.POST("/uploads", uploadHandler.Upload)

			// 9.1 notification campaigns + rules
			protected.GET("/system/campaigns", middleware.RequirePermission(authSvc, "notification.view"), systemHandler.ListCampaigns)
			protected.POST("/system/campaigns", middleware.RequirePermission(authSvc, "notification.send"), systemHandler.CreateCampaign)
			protected.GET("/system/campaigns/:id", middleware.RequirePermission(authSvc, "notification.view"), systemHandler.GetCampaign)
			protected.PATCH("/system/campaigns/:id", middleware.RequirePermission(authSvc, "notification.send"), systemHandler.UpdateCampaign)
			protected.DELETE("/system/campaigns/:id", middleware.RequirePermission(authSvc, "notification.send"), systemHandler.DeleteCampaign)
			protected.POST("/system/campaigns/:id/send", middleware.RequirePermission(authSvc, "notification.send"), systemHandler.SendCampaign)
			protected.GET("/system/notification-rules", middleware.RequirePermission(authSvc, "system.view"), systemHandler.ListNotificationRules)
			protected.PATCH("/system/notification-rules/:id", middleware.RequirePermission(authSvc, "system.edit"), systemHandler.UpdateNotificationRule)

			// 9.2 cache
			protected.POST("/system/cache/clear", middleware.RequirePermission(authSvc, "system.cache"), systemHandler.ClearCache)

			// 9.3 service links
			protected.GET("/system/service-links", middleware.RequirePermission(authSvc, "system.view"), systemHandler.ListServiceLinks)
			protected.POST("/system/service-links", middleware.RequirePermission(authSvc, "system.edit"), systemHandler.CreateServiceLink)
			protected.PUT("/system/service-links/reorder", middleware.RequirePermission(authSvc, "system.edit"), systemHandler.ReorderServiceLinks)
			protected.PUT("/system/service-links/:id", middleware.RequirePermission(authSvc, "system.edit"), systemHandler.UpdateServiceLink)
			protected.DELETE("/system/service-links/:id", middleware.RequirePermission(authSvc, "system.edit"), systemHandler.DeleteServiceLink)

			// 9.4 app settings
			protected.GET("/system/app-settings", middleware.RequirePermission(authSvc, "system.view"), systemHandler.GetAppSettings)
			protected.PUT("/system/app-settings", middleware.RequirePermission(authSvc, "system.edit"), systemHandler.UpdateAppSettings)
		}

		v1.GET("/files/*objectName", uploadHandler.Download)
	}

	app := v1.Group("/app")
	app.Use(middleware.AppAuth(authSvc, redisCache))
	{
		app.POST("/auth/guest", appHandler.Guest)
		app.POST("/auth/login", appHandler.Login)
		app.POST("/auth/register", appHandler.Register)
		app.POST("/auth/refresh", appHandler.Refresh)
		app.POST("/auth/oauth/google", appHandler.GoogleOAuth)
		app.POST("/auth/oauth/facebook", appHandler.FacebookOAuth)

		app.GET("/home", appHandler.Home)
		app.GET("/banners", appHandler.ListBanners)
		app.GET("/pages/:slug", appHandler.GetInfoPage)
		app.GET("/faq", appHandler.ListFaq)
		app.GET("/contact", appHandler.GetContact)
		app.POST("/contact", appHandler.SubmitContact)
		app.GET("/rankings", appHandler.ListRankings)
		app.GET("/genres", appHandler.ListGenres)
		app.GET("/series", appHandler.ListSeries)
		app.GET("/series/:slug", appHandler.GetSeries)
		app.GET("/series/:slug/chapters", appHandler.ListSeriesChapters)
		app.GET("/comments/series/:seriesId", appHandler.ListSeriesComments)
		app.GET("/chapters/:id", appHandler.GetChapter)
		app.GET("/chapters/:id/read", appHandler.ReadChapter)
		app.GET("/chapters/:id/preview", appHandler.PreviewChapter)

		app.GET("/chapters/:id/comments", appHandler.ListComments)
		app.GET("/ratings/series/:seriesId", appHandler.GetRating)

		app.GET("/config", appHandler.GetAppConfig)
		app.GET("/service-links", appHandler.ListServiceLinks)

		protected := app.Group("")
		protected.Use(middleware.RequireAppAuth())
		{
			protected.GET("/auth/me", appHandler.Me)
			protected.POST("/auth/logout", appHandler.Logout)

			protected.GET("/account", appHandler.GetProfile)
			protected.PATCH("/account", appHandler.UpdateProfile)
			protected.PATCH("/account/password", appHandler.UpdatePassword)
			protected.GET("/account/settings", appHandler.GetSettings)
			protected.PATCH("/account/settings", appHandler.UpdateSettings)

			protected.POST("/reading-progress", appHandler.UpsertProgress)
			protected.GET("/library", appHandler.ListLibrary)
			protected.GET("/library/reading", appHandler.ListReading)
			protected.GET("/library/completed", appHandler.ListCompleted)
			protected.DELETE("/library/reading/:seriesId", appHandler.DeleteProgress)

			protected.GET("/library/favorites", appHandler.ListFavorites)
			protected.POST("/library/favorites", appHandler.AddFavorite)
			protected.DELETE("/library/favorites/:seriesId", appHandler.RemoveFavorite)

			protected.GET("/following", appHandler.ListFollowing)
			protected.POST("/following", appHandler.FollowSeries)
			protected.DELETE("/following/:seriesId", appHandler.UnfollowSeries)

			protected.POST("/chapters/:id/comments", appHandler.CreateComment)
			protected.POST("/comments/series/:seriesId", appHandler.CreateSeriesComment)
			protected.PATCH("/comments/:id", appHandler.UpdateComment)
			protected.DELETE("/comments/:id", appHandler.DeleteComment)
			protected.POST("/comments/:id/reactions", appHandler.AddReaction)
			protected.DELETE("/comments/:id/reactions", appHandler.RemoveReaction)

			protected.PUT("/ratings/series/:seriesId", appHandler.UpsertRating)
			protected.POST("/reports", appHandler.CreateReport)

			protected.POST("/device-tokens", appHandler.RegisterDeviceToken)
			protected.DELETE("/device-tokens", appHandler.UnregisterDeviceToken)
			protected.GET("/notifications", appHandler.ListNotifications)
			protected.POST("/notifications/read", appHandler.MarkNotificationsRead)
		}
	}

	return r
}
