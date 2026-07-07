package models

import (
	"time"

	"github.com/lib/pq"
)

type Role struct {
	ID        string    `json:"id" gorm:"type:uuid;primaryKey"`
	Name      string    `json:"name"`
	IsCustom  bool      `json:"isCustom" gorm:"column:is_custom"`
	CreatedAt time.Time `json:"createdAt" gorm:"column:created_at"`
}

func (Role) TableName() string { return "roles" }

type Permission struct {
	ID          string `json:"id" gorm:"type:uuid;primaryKey"`
	Code        string `json:"code"`
	Module      string `json:"module"`
	Description string `json:"description,omitempty"`
}

func (Permission) TableName() string { return "permissions" }

type CmsUser struct {
	ID            string    `json:"id" gorm:"type:uuid;primaryKey"`
	RoleID        string    `json:"roleId" gorm:"column:role_id;type:uuid"`
	Name          string    `json:"name"`
	Email         string    `json:"email"`
	PasswordHash  string    `json:"-" gorm:"column:password_hash"`
	AvatarURL     string    `json:"avatarUrl,omitempty" gorm:"column:avatar_url"`
	Phone         string    `json:"phone,omitempty"`
	TwoFAEnabled  bool      `json:"twoFaEnabled" gorm:"column:two_fa_enabled"`
	Status        string    `json:"status"`
	CreatedAt     time.Time `json:"createdAt" gorm:"column:created_at"`
	Role          *Role     `json:"role,omitempty" gorm:"foreignKey:RoleID"`
}

func (CmsUser) TableName() string { return "cms_users" }

type ContentProvider struct {
	ID                  string         `json:"id" gorm:"type:uuid;primaryKey"`
	Name                string         `json:"name"`
	LogoURL             string         `json:"logoUrl,omitempty" gorm:"column:logo_url"`
	ContactEmail        string         `json:"contactEmail,omitempty" gorm:"column:contact_email"`
	ContactPhone        string         `json:"contactPhone,omitempty" gorm:"column:contact_phone"`
	BankAccountInfo     []byte         `json:"bankAccountInfo,omitempty" gorm:"column:bank_account_info;type:jsonb"`
	RevenueSharePercent *float64       `json:"revenueSharePercent,omitempty" gorm:"column:revenue_share_percent"`
	ContractFileURL     string         `json:"contractFileUrl,omitempty" gorm:"column:contract_file_url"`
	ContractExpireAt    *time.Time     `json:"contractExpireAt,omitempty" gorm:"column:contract_expire_at;type:date"`
	Status              string         `json:"status"`
	SpecialtyTags       pq.StringArray `json:"specialtyTags,omitempty" gorm:"column:specialty_tags;type:text[]"`
	CreatedAt           time.Time      `json:"createdAt" gorm:"column:created_at"`
}

func (ContentProvider) TableName() string { return "content_providers" }

type CmsUserCP struct {
	CmsUserID         string `gorm:"column:cms_user_id;type:uuid;primaryKey"`
	ContentProviderID string `gorm:"column:content_provider_id;type:uuid;primaryKey"`
}

func (CmsUserCP) TableName() string { return "cms_user_cp" }

