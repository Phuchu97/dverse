package service

import (
	"context"
	"log"
	"os"

	firebase "firebase.google.com/go/v4"
	"firebase.google.com/go/v4/messaging"
	"google.golang.org/api/option"
)

// NewFCMClient initializes a Firebase Cloud Messaging client from a service
// account credentials file. Returns nil (no error) when credentials are not
// configured, so the notification system degrades gracefully to in-app only.
func NewFCMClient(ctx context.Context, credentialsPath, projectID string) *messaging.Client {
	if credentialsPath == "" {
		log.Println("fcm: FIREBASE_CREDENTIALS_PATH not set, push notifications disabled")
		return nil
	}
	if _, err := os.Stat(credentialsPath); err != nil {
		log.Printf("fcm: credentials file not found at %s, push notifications disabled", credentialsPath)
		return nil
	}

	var cfg *firebase.Config
	if projectID != "" {
		cfg = &firebase.Config{ProjectID: projectID}
	}
	app, err := firebase.NewApp(ctx, cfg, option.WithCredentialsFile(credentialsPath))
	if err != nil {
		log.Printf("fcm: init app: %v, push notifications disabled", err)
		return nil
	}
	client, err := app.Messaging(ctx)
	if err != nil {
		log.Printf("fcm: init messaging client: %v, push notifications disabled", err)
		return nil
	}
	log.Println("fcm: messaging client initialized")
	return client
}
