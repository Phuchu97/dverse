package cache

import (
	"context"
	"encoding/json"
	"fmt"
	"strconv"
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

	viewDedupePrefix  = "view_dedupe:"
	viewCounterPrefix = "view_cnt:"
	viewPendingKey    = "view_pending"

	// ViewDedupeTTL is how long a (actor, chapter) pair is considered "already viewed".
	ViewDedupeTTL = 30 * time.Minute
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

// TryMarkChapterViewed marks (actor, chapter) as viewed with a 30-minute TTL.
// Returns true if this is a new view (not seen within the TTL window).
func (c *RedisCache) TryMarkChapterViewed(ctx context.Context, actorID, chapterID string) (bool, error) {
	key := viewDedupePrefix + actorID + ":" + chapterID
	return c.client.SetNX(ctx, key, "1", ViewDedupeTTL).Result()
}

// IncrChapterView increments the pending view counter for a chapter and
// registers it in the pending set so the flush worker picks it up.
func (c *RedisCache) IncrChapterView(ctx context.Context, chapterID string) error {
	if err := c.client.Incr(ctx, viewCounterPrefix+chapterID).Err(); err != nil {
		return err
	}
	return c.client.SAdd(ctx, viewPendingKey, chapterID).Err()
}

// DrainChapterViews atomically reads and resets all pending view counters.
// Returns a map of chapterID -> accumulated view delta since the last drain.
func (c *RedisCache) DrainChapterViews(ctx context.Context) (map[string]int64, error) {
	chapterIDs, err := c.client.SMembers(ctx, viewPendingKey).Result()
	if err != nil {
		return nil, err
	}
	out := make(map[string]int64, len(chapterIDs))
	for _, id := range chapterIDs {
		val, err := c.client.GetDel(ctx, viewCounterPrefix+id).Result()
		if err == redis.Nil {
			_ = c.client.SRem(ctx, viewPendingKey, id).Err()
			continue
		}
		if err != nil {
			return nil, err
		}
		n, err := strconv.ParseInt(val, 10, 64)
		if err != nil || n <= 0 {
			_ = c.client.SRem(ctx, viewPendingKey, id).Err()
			continue
		}
		out[id] = n
		_ = c.client.SRem(ctx, viewPendingKey, id).Err()
	}
	return out, nil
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
