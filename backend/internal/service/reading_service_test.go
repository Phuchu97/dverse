package service

import "testing"

func TestChapterReadThreshold(t *testing.T) {
	if got := ChapterReadThreshold("series"); got != 50 {
		t.Errorf("series threshold = %v, want 50", got)
	}
	if got := ChapterReadThreshold(""); got != 50 {
		t.Errorf("empty type threshold = %v, want 50 (default)", got)
	}
	// A oneshot is the whole series, so a 50% bar would report it finished
	// while the reader is still mid-page.
	if got := ChapterReadThreshold("oneshot"); got != 90 {
		t.Errorf("oneshot threshold = %v, want 90", got)
	}
}

func TestChapterPositionPercent(t *testing.T) {
	cases := []struct {
		name      string
		percent   float64
		page      int
		pageCount int
		want      float64
	}{
		{"percent wins when sent", 42, 3, 10, 42},
		{"derived from pages when percent absent", 0, 5, 10, 50},
		{"last page is always 100", 0, 10, 10, 100},
		{"page beyond count still caps at 100", 0, 12, 10, 100},
		{"single page chapter", 0, 1, 1, 100},
		{"nothing to go on", 0, 0, 0, 0},
		{"page number without page count", 0, 4, 0, 0},
		{"percent clamped above 100", 150, 0, 0, 100},
		{"negative percent falls through to pages", -5, 5, 10, 50},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := ChapterPositionPercent(tc.percent, tc.page, tc.pageCount); got != tc.want {
				t.Errorf("ChapterPositionPercent(%v, %d, %d) = %v, want %v",
					tc.percent, tc.page, tc.pageCount, got, tc.want)
			}
		})
	}
}

func TestReachedChapterReadThreshold(t *testing.T) {
	// Manga clients that report only a page number must still be able to cross.
	if !ReachedChapterReadThreshold("series", 0, 5, 10) {
		t.Error("page 5/10 should reach the 50% threshold for a series")
	}
	if ReachedChapterReadThreshold("series", 0, 4, 10) {
		t.Error("page 4/10 should not reach the 50% threshold")
	}
	// Oneshot needs 90%.
	if ReachedChapterReadThreshold("oneshot", 60, 0, 0) {
		t.Error("60% should not mark a oneshot read")
	}
	if !ReachedChapterReadThreshold("oneshot", 95, 0, 0) {
		t.Error("95% should mark a oneshot read")
	}
	// A oneshot's last page is 100% and must qualify.
	if !ReachedChapterReadThreshold("oneshot", 0, 8, 8) {
		t.Error("last page of a oneshot should mark it read")
	}
}

func TestSeriesCompletionPercent(t *testing.T) {
	cases := []struct {
		name        string
		read, total int64
		want        int
	}{
		{"nothing read", 0, 20, 0},
		{"no published chapters", 5, 0, 0},
		{"both zero", 0, 0, 0},
		{"half", 10, 20, 50},
		{"all read is 100", 20, 20, 100},
		// The floor: on a long series a couple of chapters truncates to 0%,
		// which reads as "nothing saved" — the bug this feature fixes.
		{"tiny fraction floors to 1", 2, 624, 1},
		{"one of many floors to 1", 1, 1000, 1},
		// 100% is reserved for a genuinely complete read.
		{"almost done caps at 99", 199, 200, 99},
		{"rounding does not reach 100", 997, 1000, 99},
		// Unpublishing a read chapter must never produce >100%.
		{"read exceeds total clamps", 25, 20, 100},
		{"rounds to nearest", 1, 3, 33},
		{"rounds up", 2, 3, 67},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := SeriesCompletionPercent(tc.read, tc.total); got != tc.want {
				t.Errorf("SeriesCompletionPercent(%d, %d) = %d, want %d",
					tc.read, tc.total, got, tc.want)
			}
		})
	}
}

func TestIsSeriesCaughtUp(t *testing.T) {
	if IsSeriesCaughtUp(0, 0) {
		t.Error("a series with no published chapters is not caught up")
	}
	if IsSeriesCaughtUp(3, 5) {
		t.Error("3 of 5 is not caught up")
	}
	if !IsSeriesCaughtUp(5, 5) {
		t.Error("5 of 5 is caught up")
	}
	if !IsSeriesCaughtUp(6, 5) {
		t.Error("a stale extra mark should still count as caught up")
	}
}
