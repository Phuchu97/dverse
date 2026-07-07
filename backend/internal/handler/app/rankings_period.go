package app

import "time"

func parseRankingPeriod(raw string) string {
	switch raw {
	case "week", "month", "all":
		return raw
	default:
		return "all"
	}
}

func rankingViewSince(period string) *time.Time {
	now := time.Now()
	switch period {
	case "week":
		t := now.AddDate(0, 0, -7)
		return &t
	case "month":
		t := now.AddDate(0, -1, 0)
		return &t
	default:
		return nil
	}
}
