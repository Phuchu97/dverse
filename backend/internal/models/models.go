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

type BankAccountInfo struct {
	BankName      string `json:"bankName"`
	Branch        string `json:"branch,omitempty"`
	AccountNumber string `json:"accountNumber"`
	AccountHolder string `json:"accountHolder"`
}

type ContentProvider struct {
	ID                  string           `json:"id" gorm:"type:uuid;primaryKey"`
	Name                string           `json:"name"`
	LogoURL             string           `json:"logoUrl,omitempty" gorm:"column:logo_url"`
	ContactEmail        string           `json:"contactEmail,omitempty" gorm:"column:contact_email"`
	ContactPhone        string           `json:"contactPhone,omitempty" gorm:"column:contact_phone"`
	BankAccountInfo     *BankAccountInfo `json:"bankAccountInfo,omitempty" gorm:"column:bank_account_info;type:jsonb;serializer:json"`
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

type ReadingHistory struct {
	ID          string    `json:"id" gorm:"type:uuid;primaryKey"`
	UserID      string    `json:"userId" gorm:"column:user_id;type:uuid"`
	SeriesID    string    `json:"seriesId" gorm:"column:series_id;type:uuid"`
	ChapterID   string    `json:"chapterId" gorm:"column:chapter_id;type:uuid"`
	FirstReadAt time.Time `json:"firstReadAt" gorm:"column:first_read_at"`
	LastReadAt  time.Time `json:"lastReadAt" gorm:"column:last_read_at"`
	ReadCount   int       `json:"readCount" gorm:"column:read_count"`
	// CompletedAt is set once the reader passes the read threshold for this
	// chapter. Permanent and monotonic — never cleared.
	CompletedAt *time.Time `json:"completedAt,omitempty" gorm:"column:completed_at"`
	Series      *Series   `json:"series,omitempty" gorm:"foreignKey:SeriesID"`
	Chapter     *Chapter  `json:"chapter,omitempty" gorm:"foreignKey:ChapterID"`
}

func (ReadingHistory) TableName() string { return "reading_history" }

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
	ID          string     `json:"id" gorm:"type:uuid;primaryKey"`
	UserID      string     `json:"userId" gorm:"column:user_id;type:uuid"`
	EntityType  string     `json:"entityType" gorm:"column:entity_type"`
	EntityID    string     `json:"entityId" gorm:"column:entity_id;type:uuid"`
	Reason      string     `json:"reason"`
	Details     string     `json:"details,omitempty"`
	Status      string     `json:"status"`
	ReviewedBy  *string    `json:"reviewedBy,omitempty" gorm:"column:reviewed_by;type:uuid"`
	ReviewedAt  *time.Time `json:"reviewedAt,omitempty" gorm:"column:reviewed_at"`
	AdminNotes  string     `json:"adminNotes,omitempty" gorm:"column:admin_notes"`
	CreatedAt   time.Time  `json:"createdAt" gorm:"column:created_at"`
}

func (Report) TableName() string { return "reports" }

type ForbiddenWord struct {
	ID        string     `json:"id" gorm:"type:uuid;primaryKey"`
	Word      string     `json:"word"`
	IsActive  bool       `json:"isActive" gorm:"column:is_active"`
	CreatedAt time.Time  `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt *time.Time `json:"updatedAt,omitempty" gorm:"column:updated_at"`
}

func (ForbiddenWord) TableName() string { return "forbidden_words" }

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

type MetadataBase struct {
	ID        string     `json:"id" gorm:"type:uuid;primaryKey"`
	Name      string     `json:"name"`
	Slug      string     `json:"slug"`
	IsVisible bool       `json:"isVisible" gorm:"column:is_visible"`
	CreatedAt time.Time  `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt *time.Time `json:"updatedAt,omitempty" gorm:"column:updated_at"`
}

type Genre struct {
	MetadataBase
}

func (Genre) TableName() string { return "genres" }

type Trope struct {
	MetadataBase
}

func (Trope) TableName() string { return "tropes" }

type Mood struct {
	MetadataBase
}

