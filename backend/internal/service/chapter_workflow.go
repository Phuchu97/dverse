package service

import (
	"errors"
	"fmt"
)

var (
	ErrInvalidTransition = errors.New("invalid chapter status transition")
	ErrChapterLocked     = errors.New("chapter cannot be modified in current status")
)

var allowedTransitions = map[string][]string{
	"draft":          {"pending_review"},
	"pending_review": {"approved", "draft"},
	"approved":       {"published", "scheduled"},
	"scheduled":      {"published", "approved"},
	"published":      {"hidden"},
	"hidden":         {"published"},
}

func CanTransition(from, to string) bool {
	for _, t := range allowedTransitions[from] {
		if t == to {
			return true
		}
	}
	return false
}

func ValidateTransition(from, to string) error {
	if !CanTransition(from, to) {
		return fmt.Errorf("%w: %s -> %s", ErrInvalidTransition, from, to)
	}
	return nil
}