type AppUser struct {
	ID           string     `json:"id" gorm:"type:uuid;primaryKey"`
	Phone        *string    `json:"phone,omitempty"`
	Email        *string    `json:"email,omitempty"`
	GoogleID     *string    `json:"googleId,omitempty" gorm:"column:google_id"`
	FacebookID   *string    `json:"facebookId,omitempty" gorm:"column:facebook_id"`
	AppleID      *string    `json:"appleId,omitempty" gorm:"column:apple_id"`
	Nickname     string     `json:"nickname,omitempty"`
	AvatarURL    string     `json:"avatarUrl,omitempty" gorm:"column:avatar_url"`
	Bio          string     `json:"bio,omitempty"`
	Birthday     *time.Time `json:"birthday,omitempty" gorm:"type:date"`
	Gender       string     `json:"gender,omitempty"`
	PasswordHash string     `json:"-" gorm:"column:password_hash"`
	Source       string     `json:"source"`
	Status       string     `json:"status"`
	Country      string     `json:"country,omitempty"`
	Language     string     `json:"language"`
	IsGuest      bool       `json:"isGuest" gorm:"column:is_guest"`
	LastLoginAt  *time.Time `json:"lastLoginAt,omitempty" gorm:"column:last_login_at"`
	CreatedAt    time.Time  `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt    *time.Time `json:"updatedAt,omitempty" gorm:"column:updated_at"`
}

func (AppUser) TableName() string { return "users" }

type ReadingProgress struct {
	ID          string    `json:"id" gorm:"type:uuid;primaryKey"`
	UserID      string    `json:"userId" gorm:"column:user_id;type:uuid"`
	SeriesID    string    `json:"seriesId" gorm:"column:series_id;type:uuid"`
	ChapterID   string    `json:"chapterId" gorm:"column:chapter_id;type:uuid"`
	PageNumber  int       `json:"pageNumber" gorm:"column:page_number"`
	Percent     float64   `json:"percent"`
	UpdatedAt   time.Time `json:"updatedAt" gorm:"column:updated_at"`
	Series      *Series   `json:"series,omitempty" gorm:"foreignKey:SeriesID"`
	Chapter     *Chapter  `json:"chapter,omitempty" gorm:"foreignKey:ChapterID"`
}

func (ReadingProgress) TableName() string { return "reading_progress" }

type UserFavorite struct {
	UserID    string    `json:"userId" gorm:"column:user_id;type:uuid;primaryKey"`
	SeriesID  string    `json:"seriesId" gorm:"column:series_id;type:uuid;primaryKey"`
	CreatedAt time.Time `json:"createdAt" gorm:"column:created_at"`
	Series    *Series   `json:"series,omitempty" gorm:"foreignKey:SeriesID"`
}

func (UserFavorite) TableName() string { return "user_favorites" }

type SeriesFollow struct {
	UserID    string    `json:"userId" gorm:"column:user_id;type:uuid;primaryKey"`
	SeriesID  string    `json:"seriesId" gorm:"column:series_id;type:uuid;primaryKey"`
	CreatedAt time.Time `json:"createdAt" gorm:"column:created_at"`
	Series    *Series   `json:"series,omitempty" gorm:"foreignKey:SeriesID"`
}

func (SeriesFollow) TableName() string { return "series_follows" }

type UserSettings struct {
	UserID            string    `json:"userId" gorm:"column:user_id;type:uuid;primaryKey"`
	NotifyNewChapter  bool      `json:"notifyNewChapter" gorm:"column:notify_new_chapter"`
	NotifyPromo       bool      `json:"notifyPromo" gorm:"column:notify_promo"`
	NotifySystem      bool      `json:"notifySystem" gorm:"column:notify_system"`
	DownloadWifiOnly  bool      `json:"downloadWifiOnly" gorm:"column:download_wifi_only"`
	UpdatedAt         time.Time `json:"updatedAt" gorm:"column:updated_at"`
}

func (UserSettings) TableName() string { return "user_settings" }

type AppRefreshToken struct {
	ID        string     `json:"id" gorm:"type:uuid;primaryKey"`
	UserID    string     `json:"userId" gorm:"column:user_id;type:uuid"`
	TokenHash string     `json:"-" gorm:"column:token_hash"`
	ExpiresAt time.Time  `json:"expiresAt" gorm:"column:expires_at"`
	RevokedAt *time.Time `json:"revokedAt,omitempty" gorm:"column:revoked_at"`
	CreatedAt time.Time  `json:"createdAt" gorm:"column:created_at"`
}

func (AppRefreshToken) TableName() string { return "app_refresh_tokens" }

type SearchHistory struct {
	ID        string    `json:"id" gorm:"type:uuid;primaryKey"`
	UserID    string    `json:"userId" gorm:"column:user_id;type:uuid"`
	Query     string    `json:"query"`
	CreatedAt time.Time `json:"createdAt" gorm:"column:created_at"`
}

func (SearchHistory) TableName() string { return "search_history" }

type Comment struct {
	ID        string     `json:"id" gorm:"type:uuid;primaryKey"`
	UserID    string     `json:"userId" gorm:"column:user_id;type:uuid"`
	ChapterID *string    `json:"chapterId,omitempty" gorm:"column:chapter_id;type:uuid"`
	SeriesID  *string    `json:"seriesId,omitempty" gorm:"column:series_id;type:uuid"`
	ParentID  *string    `json:"parentId,omitempty" gorm:"column:parent_id;type:uuid"`
	Content   string     `json:"content"`
	IsDeleted bool       `json:"isDeleted" gorm:"column:is_deleted"`
	CreatedAt time.Time  `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt *time.Time `json:"updatedAt,omitempty" gorm:"column:updated_at"`
	User      *AppUser   `json:"user,omitempty" gorm:"foreignKey:UserID"`
}

