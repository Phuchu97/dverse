package service

import (
	"strings"
	"sync"
	"unicode"
)

var (
	profanityMu    sync.RWMutex
	profanityWords []string
	defaultWords   = []string{
		"fuck", "shit", "bitch", "asshole", "damn",
		"địt", "đụ", "đéo", "lồn", "cặc", "đĩ", "chó", "ngu",
	}
)

func init() {
	ReloadProfanityWords(defaultWords)
}

func ReloadProfanityWords(words []string) {
	normalized := make([]string, 0, len(words))
	seen := make(map[string]struct{}, len(words))
	for _, word := range words {
		w := normalizeForProfanity(word)
		if w == "" {
			continue
		}
		if _, ok := seen[w]; ok {
			continue
		}
		seen[w] = struct{}{}
		normalized = append(normalized, w)
	}
	if len(normalized) == 0 {
		normalized = append([]string(nil), defaultWords...)
	}

	profanityMu.Lock()
	profanityWords = normalized
	profanityMu.Unlock()
}

func normalizeForProfanity(s string) string {
	s = strings.ToLower(s)
	var b strings.Builder
	for _, r := range s {
		if unicode.IsLetter(r) || unicode.IsNumber(r) {
			b.WriteRune(r)
		}
	}
	return b.String()
}

func ContainsProfanity(text string) bool {
	normalized := normalizeForProfanity(text)
	if normalized == "" {
		return false
	}

	profanityMu.RLock()
	words := profanityWords
	profanityMu.RUnlock()

	for _, word := range words {
		if strings.Contains(normalized, word) {
			return true
		}
	}
	return false
}
