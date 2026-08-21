package service

// Read thresholds: how far into a chapter counts as "đã đọc".
// Server-authoritative — clients report position only, never read-ness.
const (
	// ChapterReadThresholdPercent applies to multi-chapter series.
	ChapterReadThresholdPercent = 50.0
	// OneshotReadThresholdPercent is higher: a oneshot has exactly one chapter,
	// so a 50% bar would report the whole series finished mid-page.
	OneshotReadThresholdPercent = 90.0
)

// ChapterReadThreshold returns the read threshold for a series type
// ("series" | "oneshot").
func ChapterReadThreshold(seriesType string) float64 {
	if seriesType == "oneshot" {
		return OneshotReadThresholdPercent
	}
	return ChapterReadThresholdPercent
}

// ChapterPositionPercent normalises a reported reading position to 0..100.
//
// Novel readers report a percent; older manga bundles report only a page number
// (percent arrives as the zero value), so manga position is derived from the
// chapter's page count. Newer clients send both and the percent wins.
func ChapterPositionPercent(percent float64, pageNumber, pageCount int) float64 {
	if percent > 0 {
		return clampPercent(percent)
	}
	if pageNumber > 0 && pageCount > 0 {
		if pageNumber >= pageCount {
			return 100
		}
		return clampPercent(float64(pageNumber) / float64(pageCount) * 100)
	}
	return 0
}

// ReachedChapterReadThreshold reports whether a position is far enough into the
// chapter to mark it read, for the given series type.
func ReachedChapterReadThreshold(seriesType string, percent float64, pageNumber, pageCount int) bool {
	return ChapterPositionPercent(percent, pageNumber, pageCount) >= ChapterReadThreshold(seriesType)
}

// SeriesCompletionPercent is the single place the zero-published-chapters case,
// the read > total clamp, and the 1% floor are handled, so no call site can get
// them wrong.
//
// The floor matters: on a 600-chapter series, 2 chapters read truncates to 0%,
// which reads as "nothing saved" — the exact bug this feature set out to fix.
// Anyone who has finished at least one chapter is shown at least 1%, and 100% is
// reserved for actually having read everything.
func SeriesCompletionPercent(read, total int64) int {
	if total <= 0 || read <= 0 {
		return 0
	}
	if read >= total {
		return 100
	}
	pct := int((read*100 + total/2) / total) // rounded, not truncated
	if pct < 1 {
		return 1
	}
	if pct > 99 {
		return 99 // only a full read shows 100%
	}
	return pct
}

// IsSeriesCaughtUp reports whether the user has read every published chapter.
// Note this is "đã đọc hết", distinct from series.status == "completed", which
// means the series itself finished publishing.
func IsSeriesCaughtUp(read, total int64) bool {
	return total > 0 && read >= total
}

func clampPercent(v float64) float64 {
	if v < 0 {
		return 0
	}
	if v > 100 {
		return 100
	}
	return v
}
