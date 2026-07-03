package service

import (
	"strings"
	"unicode"
)

var badWords = []string{
	// English stubs
	"fuck", "shit", "bitch", "asshole", "damn",
	// Vietnamese stubs
	"địt", "đụ", "đéo", "lồn", "cặc", "đĩ", "chó", "ngu",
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
	for _, word := range badWords {
		if strings.Contains(normalized, normalizeForProfanity(word)) {
			return true
		}
	}
	return false
}