func (Mood) TableName() string { return "moods" }

type Author struct {
	MetadataBase
}

func (Author) TableName() string { return "authors" }

type Publisher struct {
	MetadataBase
}

func (Publisher) TableName() string { return "publishers" }

type Country struct {
	MetadataBase
}

func (Country) TableName() string { return "countries" }

type Translator struct {
	MetadataBase
}

func (Translator) TableName() string { return "translators" }

type ContentFormat struct {
	Code      string     `json:"code" gorm:"column:code;primaryKey"`
	Name      string     `json:"name"`
	Slug      string     `json:"slug"`
	IsVisible bool       `json:"isVisible" gorm:"column:is_visible"`
	SortOrder int        `json:"sortOrder" gorm:"column:sort_order"`
	CreatedAt time.Time  `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt *time.Time `json:"updatedAt,omitempty" gorm:"column:updated_at"`
}

func (ContentFormat) TableName() string { return "content_formats" }

type AgeRating struct {
	Code        string     `json:"code" gorm:"column:code;primaryKey"`
	Name        string     `json:"name"`
	Description string     `json:"description,omitempty"`
	MinAge      *int       `json:"minAge,omitempty" gorm:"column:min_age"`
	IsVisible   bool       `json:"isVisible" gorm:"column:is_visible"`
	SortOrder   int        `json:"sortOrder" gorm:"column:sort_order"`
	CreatedAt   time.Time  `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt   *time.Time `json:"updatedAt,omitempty" gorm:"column:updated_at"`
}

func (AgeRating) TableName() string { return "age_ratings" }

type SeriesTranslator struct {
	SeriesID      string `gorm:"column:series_id;type:uuid;primaryKey"`
	TranslatorID  string `gorm:"column:translator_id;type:uuid;primaryKey"`
}

func (SeriesTranslator) TableName() string { return "series_translators" }

type Series struct {
	ID                       string         `json:"id" gorm:"type:uuid;primaryKey"`
	ContentProviderID        string         `json:"contentProviderId" gorm:"column:content_provider_id;type:uuid"`
	TitleVN                  string         `json:"titleVn" gorm:"column:title_vn"`
	TitleEN                  string         `json:"titleEn,omitempty" gorm:"column:title_en"`
	Slug                     string         `json:"slug"`
	Author                   string         `json:"author,omitempty"`
	AuthorID                 *string        `json:"authorId,omitempty" gorm:"column:author_id;type:uuid"`
	Artist                   string         `json:"artist,omitempty"`
	Publisher                string         `json:"publisher,omitempty"`
	PublisherID              *string        `json:"publisherId,omitempty" gorm:"column:publisher_id;type:uuid"`
	OriginCountryID          *string        `json:"originCountryId,omitempty" gorm:"column:origin_country_id;type:uuid"`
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
	ViewCount                int64          `json:"viewCount" gorm:"column:view_count"`
	SeoSlug                  string         `json:"seoSlug,omitempty" gorm:"column:seo_slug"`
	SeoMetaDescription       string         `json:"seoMetaDescription,omitempty" gorm:"column:seo_meta_description"`
	CreatedAt                time.Time      `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt                *time.Time     `json:"updatedAt,omitempty" gorm:"column:updated_at"`
	ContentProvider          *ContentProvider `json:"contentProvider,omitempty" gorm:"foreignKey:ContentProviderID"`
	GenreIDs                 []string       `json:"genreIds,omitempty" gorm:"-"`
	TropeIDs                 []string       `json:"tropeIds,omitempty" gorm:"-"`
	MoodIDs                  []string       `json:"moodIds,omitempty" gorm:"-"`
	TranslatorIDs            []string       `json:"translatorIds,omitempty" gorm:"-"`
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
	ViewCount         int64      `json:"viewCount" gorm:"column:view_count"`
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

type InfoPageSection struct {
	Heading string `json:"heading,omitempty"`
	Body    string `json:"body"`
}

type Banner struct {
	ID        string     `json:"id" gorm:"type:uuid;primaryKey"`
	Title     string     `json:"title"`
	Subtitle  string     `json:"subtitle,omitempty"`
	ImageURL  string     `json:"imageUrl" gorm:"column:image_url"`
	LinkType  string     `json:"linkType" gorm:"column:link_type"`
	LinkURL   string     `json:"linkUrl,omitempty" gorm:"column:link_url"`
	SeriesID  *string    `json:"seriesId,omitempty" gorm:"column:series_id;type:uuid"`
	Position  string     `json:"position"`
	Platform  string     `json:"platform"`
	SortOrder int        `json:"sortOrder" gorm:"column:sort_order"`
	StartsAt  *time.Time `json:"startsAt,omitempty" gorm:"column:starts_at"`
	EndsAt    *time.Time `json:"endsAt,omitempty" gorm:"column:ends_at"`
	IsVisible bool       `json:"isVisible" gorm:"column:is_visible"`
	CreatedAt time.Time  `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt *time.Time `json:"updatedAt,omitempty" gorm:"column:updated_at"`
	SeriesSlug string    `json:"seriesSlug,omitempty" gorm:"-"`
}

