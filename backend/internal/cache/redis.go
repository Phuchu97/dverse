package cache

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

const (
	sessionPrefix       = "session:"
	userSessionsPref    = "user_sessions:"
	appSessionPrefix    = "app_session:"
	appUserSessionsPref = "app_user_sessions:"
	loginAttemptsPref   = "login_attempts:"
	loginLockedPref     = "login_locked:"
	cachePrefix         = "cache:"
)

type RedisCache struct {
	client *redis.Client
}

func NewRedisCache(client *redis.Client) *RedisCache {
	return &RedisCache{client: client}
}

func (c *RedisCache) SetSession(ctx context.Context, tokenID string, userID string, ttl time.Duration) error {
	key := sessionPrefix + tokenID
	if err := c.client.Set(ctx, key, userID, ttl).Err(); err != nil {
		return err
	}
	userKey := userSessionsPref + userID
	_ = c.client.SAdd(ctx, userKey, tokenID).Err()
	_ = c.client.Expire(ctx, userKey, ttl).Err()
	return nil
}

func (c *RedisCache) GetSession(ctx context.Context, tokenID string) (string, error) {
	return c.client.Get(ctx, sessionPrefix+tokenID).Result()
}

func (c *RedisCache) DeleteSession(ctx context.Context, tokenID string) error {
	userID, _ := c.client.Get(ctx, sessionPrefix+tokenID).Result()
	if userID != "" {
		_ = c.client.SRem(ctx, userSessionsPref+userID, tokenID).Err()
	}
	return c.client.Del(ctx, sessionPrefix+tokenID).Err()
}

func (c *RedisCache) DeleteAllUserSessions(ctx context.Context, userID string) error {
	userKey := userSessionsPref + userID
	tokenIDs, err := c.client.SMembers(ctx, userKey).Result()
	if err != nil {
		return err
	}
	for _, tid := range tokenIDs {
		_ = c.client.Del(ctx, sessionPrefix+tid).Err()
	}
	return c.client.Del(ctx, userKey).Err()
}

func (c *RedisCache) SetAppSession(ctx context.Context, tokenID string, userID string, ttl time.Duration) error {
	key := appSessionPrefix + tokenID
	if err := c.client.Set(ctx, key, userID, ttl).Err(); err != nil {
		return err
	}
	userKey := appUserSessionsPref + userID
	_ = c.client.SAdd(ctx, userKey, tokenID).Err()
	_ = c.client.Expire(ctx, userKey, ttl).Err()
	return nil
}

func (c *RedisCache) GetAppSession(ctx context.Context, tokenID string) (string, error) {
	return c.client.Get(ctx, appSessionPrefix+tokenID).Result()
}

func (c *RedisCache) DeleteAppSession(ctx context.Context, tokenID string) error {
	userID, _ := c.client.Get(ctx, appSessionPrefix+tokenID).Result()
	if userID != "" {
		_ = c.client.SRem(ctx, appUserSessionsPref+userID, tokenID).Err()
	}
	return c.client.Del(ctx, appSessionPrefix+tokenID).Err()
}

func (c *RedisCache) DeleteAllAppUserSessions(ctx context.Context, userID string) error {
	userKey := appUserSessionsPref + userID
	tokenIDs, err := c.client.SMembers(ctx, userKey).Result()
	if err != nil {
		return err
	}
	for _, tid := range tokenIDs {
		_ = c.client.Del(ctx, appSessionPrefix+tid).Err()
	}
	return c.client.Del(ctx, userKey).Err()
}

func (c *RedisCache) IsLoginLocked(ctx context.Context, email string) (bool, error) {
	n, err := c.client.Exists(ctx, loginLockedPref+email).Result()
	return n > 0, err
}

func (c *RedisCache) RecordLoginFailure(ctx context.Context, email string, maxAttempts int, lockDuration time.Duration) (bool, error) {
	key := loginAttemptsPref + email
	count, err := c.client.Incr(ctx, key).Result()
	if err != nil {
		return false, err
	}
	if count == 1 {
		_ = c.client.Expire(ctx, key, lockDuration).Err()
	}
	if int(count) >= maxAttempts {
		_ = c.client.Set(ctx, loginLockedPref+email, "1", lockDuration).Err()
		_ = c.client.Del(ctx, key).Err()
		return true, nil
	}
	return false, nil
}

func (c *RedisCache) ClearLoginFailures(ctx context.Context, email string) error {
	_ = c.client.Del(ctx, loginAttemptsPref+email).Err()
	return c.client.Del(ctx, loginLockedPref+email).Err()
}

func (c *RedisCache) SetJSON(ctx context.Context, key string, value any, ttl time.Duration) error {
	data, err := json.Marshal(value)
	if err != nil {
		return err
	}
	return c.client.Set(ctx, cachePrefix+key, data, ttl).Err()
}

func (c *RedisCache) GetJSON(ctx context.Context, key string, dest any) error {
	data, err := c.client.Get(ctx, cachePrefix+key).Bytes()
	if err != nil {
		return err
	}
	return json.Unmarshal(data, dest)
}

func (c *RedisCache) Delete(ctx context.Context, key string) error {
	return c.client.Del(ctx, cachePrefix+key).Err()
}

func (c *RedisCache) CacheKey(parts ...string) string {
	result := ""
	for i, p := range parts {
		if i > 0 {
			result += ":"
		}
		result += p
	}
	return result
}

func (c *RedisCache) InvalidatePattern(ctx context.Context, pattern string) error {
	iter := c.client.Scan(ctx, 0, cachePrefix+pattern, 0).Iterator()
	for iter.Next(ctx) {
		if err := c.client.Del(ctx, iter.Val()).Err(); err != nil {
			return fmt.Errorf("delete key %s: %w", iter.Val(), err)
		}
	}
	return iter.Err()
}