func (Comment) TableName() string { return "comments" }

type CommentReaction struct {
	UserID    string    `json:"userId" gorm:"column:user_id;type:uuid;primaryKey"`
	CommentID string    `json:"commentId" gorm:"column:comment_id;type:uuid;primaryKey"`
	Reaction  string    `json:"reaction"`
	CreatedAt time.Time `json:"createdAt" gorm:"column:created_at"`
}

func (CommentReaction) TableName() string { return "comment_reactions" }

type SeriesRating struct {
	UserID    string     `json:"userId" gorm:"column:user_id;type:uuid;primaryKey"`
	SeriesID  string     `json:"seriesId" gorm:"column:series_id;type:uuid;primaryKey"`
	Rating    int        `json:"rating"`
	CreatedAt time.Time  `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt *time.Time `json:"updatedAt,omitempty" gorm:"column:updated_at"`
}

func (SeriesRating) TableName() string { return "series_ratings" }

type Report struct {
	ID         string    `json:"id" gorm:"type:uuid;primaryKey"`
	UserID     string    `json:"userId" gorm:"column:user_id;type:uuid"`
	EntityType string    `json:"entityType" gorm:"column:entity_type"`
	EntityID   string    `json:"entityId" gorm:"column:entity_id;type:uuid"`
	Reason     string    `json:"reason"`
	Details    string    `json:"details,omitempty"`
	Status     string    `json:"status"`
	CreatedAt  time.Time `json:"createdAt" gorm:"column:created_at"`
}

func (Report) TableName() string { return "reports" }

type UserBan struct {
	ID          string     `json:"id" gorm:"type:uuid;primaryKey"`
	UserID      string     `json:"userId" gorm:"column:user_id;type:uuid"`
	BannedBy    *string    `json:"bannedBy,omitempty" gorm:"column:banned_by;type:uuid"`
	Reason      string     `json:"reason,omitempty"`
	BanType     string     `json:"banType" gorm:"column:ban_type"`
	BannedUntil *time.Time `json:"bannedUntil,omitempty" gorm:"column:banned_until"`
	CreatedAt   time.Time  `json:"createdAt" gorm:"column:created_at"`
}

func (UserBan) TableName() string { return "user_bans" }

type Genre struct {
	ID   string `json:"id" gorm:"type:uuid;primaryKey"`
	Name string `json:"name"`
}

func (Genre) TableName() string { return "genres" }

type Trope struct {
	ID   string `json:"id" gorm:"type:uuid;primaryKey"`
	Name string `json:"name"`
}

func (Trope) TableName() string { return "tropes" }

type Mood struct {
	ID   string `json:"id" gorm:"type:uuid;primaryKey"`
	Name string `json:"name"`
}

func (Mood) TableName() string { return "moods" }

type Series struct {
	ID                       string         `json:"id" gorm:"type:uuid;primaryKey"`
	ContentProviderID        string         `json:"contentProviderId" gorm:"column:content_provider_id;type:uuid"`
	TitleVN                  string         `json:"titleVn" gorm:"column:title_vn"`
	TitleEN                  string         `json:"titleEn,omitempty" gorm:"column:title_en"`
	Slug                     string         `json:"slug"`
	Author                   string         `json:"author,omitempty"`
	Artist                   string         `json:"artist,omitempty"`
	Publisher                string         `json:"publisher,omitempty"`
	SynopsisVN               string         `json:"synopsisVn,omitempty" gorm:"column:synopsis_vn"`
	SynopsisEN               string         `json:"synopsisEn,omitempty" gorm:"column:synopsis_en"`
	ThumbnailURL             string         `json:"thumbnailUrl,omitempty" gorm:"column:thumbnail_url"`
	BannerURL                string         `json:"bannerUrl,omitempty" gorm:"column:banner_url"`
	Status                   string         `json:"status"`
	Type                     string         `json:"type" gorm:"column:type;default:series"`
	Format                   string         `json:"format"`
	AgeRating                string         `json:"ageRating,omitempty" gorm:"column:age_rating"`
	ContentWarning           pq.StringArray `json:"contentWarning,omitempty" gorm:"column:content_warning;type:text[]"`
	SystemRating             *float64       `json:"systemRating,omitempty" gorm:"column:system_rating"`
	AdminRating              *float64       `json:"adminRating,omitempty" gorm:"column:admin_rating"`
	FirstChapterPublishedAt  *time.Time     `json:"firstChapterPublishedAt,omitempty" gorm:"column:first_chapter_published_at"`
	LicenseStartAt           *time.Time     `json:"licenseStartAt,omitempty" gorm:"column:license_start_at;type:date"`
	LicenseEndAt             *time.Time     `json:"licenseEndAt,omitempty" gorm:"column:license_end_at;type:date"`
	LicenseOwner             string         `json:"licenseOwner,omitempty" gorm:"column:license_owner"`
	IsArchived               bool           `json:"isArchived" gorm:"column:is_archived"`
	IsDeleted                bool           `json:"isDeleted" gorm:"column:is_deleted"`
	CommentEnabled           bool           `json:"commentEnabled" gorm:"column:comment_enabled"`
	SeoSlug                  string         `json:"seoSlug,omitempty" gorm:"column:seo_slug"`
	SeoMetaDescription       string         `json:"seoMetaDescription,omitempty" gorm:"column:seo_meta_description"`
	CreatedAt                time.Time      `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt                *time.Time     `json:"updatedAt,omitempty" gorm:"column:updated_at"`
	ContentProvider          *ContentProvider `json:"contentProvider,omitempty" gorm:"foreignKey:ContentProviderID"`
	GenreIDs                 []string       `json:"genreIds,omitempty" gorm:"-"`
	TropeIDs                 []string       `json:"tropeIds,omitempty" gorm:"-"`
	MoodIDs                  []string       `json:"moodIds,omitempty" gorm:"-"`
}