func (Banner) TableName() string { return "banners" }

type InfoPage struct {
	Slug      string            `json:"slug" gorm:"column:slug;primaryKey"`
	Title     string            `json:"title"`
	Eyebrow   string            `json:"eyebrow,omitempty"`
	Intro     string            `json:"intro,omitempty"`
	Sections  []InfoPageSection `json:"sections" gorm:"serializer:json"`
	IsVisible bool              `json:"isVisible" gorm:"column:is_visible"`
	UpdatedAt time.Time         `json:"updatedAt" gorm:"column:updated_at"`
}

func (InfoPage) TableName() string { return "info_pages" }

type FaqItem struct {
	ID        string     `json:"id" gorm:"type:uuid;primaryKey"`
	Question  string     `json:"question"`
	Answer    string     `json:"answer"`
	SortOrder int        `json:"sortOrder" gorm:"column:sort_order"`
	IsVisible bool       `json:"isVisible" gorm:"column:is_visible"`
	CreatedAt time.Time  `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt *time.Time `json:"updatedAt,omitempty" gorm:"column:updated_at"`
}

func (FaqItem) TableName() string { return "faq_items" }

type ContactSettings struct {
	ID                 string    `json:"id" gorm:"type:uuid;primaryKey"`
	SupportEmail       string    `json:"supportEmail,omitempty" gorm:"column:support_email"`
	Hotline            string    `json:"hotline,omitempty"`
	Address            string    `json:"address,omitempty"`
	FormEnabled        bool      `json:"formEnabled" gorm:"column:form_enabled"`
	FormIntro          string    `json:"formIntro,omitempty" gorm:"column:form_intro"`
	FormSuccessMessage string    `json:"formSuccessMessage,omitempty" gorm:"column:form_success_message"`
	UpdatedAt          time.Time `json:"updatedAt" gorm:"column:updated_at"`
}

func (ContactSettings) TableName() string { return "contact_settings" }

type ContactMessage struct {
	ID        string    `json:"id" gorm:"type:uuid;primaryKey"`
	Name      string    `json:"name"`
	Email     string    `json:"email,omitempty"`
	Phone     string    `json:"phone,omitempty"`
	Subject   string    `json:"subject,omitempty"`
	Message   string    `json:"message"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"createdAt" gorm:"column:created_at"`
}

func (ContactMessage) TableName() string { return "contact_messages" }

type AppSettings struct {
	ID                 string         `json:"id" gorm:"type:uuid;primaryKey"`
	SiteName           string         `json:"siteName" gorm:"column:site_name"`
	DefaultLocale      string         `json:"defaultLocale" gorm:"column:default_locale"`
	MaintenanceMode    bool           `json:"maintenanceMode" gorm:"column:maintenance_mode"`
	MaintenanceMessage string         `json:"maintenanceMessage,omitempty" gorm:"column:maintenance_message"`
	FeatureFlags       map[string]any `json:"featureFlags" gorm:"column:feature_flags;serializer:json"`
	UpdatedAt          time.Time      `json:"updatedAt" gorm:"column:updated_at"`
}

func (AppSettings) TableName() string { return "app_settings" }

type ServiceLink struct {
	ID        string     `json:"id" gorm:"type:uuid;primaryKey"`
	Category  string     `json:"category"`
	Platform  string     `json:"platform,omitempty"`
	Label     string     `json:"label"`
	URL       string     `json:"url" gorm:"column:url"`
	Icon      string     `json:"icon,omitempty"`
	SortOrder int        `json:"sortOrder" gorm:"column:sort_order"`
	IsVisible bool       `json:"isVisible" gorm:"column:is_visible"`
	CreatedAt time.Time  `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt *time.Time `json:"updatedAt,omitempty" gorm:"column:updated_at"`
}

