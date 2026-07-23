package service

import (
	"context"
	"fmt"
	"log"
	"strings"
	"time"

	"firebase.google.com/go/v4/messaging"
	"github.com/dverse/backend/internal/models"
	"github.com/dverse/backend/internal/repository"
)

const fcmMulticastChunkSize = 500

// NotificationService delivers notifications through two channels:
// in-app rows in the notifications table, and FCM push (when configured).
type NotificationService struct {
	repo *repository.Repository
	fcm  *messaging.Client // nil when Firebase is not configured
}

func NewNotificationService(repo *repository.Repository, fcm *messaging.Client) *NotificationService {
	return &NotificationService{repo: repo, fcm: fcm}
}

// SendCampaign resolves the campaign audience, writes in-app notifications and
// sends FCM push. Updates campaign status/sent_count when done.
func (s *NotificationService) SendCampaign(ctx context.Context, c *models.NotificationCampaign) error {
	userIDs, err := s.repo.ResolveCampaignAudience(ctx, c)
	if err != nil {
		_ = s.repo.UpdateCampaign(ctx, c.ID, map[string]interface{}{"status": "failed"})
		return err
	}

	if err := s.deliver(ctx, userIDs, "campaign", c.Title, c.Body, c.LinkURL, map[string]any{
		"campaignId": c.ID,
	}); err != nil {
		_ = s.repo.UpdateCampaign(ctx, c.ID, map[string]interface{}{"status": "failed"})
		return err
	}

	now := time.Now()
	return s.repo.UpdateCampaign(ctx, c.ID, map[string]interface{}{
		"status":     "sent",
		"sent_at":    now,
		"sent_count": len(userIDs),
	})
}

// OnNewChapter notifies followers of a series when a chapter is published.
// Respects the new_chapter rule toggle and each user's notify_new_chapter pref.
func (s *NotificationService) OnNewChapter(ctx context.Context, seriesID, seriesTitle string, chapterNumber int, chapterID string) {
	rule, err := s.repo.GetNotificationRule(ctx, "new_chapter")
	if err != nil || !rule.Enabled {
		return
	}
	userIDs, err := s.repo.ListSeriesFollowerIDsForNotify(ctx, seriesID, "notify_new_chapter")
	if err != nil || len(userIDs) == 0 {
		return
	}

	vars := map[string]string{
		"series":         seriesTitle,
		"chapter_number": fmt.Sprintf("%d", chapterNumber),
	}
	title := renderTemplate(rule.TitleTemplate, vars)
	body := renderTemplate(rule.BodyTemplate, vars)
	link := "/chuong/" + chapterID

	if err := s.deliver(ctx, userIDs, "new_chapter", title, body, link, map[string]any{
		"seriesId":  seriesID,
		"chapterId": chapterID,
	}); err != nil {
		log.Printf("notification: new_chapter deliver: %v", err)
	}
}

// OnSeriesCompleted notifies followers when a series status changes to completed.
func (s *NotificationService) OnSeriesCompleted(ctx context.Context, seriesID, seriesTitle, seriesSlug string) {
	rule, err := s.repo.GetNotificationRule(ctx, "series_completed")
	if err != nil || !rule.Enabled {
		return
	}
	userIDs, err := s.repo.ListSeriesFollowerIDsForNotify(ctx, seriesID, "notify_new_chapter")
	if err != nil || len(userIDs) == 0 {
		return
	}

	vars := map[string]string{"series": seriesTitle}
	title := renderTemplate(rule.TitleTemplate, vars)
	body := renderTemplate(rule.BodyTemplate, vars)
	link := "/truyen/" + seriesSlug

	if err := s.deliver(ctx, userIDs, "series_completed", title, body, link, map[string]any{
		"seriesId": seriesID,
	}); err != nil {
		log.Printf("notification: series_completed deliver: %v", err)
	}
}

// deliver writes in-app notifications for all users and pushes via FCM to
// registered device tokens.
func (s *NotificationService) deliver(ctx context.Context, userIDs []string, notifType, title, body, link string, payload map[string]any) error {
	if len(userIDs) == 0 {
		return nil
	}

	items := make([]models.Notification, len(userIDs))
	for i, uid := range userIDs {
		items[i] = models.Notification{
			UserID:  uid,
			Type:    notifType,
			Title:   title,
			Body:    body,
			LinkURL: link,
			Payload: payload,
		}
	}
	if err := s.repo.InsertNotifications(ctx, items); err != nil {
		return err
	}

	s.pushToUsers(ctx, userIDs, title, body, link)
	return nil
}

// pushToUsers sends FCM push to all device tokens of the given users.
// Invalid tokens reported by FCM are pruned from the database.
func (s *NotificationService) pushToUsers(ctx context.Context, userIDs []string, title, body, link string) {
	if s.fcm == nil {
		return
	}
	tokens, err := s.repo.ListDeviceTokensForUsers(ctx, userIDs)
	if err != nil || len(tokens) == 0 {
		return
	}

	for start := 0; start < len(tokens); start += fcmMulticastChunkSize {
		end := start + fcmMulticastChunkSize
		if end > len(tokens) {
			end = len(tokens)
		}
		chunk := tokens[start:end]

		msg := &messaging.MulticastMessage{
			Tokens:       chunk,
			Notification: &messaging.Notification{Title: title, Body: body},
			Data:         map[string]string{"url": link},
			Webpush: &messaging.WebpushConfig{
				FCMOptions: &messaging.WebpushFCMOptions{Link: link},
			},
		}
		br, err := s.fcm.SendEachForMulticast(ctx, msg)
		if err != nil {
			log.Printf("notification: fcm multicast: %v", err)
			continue
		}
		var stale []string
		for i, resp := range br.Responses {
			if resp.Error != nil && messaging.IsUnregistered(resp.Error) {
				stale = append(stale, chunk[i])
			}
		}
		if len(stale) > 0 {
			_ = s.repo.DeleteDeviceTokensByValue(ctx, stale)
		}
	}
}

func renderTemplate(tpl string, vars map[string]string) string {
	out := tpl
	for k, v := range vars {
		out = strings.ReplaceAll(out, "{{"+k+"}}", v)
	}
	return out
}

