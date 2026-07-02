package seed

import (
	"log"

	"github.com/dverse/backend/internal/models"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

const superAdminRoleID = "00000000-0000-0000-0000-000000000001"

func Run(db *gorm.DB) error {
	var count int64
	if err := db.Model(&models.CmsUser{}).Count(&count).Error; err != nil {
		return err
	}
	if count > 0 {
		return nil
	}

	log.Println("seeding database...")

	hash, err := bcrypt.GenerateFromPassword([]byte("admin123"), bcrypt.DefaultCost)
	if err != nil {
		return err
	}

	admin := models.CmsUser{
		ID:           uuid.New().String(),
		RoleID:       superAdminRoleID,
		Name:         "Super Admin",
		Email:        "admin@dverse.local",
		PasswordHash: string(hash),
		Status:       "active",
	}
	if err := db.Create(&admin).Error; err != nil {
		return err
	}

	cp := models.ContentProvider{
		ID:     uuid.New().String(),
		Name:   "Demo Publisher",
		Status: "active",
	}
	if err := db.Create(&cp).Error; err != nil {
		return err
	}

	series := models.Series{
		ID:                uuid.New().String(),
		ContentProviderID: cp.ID,
		TitleVN:           "Demo Series",
		Slug:              "demo-series",
		Status:            "ongoing",
		CommentEnabled:    true,
	}
	if err := db.Create(&series).Error; err != nil {
		return err
	}

	users := []models.AppUser{
		{ID: uuid.New().String(), Nickname: "reader1", Email: strPtr("reader1@example.com"), Source: "email", Status: "active", Language: "vi"},
		{ID: uuid.New().String(), Nickname: "reader2", Email: strPtr("reader2@example.com"), Source: "google", Status: "active", Language: "vi"},
	}
	if err := db.Create(&users).Error; err != nil {
		return err
	}

	log.Println("seed completed: admin@dverse.local / admin123")
	return nil
}

func strPtr(s string) *string { return &s }