func (ServiceLink) TableName() string { return "service_links" }

type DeviceToken struct {
	ID         string    `json:"id" gorm:"type:uuid;primaryKey"`
	UserID     string    `json:"userId" gorm:"column:user_id;type:uuid"`
	Token      string    `json:"token"`
	Platform   string    `json:"platform"`
	LastSeenAt time.Time `json:"lastSeenAt" gorm:"column:last_seen_at"`
	CreatedAt  time.Time `json:"createdAt" gorm:"column:created_at"`
}

func (DeviceToken) TableName() string { return "device_tokens" }

type NotificationCampaign struct {
	ID               string     `json:"id" gorm:"type:uuid;primaryKey"`
	Title            string     `json:"title"`
	Body             string     `json:"body"`
	LinkURL          string     `json:"linkUrl,omitempty" gorm:"column:link_url"`
	AudienceType     string     `json:"audienceType" gorm:"column:audience_type"`
	AudienceSeriesID *string    `json:"audienceSeriesId,omitempty" gorm:"column:audience_series_id;type:uuid"`
	Status           string     `json:"status"`
	ScheduledAt      *time.Time `json:"scheduledAt,omitempty" gorm:"column:scheduled_at"`
	SentAt           *time.Time `json:"sentAt,omitempty" gorm:"column:sent_at"`
	SentCount        int        `json:"sentCount" gorm:"column:sent_count"`
	CreatedBy        *string    `json:"createdBy,omitempty" gorm:"column:created_by;type:uuid"`
	CreatedAt        time.Time  `json:"createdAt" gorm:"column:created_at"`
	UpdatedAt        *time.Time `json:"updatedAt,omitempty" gorm:"column:updated_at"`
	AudienceSeries   *Series    `json:"audienceSeries,omitempty" gorm:"foreignKey:AudienceSeriesID"`
}

func (NotificationCampaign) TableName() string { return "notification_campaigns" }

type Notification struct {
	ID        string         `json:"id" gorm:"type:uuid;primaryKey"`
	UserID    string         `json:"userId" gorm:"column:user_id;type:uuid"`
	Type      string         `json:"type"`
	Title     string         `json:"title"`
	Body      string         `json:"body,omitempty"`
	LinkURL   string         `json:"linkUrl,omitempty" gorm:"column:link_url"`
	Payload   map[string]any `json:"payload,omitempty" gorm:"serializer:json"`
	ReadAt    *time.Time     `json:"readAt,omitempty" gorm:"column:read_at"`
	CreatedAt time.Time      `json:"createdAt" gorm:"column:created_at"`
}

func (Notification) TableName() string { return "notifications" }

type NotificationRule struct {
	ID            string    `json:"id" gorm:"type:uuid;primaryKey"`
	EventType     string    `json:"eventType" gorm:"column:event_type"`
	Enabled       bool      `json:"enabled"`
	TitleTemplate string    `json:"titleTemplate" gorm:"column:title_template"`
	BodyTemplate  string    `json:"bodyTemplate" gorm:"column:body_template"`
	UpdatedAt     time.Time `json:"updatedAt" gorm:"column:updated_at"`
}

func (NotificationRule) TableName() string { return "notification_rules" }
