package config

import (
	"os"
	"strconv"
	"time"
)

type Config struct {
	Port            string
	Env             string
	JWTSecret       string
	JWTExpiry       time.Duration
	DatabaseURL     string
	MigrationsPath  string
	RedisAddr       string
	RedisPassword   string
	MinioEndpoint   string
	MinioAccessKey  string
	MinioSecretKey  string
	MinioBucket     string
	MinioUseSSL     bool
	CORSOrigins     string
	GoogleClientID  string
	FacebookAppID   string

	FirebaseCredentialsPath string
	FirebaseProjectID       string
}

func Load() *Config {
	jwtExpiryHours, _ := strconv.Atoi(getEnv("JWT_EXPIRY_HOURS", "24"))
	minioSSL, _ := strconv.ParseBool(getEnv("MINIO_USE_SSL", "false"))

	return &Config{
		Port:           getEnv("PORT", "8080"),
		Env:            getEnv("ENV", "development"),
		JWTSecret:      getEnv("JWT_SECRET", "dverse-dev-secret-change-in-production"),
		JWTExpiry:      time.Duration(jwtExpiryHours) * time.Hour,
		DatabaseURL:    getEnv("DATABASE_URL", "postgres://dverse:dverse@postgres:5432/dverse?sslmode=disable"),
		MigrationsPath: getEnv("MIGRATIONS_PATH", "migrations"),
		RedisAddr:      getEnv("REDIS_ADDR", "redis:6379"),
		RedisPassword:  getEnv("REDIS_PASSWORD", ""),
		MinioEndpoint:  getEnv("MINIO_ENDPOINT", "minio:9000"),
		MinioAccessKey: getEnv("MINIO_ACCESS_KEY", "minioadmin"),
		MinioSecretKey: getEnv("MINIO_SECRET_KEY", "minioadmin"),
		MinioBucket:    getEnv("MINIO_BUCKET", "dverse"),
		MinioUseSSL:    minioSSL,
		CORSOrigins:    getEnv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000,http://localhost"),
		GoogleClientID: getEnv("GOOGLE_CLIENT_ID", ""),
		FacebookAppID:  getEnv("FACEBOOK_APP_ID", ""),

		FirebaseCredentialsPath: getEnv("FIREBASE_CREDENTIALS_PATH", ""),
		FirebaseProjectID:       getEnv("FIREBASE_PROJECT_ID", ""),
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