func (Series) TableName() string { return "series" }

type Chapter struct {
	ID                string     `json:"id" gorm:"type:uuid;primaryKey"`
	SeriesID          string     `json:"seriesId" gorm:"column:series_id;type:uuid"`
	TitleVN           string     `json:"titleVn,omitempty" gorm:"column:title_vn"`
	TitleEN           string     `json:"titleEn,omitempty" gorm:"column:title_en"`
	ChapterNumber     int        `json:"chapterNumber" gorm:"column:chapter_number"`
	VolumeNumber      *int       `json:"volumeNumber,omitempty" gorm:"column:volume_number"`
	Format            string     `json:"format"`
	Status            string     `json:"status"`
	UnlockType        string     `json:"unlockType" gorm:"column:unlock_type"`
	CoinPrice         int        `json:"coinPrice" gorm:"column:coin_price"`
	WffDays           *int       `json:"wffDays,omitempty" gorm:"column:wff_days"`
	PreviewPagesCount *int       `json:"previewPagesCount,omitempty" gorm:"column:preview_pages_count"`
	PreviewPercent    *float64   `json:"previewPercent,omitempty" gorm:"column:preview_percent"`
	SpecialTag        string     `json:"specialTag,omitempty" gorm:"column:special_tag"`
	ThumbnailURL      string     `json:"thumbnailUrl,omitempty" gorm:"column:thumbnail_url"`
	PublishedAt       *time.Time `json:"publishedAt,omitempty" gorm:"column:published_at"`
	ScheduledAt       *time.Time `json:"scheduledAt,omitempty" gorm:"column:scheduled_at"`
	IsDeleted         bool       `json:"isDeleted" gorm:"column:is_deleted"`
	CreatedBy         *string    `json:"createdBy,omitempty" gorm:"column:created_by;type:uuid"`
	CreatedAt         time.Time  `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt         *time.Time `json:"updatedAt,omitempty" gorm:"column:updated_at"`
	Pages             []ChapterPage `json:"pages,omitempty" gorm:"foreignKey:ChapterID"`
}

func (Chapter) TableName() string { return "chapters" }

type ChapterPage struct {
	ID         string `json:"id" gorm:"type:uuid;primaryKey"`
	ChapterID  string `json:"chapterId" gorm:"column:chapter_id;type:uuid"`
	PageNumber int    `json:"pageNumber" gorm:"column:page_number"`
	ImageURL   string `json:"imageUrl" gorm:"column:image_url"`
	Width      *int   `json:"width,omitempty"`
	Height     *int   `json:"height,omitempty"`
	FileSizeKb *int   `json:"fileSizeKb,omitempty" gorm:"column:file_size_kb"`
}

func (ChapterPage) TableName() string { return "chapter_pages" }

type ChapterApprovalLog struct {
	ID        string    `json:"id" gorm:"type:uuid;primaryKey"`
	ChapterID string    `json:"chapterId" gorm:"column:chapter_id;type:uuid"`
	Action    string    `json:"action"`
	ActorID   *string   `json:"actorId,omitempty" gorm:"column:actor_id;type:uuid"`
	Reason    string    `json:"reason,omitempty"`
	CreatedAt time.Time `json:"createdAt" gorm:"column:created_at"`
}

func (ChapterApprovalLog) TableName() string { return "chapter_approval_logs" }

type CmsLoginLog struct {
	ID        string    `json:"id" gorm:"type:uuid;primaryKey"`
	CmsUserID *string   `json:"cmsUserId,omitempty" gorm:"column:cms_user_id;type:uuid"`
	Email     string    `json:"email"`
	IP        string    `json:"ip,omitempty"`
	UserAgent string    `json:"userAgent,omitempty" gorm:"column:user_agent"`
	Success   bool      `json:"success"`
	CreatedAt time.Time `json:"createdAt" gorm:"column:created_at"`
}

func (CmsLoginLog) TableName() string { return "cms_login_logs" }

type AuditLog struct {
	ID         string    `json:"id" gorm:"type:uuid;primaryKey"`
	EntityType string    `json:"entityType" gorm:"column:entity_type"`
	EntityID   string    `json:"entityId" gorm:"column:entity_id;type:uuid"`
	Action     string    `json:"action"`
	ActorID    *string   `json:"actorId,omitempty" gorm:"column:actor_id;type:uuid"`
	Payload    []byte    `json:"payload,omitempty" gorm:"type:jsonb"`
	CreatedAt  time.Time `json:"createdAt" gorm:"column:created_at"`
}

func (AuditLog) TableName() string { return "audit_logs" }

type ChapterVersion struct {
	ID          string    `json:"id" gorm:"type:uuid;primaryKey"`
	ChapterID   string    `json:"chapterId" gorm:"column:chapter_id;type:uuid"`
	VersionNo   int       `json:"versionNo" gorm:"column:version_no"`
	Snapshot    []byte    `json:"snapshot" gorm:"type:jsonb"`
	EditedBy    *string   `json:"editedBy,omitempty" gorm:"column:edited_by;type:uuid"`
	CreatedAt   time.Time `json:"createdAt" gorm:"column:created_at"`
}

func (ChapterVersion) TableName() string { return "chapter_versions" }

type ChapterTextContent struct {
	ID        string `json:"id" gorm:"type:uuid;primaryKey"`
	ChapterID string `json:"chapterId" gorm:"column:chapter_id;type:uuid"`
	Content   string `json:"content,omitempty"`
	ContentURL string `json:"contentUrl,omitempty" gorm:"column:content_url"`
	WordCount *int   `json:"wordCount,omitempty" gorm:"column:word_count"`
}

func (ChapterTextContent) TableName() string { return "chapter_text_content" }

type ChapterFile struct {
	ID         string `json:"id" gorm:"type:uuid;primaryKey"`
	ChapterID  string `json:"chapterId" gorm:"column:chapter_id;type:uuid"`
	FileURL    string `json:"fileUrl" gorm:"column:file_url"`
	FileType   string `json:"fileType" gorm:"column:file_type"`
	FileSizeKb *int   `json:"fileSizeKb,omitempty" gorm:"column:file_size_kb"`
}

func (ChapterFile) TableName() string { return "chapter_files" }
