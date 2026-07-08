// @title           DVERSE CMS API
// @version         1.0
// @description     REST API for DVERSE Content Management System (Phase 1).
// @description     Authenticate via POST /api/v1/cms/auth/login, then pass the JWT as `Authorization: Bearer <token>`.
// @description     RBAC permissions are embedded in the token. CP Editor/Manager roles are scoped to assigned Content Providers.

// @contact.name   DVERSE Team
// @contact.email  admin@dverse.local

// @license.name  Proprietary

// @host      localhost:8080
// @BasePath  /

// @securityDefinitions.apikey BearerAuth
// @in header
// @name Authorization
// @description JWT access token. Format: Bearer {token}

package main

import (
	"context"
	"log"

	"github.com/dverse/backend/internal/cache"
	"github.com/dverse/backend/internal/config"
	"github.com/dverse/backend/internal/database"
	"github.com/dverse/backend/internal/repository"
	"github.com/dverse/backend/internal/router"
	"github.com/dverse/backend/internal/seed"
	"github.com/dverse/backend/internal/service"
	"github.com/dverse/backend/internal/storage"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()

	cfg := config.Load()

	if err := database.RunMigrations(cfg.DatabaseURL, cfg.MigrationsPath); err != nil {
		log.Fatalf("migrations: %v", err)
	}

	db, err := database.ConnectPostgres(cfg)
	if err != nil {
		log.Fatalf("postgres: %v", err)
	}

	redisClient, err := database.ConnectRedis(cfg)
	if err != nil {
		log.Fatalf("redis: %v", err)
	}
	redisCache := cache.NewRedisCache(redisClient)

	minioStorage, err := storage.ConnectMinio(cfg)
	if err != nil {
		log.Fatalf("minio: %v", err)
	}

	if err := seed.Run(db); err != nil {
		log.Fatalf("seed: %v", err)
	}

	repo := repository.New(db)
	if words, err := repo.ListActiveForbiddenWordStrings(context.Background()); err != nil {
		log.Printf("profanity filter: %v", err)
	} else {
		service.ReloadProfanityWords(words)
	}

	r := router.Setup(cfg, db, redisCache, minioStorage)
	log.Printf("server starting on :%s", cfg.Port)
	if err := r.Run(":" + cfg.Port); err != nil {
		log.Fatalf("server: %v", err)
	}
}
