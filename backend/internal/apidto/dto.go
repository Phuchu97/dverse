// Package apidto defines request/response types for Swagger/OpenAPI documentation.
package apidto

import (
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
)

// --- Common ---

type ErrorResponse struct {
	Message string `json:"message" example:"invalid request"`
}

type MessageResponse struct {
	Message string `json:"message" example:"updated"`
}

// --- Health ---

type HealthResponse struct {
	Status  string `json:"status" example:"ok"`
	Service string `json:"service" example:"dverse-api"`
}

// --- Auth ---

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email" example:"admin@dverse.local"`
	Password string `json:"password" binding:"required,min=6" example:"admin123"`
}

type AuthUser struct {
	ID          string   `json:"id" example:"00000000-0000-0000-0000-000000000001"`
	Name        string   `json:"name" example:"Super Admin"`
	Email       string   `json:"email" example:"admin@dverse.local"`
	Role        string   `json:"role" example:"Super Admin"`
	Permissions []string `json:"permissions" example:"series.view,chapter.publish"`
	CPIDs       []string `json:"cpIds"`
	Exp         int64    `json:"exp,omitempty" example:"1719859200000"`
}

type LoginResponse struct {
	AccessToken string   `json:"accessToken" example:"eyJhbGciOiJIUzI1NiIs..."`
	User        AuthUser `json:"user"`
}

type MeResponse struct {
	ID          string   `json:"id"`
	Name        string   `json:"name"`
	Email       string   `json:"email"`
	AvatarURL   string   `json:"avatarUrl,omitempty"`
	Role        string   `json:"role"`
	Permissions []string `json:"permissions"`
	CPIDs       []string `json:"cpIds"`
}

// --- Dashboard ---

type DashboardStats = repository.DashboardStats

type CPStats = repository.CPSummary

// --- Content Provider ---

type ContentProviderRequest struct {
	Name                string   `json:"name" example:"Demo Publisher"`
	LogoURL             string   `json:"logoUrl,omitempty"`
	ContactEmail        string   `json:"contactEmail,omitempty" example:"contact@publisher.com"`
	ContactPhone        string   `json:"contactPhone,omitempty"`
	RevenueSharePercent *float64 `json:"revenueSharePercent,omitempty" example:"70"`
	ContractFileURL     string   `json:"contractFileUrl,omitempty"`
	Status              string   `json:"status,omitempty" example:"active" enums:"active,inactive,suspended"`
	SpecialtyTags       []string `json:"specialtyTags,omitempty"`
}

type CPStatusRequest struct {
	Status string `json:"status" binding:"required" example:"active" enums:"active,inactive,suspended"`
}

type CPStorageStats struct {
	PageCount int64 `json:"pageCount" example:"1250"`
	StorageKb int64 `json:"storageKb" example:"512000"`
}

// --- Taxonomy ---

type NameRequest struct {
	Name string `json:"name" binding:"required" example:"Romance"`
}

// --- Series ---

type SeriesListRequest struct {
	CPID       string   `json:"cpId,omitempty"`
	Status     string   `json:"status,omitempty" example:"ongoing" enums:"ongoing,completed,hiatus"`
	Search     string   `json:"search,omitempty"`
	GenreID    string   `json:"genreId,omitempty"`
	GenreIDs   []string `json:"genreIds,omitempty"`
	TropeIDs   []string `json:"tropeIds,omitempty"`
	MoodIDs    []string `json:"moodIds,omitempty"`
	Format     string   `json:"format,omitempty" example:"webtoon"`
	DateFrom   string   `json:"dateFrom,omitempty" example:"2024-01-01T00:00:00Z"`
	DateTo     string   `json:"dateTo,omitempty" example:"2024-12-31T23:59:59Z"`
	IsArchived *bool    `json:"isArchived,omitempty"`
	Sort       string   `json:"sort,omitempty" example:"created_at_desc"`
	Page       int      `json:"page,omitempty" example:"1"`
	PerPage    int      `json:"perPage,omitempty" example:"20"`
}

