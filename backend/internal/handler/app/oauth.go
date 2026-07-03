package app

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"

	"github.com/dverse/backend/internal/repository"
	"github.com/gin-gonic/gin"
)

type googleOAuthRequest struct {
	IDToken string `json:"idToken" binding:"required"`
}

type facebookOAuthRequest struct {
	AccessToken string `json:"accessToken" binding:"required"`
}

type googleTokenInfo struct {
	Sub           string `json:"sub"`
	Email         string `json:"email"`
	Name          string `json:"name"`
	Picture       string `json:"picture"`
	EmailVerified string `json:"email_verified"`
	Aud           string `json:"aud"`
}

type facebookUserInfo struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	Email   string `json:"email"`
	Picture struct {
		Data struct {
			URL string `json:"url"`
		} `json:"data"`
	} `json:"picture"`
}

func (h *Handler) GoogleOAuth(c *gin.Context) {
	var req googleOAuthRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	info, err := verifyGoogleIDToken(req.IDToken)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "invalid Google token"})
		return
	}
	if h.cfg.GoogleClientID != "" && info.Aud != h.cfg.GoogleClientID {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "token audience mismatch"})
		return
	}

	ctx := c.Request.Context()
	var email *string
	if info.Email != "" {
		email = &info.Email
	}
	googleID := info.Sub
	user, err := h.repo.CreateOrUpdateOAuthUser(ctx, repository.OAuthUserInput{
		Email:     email,
		Nickname:  info.Name,
		AvatarURL: info.Picture,
		GoogleID:  &googleID,
		Source:    "google",
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	_ = h.repo.UpdateAppUserLastLogin(ctx, user.ID)
	h.maybeMergeGuest(c, user.ID)
	h.issueTokens(c, user)
}

func (h *Handler) FacebookOAuth(c *gin.Context) {
	var req facebookOAuthRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
		return
	}

	info, err := verifyFacebookAccessToken(req.AccessToken, h.cfg.FacebookAppID)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"message": "invalid Facebook token"})
		return
	}

	ctx := c.Request.Context()
	var email *string
	if info.Email != "" {
		email = &info.Email
	}
	fbID := info.ID
	user, err := h.repo.CreateOrUpdateOAuthUser(ctx, repository.OAuthUserInput{
		Email:      email,
		Nickname:   info.Name,
		AvatarURL:  info.Picture.Data.URL,
		FacebookID: &fbID,
		Source:     "facebook",
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"message": err.Error()})
		return
	}

	_ = h.repo.UpdateAppUserLastLogin(ctx, user.ID)
	h.maybeMergeGuest(c, user.ID)
	h.issueTokens(c, user)
}

func verifyGoogleIDToken(idToken string) (*googleTokenInfo, error) {
	resp, err := http.Get("https://oauth2.googleapis.com/tokeninfo?id_token=" + url.QueryEscape(idToken))
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("google tokeninfo status %d", resp.StatusCode)
	}
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	var info googleTokenInfo
	if err := json.Unmarshal(body, &info); err != nil {
		return nil, err
	}
	if info.Sub == "" {
		return nil, fmt.Errorf("missing sub")
	}
	return &info, nil
}

func verifyFacebookAccessToken(accessToken, appID string) (*facebookUserInfo, error) {
	meURL := fmt.Sprintf(
		"https://graph.facebook.com/me?fields=id,name,email,picture&access_token=%s",
		url.QueryEscape(accessToken),
	)
	resp, err := http.Get(meURL)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("facebook graph status %d", resp.StatusCode)
	}
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	var info facebookUserInfo
	if err := json.Unmarshal(body, &info); err != nil {
		return nil, err
	}
	if info.ID == "" {
		return nil, fmt.Errorf("missing facebook id")
	}

	if appID != "" {
		debugURL := fmt.Sprintf(
			"https://graph.facebook.com/debug_token?input_token=%s&access_token=%s",
			url.QueryEscape(accessToken),
			url.QueryEscape(accessToken),
		)
		dbgResp, err := http.Get(debugURL)
		if err == nil {
			defer dbgResp.Body.Close()
			var dbg struct {
				Data struct {
					IsValid bool   `json:"is_valid"`
					AppID   string `json:"app_id"`
				} `json:"data"`
			}
			if dbgResp.StatusCode == http.StatusOK {
				_ = json.NewDecoder(dbgResp.Body).Decode(&dbg)
				if dbg.Data.AppID != "" && dbg.Data.AppID != appID {
					return nil, fmt.Errorf("facebook app id mismatch")
				}
				if !dbg.Data.IsValid {
					return nil, fmt.Errorf("facebook token invalid")
				}
			}
		}
	}

	return &info, nil
}