type SeriesRequest struct {
	ContentProviderID  string   `json:"contentProviderId" example:"00000000-0000-0000-0000-000000000001"`
	TitleVN            string   `json:"titleVn" example:"Tên truyện"`
	TitleEN            string   `json:"titleEn,omitempty"`
	Slug               string   `json:"slug,omitempty" example:"ten-truyen"`
	Author             string   `json:"author,omitempty"`
	Artist             string   `json:"artist,omitempty"`
	SynopsisVN         string   `json:"synopsisVn,omitempty"`
	SynopsisEN         string   `json:"synopsisEn,omitempty"`
	ThumbnailURL       string   `json:"thumbnailUrl,omitempty"`
	BannerURL          string   `json:"bannerUrl,omitempty"`
	Status             string   `json:"status,omitempty" example:"ongoing" enums:"ongoing,completed,hiatus"`
	AgeRating          string   `json:"ageRating,omitempty" example:"13+"`
	ContentWarning     []string `json:"contentWarning,omitempty"`
	GenreIDs           []string `json:"genreIds,omitempty"`
	TropeIDs           []string `json:"tropeIds,omitempty"`
	MoodIDs            []string `json:"moodIds,omitempty"`
	SeoSlug            string   `json:"seoSlug,omitempty"`
	SeoMetaDescription string   `json:"seoMetaDescription,omitempty"`
}

type SeriesListResponse struct {
	Items []models.Series `json:"items"`
	Total int64           `json:"total" example:"42"`
}

type SeriesPatchRequest struct {
	TitleVN            *string  `json:"titleVn,omitempty"`
	TitleEN            *string  `json:"titleEn,omitempty"`
	Slug               *string  `json:"slug,omitempty"`
	Author             *string  `json:"author,omitempty"`
	Artist             *string  `json:"artist,omitempty"`
	SynopsisVN         *string  `json:"synopsisVn,omitempty"`
	SynopsisEN         *string  `json:"synopsisEn,omitempty"`
	ThumbnailURL       *string  `json:"thumbnailUrl,omitempty"`
	BannerURL          *string  `json:"bannerUrl,omitempty"`
	Status             *string  `json:"status,omitempty"`
	AgeRating          *string  `json:"ageRating,omitempty"`
	SeoSlug            *string  `json:"seoSlug,omitempty"`
	SeoMetaDescription *string  `json:"seoMetaDescription,omitempty"`
	CommentEnabled     *bool    `json:"commentEnabled,omitempty"`
	GenreIDs           []string `json:"genreIds,omitempty"`
	TropeIDs           []string `json:"tropeIds,omitempty"`
	MoodIDs            []string `json:"moodIds,omitempty"`
}

// --- Chapter ---

type ChapterListRequest struct {
	SeriesID string   `json:"seriesId,omitempty"`
	CPID     string   `json:"cpId,omitempty"`
	Statuses []string `json:"statuses,omitempty" example:"draft,pending_review"`
	Format   string   `json:"format,omitempty" example:"webtoon" enums:"webtoon,novel,pdf"`
	Search   string   `json:"search,omitempty"`
	DateFrom string   `json:"dateFrom,omitempty"`
	DateTo   string   `json:"dateTo,omitempty"`
	Page     int      `json:"page,omitempty" example:"1"`
	PerPage  int      `json:"perPage,omitempty" example:"20"`
}

type ChapterRequest struct {
	TitleVN        string   `json:"titleVn,omitempty" example:"Chương 1"`
	TitleEN        string   `json:"titleEn,omitempty"`
	ChapterNumber  int      `json:"chapterNumber" example:"1"`
	VolumeNumber   *int     `json:"volumeNumber,omitempty"`
	Format         string   `json:"format,omitempty" example:"webtoon" enums:"webtoon,novel,pdf"`
	UnlockType     string   `json:"unlockType,omitempty" example:"free" enums:"free,coin,wff"`
	CoinPrice      int      `json:"coinPrice,omitempty" example:"0"`
	WffDays        *int     `json:"wffDays,omitempty"`
	PreviewPages   *int     `json:"previewPagesCount,omitempty"`
	PreviewPercent *float64 `json:"previewPercent,omitempty"`
}

type ChapterPatchRequest struct {
	TitleVN           *string  `json:"titleVn,omitempty"`
	TitleEN           *string  `json:"titleEn,omitempty"`
	Format            *string  `json:"format,omitempty"`
	UnlockType        *string  `json:"unlockType,omitempty"`
	CoinPrice         *int     `json:"coinPrice,omitempty"`
	WffDays           *int     `json:"wffDays,omitempty"`
	PreviewPagesCount *int     `json:"previewPagesCount,omitempty"`
	PreviewPercent    *float64 `json:"previewPercent,omitempty"`
	SpecialTag        *string  `json:"specialTag,omitempty"`
}

type ReorderPagesRequest struct {
	PageIDs []string `json:"pageIds" example:"uuid1,uuid2,uuid3"`
}

type RejectChapterRequest struct {
	Reason string `json:"reason,omitempty" example:"Pages out of order"`
}

type ScheduleChapterRequest struct {
	ScheduledAt string `json:"scheduledAt" example:"2024-07-01T10:00:00Z"`
}

type UploadPagesResponse struct {
	Pages    []models.ChapterPage `json:"pages"`
	Warnings []string             `json:"warnings,omitempty"`
}

type TextContentRequest struct {
	Content string `json:"content" example:"Nội dung chương novel..."`
}

type ChapterListResponse struct {
	Items []models.Chapter `json:"items"`
	Total int64            `json:"total"`
}

// --- App Users ---

type AppUserListRequest struct {
	Status  string `json:"status,omitempty" example:"active" enums:"active,banned,suspended"`
	Search  string `json:"search,omitempty"`
	Page    int    `json:"page,omitempty" example:"1"`
	PerPage int    `json:"perPage,omitempty" example:"20"`
}

type AppUserListResponse struct {
	Items []models.AppUser `json:"items"`
	Total int64            `json:"total"`
}

type StatusRequest struct {
	Status string `json:"status" binding:"required" example:"active" enums:"active,banned,suspended"`
}

type BanUserRequest struct {
	Reason      string `json:"reason,omitempty" example:"Spam comments"`
	BanType     string `json:"banType,omitempty" example:"permanent" enums:"permanent,temporary"`
	BannedUntil string `json:"bannedUntil,omitempty" example:"2024-12-31T23:59:59Z"`
}

// --- CMS Users ---

type CmsUserRequest struct {
	Name     string `json:"name" example:"Editor User"`
	Email    string `json:"email" example:"editor@dverse.local"`
	Password string `json:"password,omitempty" example:"password123"`
	RoleID   string `json:"roleId" example:"00000000-0000-0000-0000-000000000004"`
	Status   string `json:"status,omitempty" example:"active" enums:"active,inactive"`
}

type CPAssignRequest struct {
	CPIDs []string `json:"cpIds" example:"00000000-0000-0000-0000-000000000001"`
}

type CPAssignmentsResponse struct {
	CPIDs []string `json:"cpIds"`
}

type ResetPasswordRequest struct {
	Password string `json:"password" example:"newpassword123"`
}

// --- Roles ---

type RoleRequest struct {
	Name string `json:"name" example:"Custom Editor"`
}

type RolePermsRequest struct {
	PermissionIDs []string `json:"permissionIds"`
}

// --- Upload ---

type UploadResponse struct {
	URL       string `json:"url" example:"/api/v1/files/uploads/uuid_filename.jpg"`
	ObjectKey string `json:"objectKey" example:"uploads/uuid_filename.jpg"`
	FileName  string `json:"fileName" example:"cover.jpg"`
	Size      int64  `json:"size" example:"102400"`
}

// --- Workflow reference (for docs) ---

// ChapterStatus documents allowed chapter workflow states.
// draft → pending_review → approved → published | scheduled
// published ↔ hidden
type ChapterStatus string

const (
	ChapterStatusDraft         ChapterStatus = "draft"
	ChapterStatusPendingReview ChapterStatus = "pending_review"
	ChapterStatusApproved      ChapterStatus = "approved"
	ChapterStatusScheduled     ChapterStatus = "scheduled"
	ChapterStatusPublished     ChapterStatus = "published"
	ChapterStatusHidden        ChapterStatus = "hidden"
)

// PermissionCodes lists RBAC permission codes used by the CMS API.
type PermissionCodes struct {
	CPView         string `example:"cp_management.view"`
	SeriesView     string `example:"series.view"`
	ChapterEdit    string `example:"chapter.edit"`
	ChapterApprove string `example:"chapter.approve"`
}
