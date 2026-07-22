package repository

import (
	"context"
	"time"

	"gorm.io/gorm"
)

type AnalyticsDayPoint struct {
	Date  string `json:"date"`
	Value int64  `json:"value"`
}

type AnalyticsViewsTrend struct {
	Series  []AnalyticsDayPoint `json:"series"`
	Chapter []AnalyticsDayPoint `json:"chapter"`
}

type AnalyticsOutputTrend struct {
	Uploads  []AnalyticsDayPoint `json:"uploads"`
	Approved []AnalyticsDayPoint `json:"approved"`
}

type AnalyticsDAUTrend struct {
	Points []AnalyticsDayPoint `json:"points"`
}

type AnalyticsKpiMetric struct {
	Value     int64               `json:"value"`
	Delta     *float64            `json:"delta,omitempty"`
	Sparkline []AnalyticsDayPoint `json:"sparkline"`
}

type AnalyticsKpiSummary struct {
	TotalReads        AnalyticsKpiMetric `json:"totalReads"`
	PublishedChapters AnalyticsKpiMetric `json:"publishedChapters"`
	PendingReview     AnalyticsKpiMetric `json:"pendingReview"`
	ActiveUsers       AnalyticsKpiMetric `json:"activeUsers"`
}

type AnalyticsCompletionRate struct {
	Completed      int64   `json:"completed"`
	Incomplete     int64   `json:"incomplete"`
	CompletedPct   float64 `json:"completedPct"`
	IncompletePct  float64 `json:"incompletePct"`
}

type AnalyticsUserMetricBlock struct {
	Current int64               `json:"current"`
	Points  []AnalyticsDayPoint `json:"points"`
}

type AnalyticsUserSummary struct {
	Dau AnalyticsUserMetricBlock `json:"dau"`
	Mau AnalyticsUserMetricBlock `json:"mau"`
}

type AnalyticsTopSeriesItem struct {
	SeriesID       string  `json:"seriesId"`
	Title          string  `json:"title"`
	Author         string  `json:"author,omitempty"`
	ThumbnailURL   string  `json:"thumbnailUrl,omitempty"`
	GenreName      string  `json:"genreName,omitempty"`
	ReadCount      int64   `json:"readCount"`
	CompletionRate float64 `json:"completionRate"`
}

type AnalyticsTopSeries struct {
	Items []AnalyticsTopSeriesItem `json:"items"`
}

type AnalyticsFilter struct {
	CPFilter []string
	Format   string
	GenreID  string
	Days     int
}

func (f AnalyticsFilter) normalizedDays() int {
	if f.Days <= 0 {
		return 14
	}
	if f.Days > 90 {
		return 90
	}
	return f.Days
}

func (f AnalyticsFilter) rangeStart() time.Time {
	days := f.normalizedDays()
	now := time.Now().UTC()
	start := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	return start.AddDate(0, 0, -(days - 1))
}

func (f AnalyticsFilter) previousRangeStart() time.Time {
	return f.rangeStart().AddDate(0, 0, -f.normalizedDays())
}

func calcDeltaPercent(current, previous int64) *float64 {
	if previous == 0 {
		if current == 0 {
			zero := 0.0
			return &zero
		}
		hundred := 100.0
		return &hundred
	}
	v := float64(current-previous) / float64(previous) * 100
	return &v
}

func sumPointValues(points []AnalyticsDayPoint) int64 {
	var total int64
	for _, p := range points {
		total += p.Value
	}
	return total
}

func emptyDaySeries(start time.Time, days int) []AnalyticsDayPoint {
	out := make([]AnalyticsDayPoint, days)
	for i := 0; i < days; i++ {
		d := start.AddDate(0, 0, i)
		out[i] = AnalyticsDayPoint{Date: d.Format("2006-01-02"), Value: 0}
	}
	return out
}

type analyticsDayCountRow struct {
	Day   time.Time
	Count int64
}

func mergeDayCounts(base []AnalyticsDayPoint, rows []analyticsDayCountRow) []AnalyticsDayPoint {
	byDate := make(map[string]int64, len(rows))
	for _, row := range rows {
		byDate[row.Day.UTC().Format("2006-01-02")] = row.Count
	}
	out := make([]AnalyticsDayPoint, len(base))
	for i, point := range base {
		out[i] = AnalyticsDayPoint{
			Date:  point.Date,
			Value: byDate[point.Date],
		}
	}
	return out
}

// chapterViewDailyQuery builds a filtered base query over the chapter_view_daily
// rollup, applying CP/format/genre scoping via the series table.
func (r *Repository) chapterViewDailyQuery(ctx context.Context, f AnalyticsFilter, start time.Time) *gorm.DB {
	q := r.db.WithContext(ctx).
		Table("chapter_view_daily cvd").
		Joins("JOIN series s ON s.id = cvd.series_id AND s.is_deleted = false").
		Where("cvd.date >= ?", start.UTC().Format("2006-01-02"))
	if len(f.CPFilter) > 0 {
		q = q.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		q = q.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		q = q.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	return q
}

func (r *Repository) GetAnalyticsViewsTrend(ctx context.Context, f AnalyticsFilter) (*AnalyticsViewsTrend, error) {
	days := f.normalizedDays()
	start := f.rangeStart()
	base := emptyDaySeries(start, days)

	// Series line: how many distinct series were read per day.
	var seriesRows []analyticsDayCountRow
	if err := r.chapterViewDailyQuery(ctx, f, start).
		Select("cvd.date AS day, COUNT(DISTINCT cvd.series_id) AS count").
		Group("cvd.date").Order("day").
		Scan(&seriesRows).Error; err != nil {
		return nil, err
	}

	// Chapter line: total chapter views per day.
	var chapterRows []analyticsDayCountRow
	if err := r.chapterViewDailyQuery(ctx, f, start).
		Select("cvd.date AS day, COALESCE(SUM(cvd.view_count), 0) AS count").
		Group("cvd.date").Order("day").
		Scan(&chapterRows).Error; err != nil {
		return nil, err
	}

	return &AnalyticsViewsTrend{
		Series:  mergeDayCounts(base, seriesRows),
		Chapter: mergeDayCounts(base, chapterRows),
	}, nil
}

func (r *Repository) GetAnalyticsOutputTrend(ctx context.Context, f AnalyticsFilter) (*AnalyticsOutputTrend, error) {
	days := f.normalizedDays()
	start := f.rangeStart()
	base := emptyDaySeries(start, days)

	uploadQ := r.db.WithContext(ctx).
		Table("chapters c").
		Select("DATE(c.created_at) AS day, COUNT(*) AS count").
		Joins("JOIN series s ON s.id = c.series_id AND s.is_deleted = false").
		Where("c.is_deleted = false AND c.created_at >= ?", start)
	if len(f.CPFilter) > 0 {
		uploadQ = uploadQ.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		uploadQ = uploadQ.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		uploadQ = uploadQ.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	var uploadRows []analyticsDayCountRow
	if err := uploadQ.Group("DATE(c.created_at)").Order("day").Scan(&uploadRows).Error; err != nil {
		return nil, err
	}

	approvedQ := r.db.WithContext(ctx).
		Table("chapter_approval_logs cal").
		Select("DATE(cal.created_at) AS day, COUNT(*) AS count").
		Joins("JOIN chapters c ON c.id = cal.chapter_id AND c.is_deleted = false").
		Joins("JOIN series s ON s.id = c.series_id AND s.is_deleted = false").
		Where("cal.action = ? AND cal.created_at >= ?", "approve", start)
	if len(f.CPFilter) > 0 {
		approvedQ = approvedQ.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		approvedQ = approvedQ.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		approvedQ = approvedQ.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	var approvedRows []analyticsDayCountRow
	if err := approvedQ.Group("DATE(cal.created_at)").Order("day").Scan(&approvedRows).Error; err != nil {
		return nil, err
	}

	return &AnalyticsOutputTrend{
		Uploads:  mergeDayCounts(base, uploadRows),
		Approved: mergeDayCounts(base, approvedRows),
	}, nil
}

func (r *Repository) GetAnalyticsDAUTrend(ctx context.Context, days int) (*AnalyticsDAUTrend, error) {
	f := AnalyticsFilter{Days: days}
	n := f.normalizedDays()
	start := f.rangeStart()
	points, err := r.getAnalyticsDAUPoints(ctx, start, n)
	if err != nil {
		return nil, err
	}
	return &AnalyticsDAUTrend{Points: points}, nil
}

func (r *Repository) getAnalyticsDAUPoints(ctx context.Context, start time.Time, days int) ([]AnalyticsDayPoint, error) {
	base := emptyDaySeries(start, days)

	var rows []analyticsDayCountRow
	err := r.db.WithContext(ctx).
		Table("users").
		Select("DATE(last_login_at) AS day, COUNT(DISTINCT id) AS count").
		Where("last_login_at IS NOT NULL AND last_login_at >= ? AND is_guest = false", start).
		Group("DATE(last_login_at)").
		Order("day").
		Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	return mergeDayCounts(base, rows), nil
}

func (r *Repository) getAnalyticsMAUPoints(ctx context.Context, start time.Time, days int) ([]AnalyticsDayPoint, error) {
	points := emptyDaySeries(start, days)
	if days == 0 {
		return points, nil
	}

	dayIndex := make(map[string]int, days)
	for i, point := range points {
		dayIndex[point.Date] = i
	}

	windowStart := start.AddDate(0, 0, -29)
	endExclusive := start.AddDate(0, 0, days)

	var logins []time.Time
	if err := r.db.WithContext(ctx).
		Table("users").
		Where("last_login_at >= ? AND last_login_at < ? AND is_guest = false", windowStart, endExclusive).
		Pluck("last_login_at", &logins).Error; err != nil {
		return nil, err
	}

	for _, lastLogin := range logins {
		loginDay := time.Date(
			lastLogin.UTC().Year(),
			lastLogin.UTC().Month(),
			lastLogin.UTC().Day(),
			0, 0, 0, 0,
			time.UTC,
		)
		for offset := 0; offset < 30; offset++ {
			day := loginDay.AddDate(0, 0, offset)
			if idx, ok := dayIndex[day.Format("2006-01-02")]; ok {
				points[idx].Value++
			}
		}
	}

	return points, nil
}

func (r *Repository) countReadingActivity(ctx context.Context, f AnalyticsFilter, start, end time.Time) (int64, error) {
	var total int64
	err := r.chapterViewDailyQuery(ctx, f, start).
		Where("cvd.date < ?", end.UTC().Format("2006-01-02")).
		Select("COALESCE(SUM(cvd.view_count), 0)").
		Scan(&total).Error
	return total, err
}

func (r *Repository) getDailyReadingActivity(ctx context.Context, f AnalyticsFilter) ([]AnalyticsDayPoint, error) {
	days := f.normalizedDays()
	start := f.rangeStart()
	base := emptyDaySeries(start, days)

	var rows []analyticsDayCountRow
	if err := r.chapterViewDailyQuery(ctx, f, start).
		Select("cvd.date AS day, COALESCE(SUM(cvd.view_count), 0) AS count").
		Group("cvd.date").Order("day").
		Scan(&rows).Error; err != nil {
		return nil, err
	}
	return mergeDayCounts(base, rows), nil
}

func (r *Repository) countPublishedChapters(ctx context.Context, f AnalyticsFilter, start, end time.Time) (int64, error) {
	q := r.db.WithContext(ctx).
		Table("chapters c").
		Joins("JOIN series s ON s.id = c.series_id AND s.is_deleted = false").
		Where("c.is_deleted = false AND c.status = ? AND c.published_at >= ? AND c.published_at < ?", "published", start, end)
	if len(f.CPFilter) > 0 {
		q = q.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		q = q.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		q = q.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	var count int64
	err := q.Count(&count).Error
	return count, err
}

func (r *Repository) getDailyPublishedChapters(ctx context.Context, f AnalyticsFilter) ([]AnalyticsDayPoint, error) {
	days := f.normalizedDays()
	start := f.rangeStart()
	base := emptyDaySeries(start, days)

	q := r.db.WithContext(ctx).
		Table("chapters c").
		Select("DATE(c.published_at) AS day, COUNT(*) AS count").
		Joins("JOIN series s ON s.id = c.series_id AND s.is_deleted = false").
		Where("c.is_deleted = false AND c.status = ? AND c.published_at >= ?", "published", start)
	if len(f.CPFilter) > 0 {
		q = q.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		q = q.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		q = q.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	var rows []analyticsDayCountRow
	if err := q.Group("DATE(c.published_at)").Order("day").Scan(&rows).Error; err != nil {
		return nil, err
	}
	return mergeDayCounts(base, rows), nil
}

func (r *Repository) countPendingReview(ctx context.Context, f AnalyticsFilter) (int64, error) {
	q := r.db.WithContext(ctx).
		Table("chapters c").
		Joins("JOIN series s ON s.id = c.series_id AND s.is_deleted = false").
		Where("c.is_deleted = false AND c.status = ?", "pending_review")
	if len(f.CPFilter) > 0 {
		q = q.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		q = q.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		q = q.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	var count int64
	err := q.Count(&count).Error
	return count, err
}

func (r *Repository) countSubmissions(ctx context.Context, f AnalyticsFilter, start, end time.Time) (int64, error) {
	q := r.db.WithContext(ctx).
		Table("chapter_approval_logs cal").
		Joins("JOIN chapters c ON c.id = cal.chapter_id AND c.is_deleted = false").
		Joins("JOIN series s ON s.id = c.series_id AND s.is_deleted = false").
		Where("cal.action = ? AND cal.created_at >= ? AND cal.created_at < ?", "submit", start, end)
	if len(f.CPFilter) > 0 {
		q = q.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		q = q.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		q = q.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	var count int64
	err := q.Count(&count).Error
	return count, err
}

func (r *Repository) getDailySubmissions(ctx context.Context, f AnalyticsFilter) ([]AnalyticsDayPoint, error) {
	days := f.normalizedDays()
	start := f.rangeStart()
	base := emptyDaySeries(start, days)

	q := r.db.WithContext(ctx).
		Table("chapter_approval_logs cal").
		Select("DATE(cal.created_at) AS day, COUNT(*) AS count").
		Joins("JOIN chapters c ON c.id = cal.chapter_id AND c.is_deleted = false").
		Joins("JOIN series s ON s.id = c.series_id AND s.is_deleted = false").
		Where("cal.action = ? AND cal.created_at >= ?", "submit", start)
	if len(f.CPFilter) > 0 {
		q = q.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		q = q.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		q = q.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	var rows []analyticsDayCountRow
	if err := q.Group("DATE(cal.created_at)").Order("day").Scan(&rows).Error; err != nil {
		return nil, err
	}
	return mergeDayCounts(base, rows), nil
}

func (r *Repository) countActiveReaders(ctx context.Context, f AnalyticsFilter, start, end time.Time) (int64, error) {
	q := r.db.WithContext(ctx).
		Table("reading_progress rp").
		Joins("JOIN series s ON s.id = rp.series_id AND s.is_deleted = false").
		Where("rp.updated_at >= ? AND rp.updated_at < ?", start, end)
	if len(f.CPFilter) > 0 {
		q = q.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		q = q.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		q = q.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	var count int64
	err := q.Distinct("rp.user_id").Count(&count).Error
	return count, err
}

func (r *Repository) getDailyActiveReaders(ctx context.Context, f AnalyticsFilter) ([]AnalyticsDayPoint, error) {
	days := f.normalizedDays()
	start := f.rangeStart()
	base := emptyDaySeries(start, days)

	q := r.db.WithContext(ctx).
		Table("reading_progress rp").
		Select("DATE(rp.updated_at) AS day, COUNT(DISTINCT rp.user_id) AS count").
		Joins("JOIN series s ON s.id = rp.series_id AND s.is_deleted = false").
		Where("rp.updated_at >= ?", start)
	if len(f.CPFilter) > 0 {
		q = q.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		q = q.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		q = q.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}
	var rows []analyticsDayCountRow
	if err := q.Group("DATE(rp.updated_at)").Order("day").Scan(&rows).Error; err != nil {
		return nil, err
	}
	return mergeDayCounts(base, rows), nil
}

func (r *Repository) countDistinctLogins(ctx context.Context, start, end time.Time) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Table("users").
		Where("last_login_at IS NOT NULL AND last_login_at >= ? AND last_login_at < ? AND is_guest = false", start, end).
		Distinct("id").
		Count(&count).Error
	return count, err
}

func (r *Repository) GetAnalyticsKPI(ctx context.Context, f AnalyticsFilter, globalUsers bool) (*AnalyticsKpiSummary, error) {
	start := f.rangeStart()
	end := start.AddDate(0, 0, f.normalizedDays())
	prevStart := f.previousRangeStart()

	readSparkline, err := r.getDailyReadingActivity(ctx, f)
	if err != nil {
		return nil, err
	}
	currentReads, err := r.countReadingActivity(ctx, f, start, end)
	if err != nil {
		return nil, err
	}
	prevReads, err := r.countReadingActivity(ctx, f, prevStart, start)
	if err != nil {
		return nil, err
	}

	pubSparkline, err := r.getDailyPublishedChapters(ctx, f)
	if err != nil {
		return nil, err
	}
	currentPub, err := r.countPublishedChapters(ctx, f, start, end)
	if err != nil {
		return nil, err
	}
	prevPub, err := r.countPublishedChapters(ctx, f, prevStart, start)
	if err != nil {
		return nil, err
	}

	pendingCount, err := r.countPendingReview(ctx, f)
	if err != nil {
		return nil, err
	}
	pendingSparkline, err := r.getDailySubmissions(ctx, f)
	if err != nil {
		return nil, err
	}
	currentSubmits, err := r.countSubmissions(ctx, f, start, end)
	if err != nil {
		return nil, err
	}
	prevSubmits, err := r.countSubmissions(ctx, f, prevStart, start)
	if err != nil {
		return nil, err
	}

	var activeSparkline []AnalyticsDayPoint
	var currentActive int64
	var prevActive int64
	if globalUsers {
		dauTrend, err := r.GetAnalyticsDAUTrend(ctx, f.Days)
		if err != nil {
			return nil, err
		}
		activeSparkline = dauTrend.Points
		currentActive, err = r.countDistinctLogins(ctx, start, end)
		if err != nil {
			return nil, err
		}
		prevActive, err = r.countDistinctLogins(ctx, prevStart, start)
		if err != nil {
			return nil, err
		}
	} else {
		activeSparkline, err = r.getDailyActiveReaders(ctx, f)
		if err != nil {
			return nil, err
		}
		currentActive, err = r.countActiveReaders(ctx, f, start, end)
		if err != nil {
			return nil, err
		}
		prevActive, err = r.countActiveReaders(ctx, f, prevStart, start)
		if err != nil {
			return nil, err
		}
	}

	return &AnalyticsKpiSummary{
		TotalReads: AnalyticsKpiMetric{
			Value:     currentReads,
			Delta:     calcDeltaPercent(currentReads, prevReads),
			Sparkline: readSparkline,
		},
		PublishedChapters: AnalyticsKpiMetric{
			Value:     currentPub,
			Delta:     calcDeltaPercent(currentPub, prevPub),
			Sparkline: pubSparkline,
		},
		PendingReview: AnalyticsKpiMetric{
			Value:     pendingCount,
			Delta:     calcDeltaPercent(currentSubmits, prevSubmits),
			Sparkline: pendingSparkline,
		},
		ActiveUsers: AnalyticsKpiMetric{
			Value:     currentActive,
			Delta:     calcDeltaPercent(currentActive, prevActive),
			Sparkline: activeSparkline,
		},
	}, nil
}

func (r *Repository) GetAnalyticsCompletionRate(ctx context.Context, f AnalyticsFilter) (*AnalyticsCompletionRate, error) {
	start := f.rangeStart()

	base := r.db.WithContext(ctx).
		Table("reading_progress rp").
		Joins("JOIN series s ON s.id = rp.series_id AND s.is_deleted = false").
		Where("rp.updated_at >= ?", start)
	if len(f.CPFilter) > 0 {
		base = base.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		base = base.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		base = base.Joins("JOIN series_genres sg ON sg.series_id = s.id").
			Where("sg.genre_id = ?", f.GenreID)
	}

	var completed int64
	if err := base.Session(&gorm.Session{}).Where("rp.percent >= ?", 100).Count(&completed).Error; err != nil {
		return nil, err
	}
	var total int64
	if err := base.Count(&total).Error; err != nil {
		return nil, err
	}
	incomplete := total - completed
	if total == 0 {
		return &AnalyticsCompletionRate{}, nil
	}
	completedPct := float64(completed) / float64(total) * 100
	return &AnalyticsCompletionRate{
		Completed:     completed,
		Incomplete:    incomplete,
		CompletedPct:  completedPct,
		IncompletePct: 100 - completedPct,
	}, nil
}

const (
	userActivityDAUDays   = 30
	userActivityMAUMonths = 12
)

func userActivityTodayUTC() time.Time {
	now := time.Now().UTC()
	return time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
}

func userActivityInclusiveDays(start, end time.Time) int {
	if end.Before(start) {
		return 0
	}
	return int(end.Sub(start).Hours()/24) + 1
}

func (r *Repository) GetAnalyticsUserSummary(ctx context.Context) (*AnalyticsUserSummary, error) {
	today := userActivityTodayUTC()
	tomorrow := today.AddDate(0, 0, 1)
	monthStart := time.Date(today.Year(), today.Month(), 1, 0, 0, 0, 0, time.UTC)

	var dauToday int64
	if err := r.db.WithContext(ctx).
		Table("users").
		Where("last_login_at >= ? AND last_login_at < ? AND is_guest = false", today, tomorrow).
		Count(&dauToday).Error; err != nil {
		return nil, err
	}

	var mauCurrent int64
	if err := r.db.WithContext(ctx).
		Table("users").
		Where("last_login_at >= ? AND is_guest = false", monthStart).
		Count(&mauCurrent).Error; err != nil {
		return nil, err
	}

	dauStart := today.AddDate(0, 0, -(userActivityDAUDays - 1))
	dauPoints, err := r.getAnalyticsDAUPoints(ctx, dauStart, userActivityDAUDays)
	if err != nil {
		return nil, err
	}

	mauStart := today.AddDate(0, -userActivityMAUMonths, 0)
	mauDays := userActivityInclusiveDays(mauStart, today)
	mauPoints, err := r.getAnalyticsMAUPoints(ctx, mauStart, mauDays)
	if err != nil {
		return nil, err
	}

	return &AnalyticsUserSummary{
		Dau: AnalyticsUserMetricBlock{
			Current: dauToday,
			Points:  dauPoints,
		},
		Mau: AnalyticsUserMetricBlock{
			Current: mauCurrent,
			Points:  mauPoints,
		},
	}, nil
}

type topSeriesRow struct {
	SeriesID       string
	Title          string
	Author         string
	ThumbnailURL   string
	GenreName      string
	ReadCount      int64
	CompletionRate float64
}

func (r *Repository) GetAnalyticsTopSeries(ctx context.Context, f AnalyticsFilter, limit int) (*AnalyticsTopSeries, error) {
	if limit <= 0 {
		limit = 10
	}
	if limit > 10 {
		limit = 10
	}
	start := f.rangeStart()

	startDate := start.UTC().Format("2006-01-02")
	q := r.db.WithContext(ctx).
		Table("chapter_view_daily cvd").
		Select(`
			s.id AS series_id,
			s.title_vn AS title,
			COALESCE(s.author, '') AS author,
			COALESCE(s.thumbnail_url, '') AS thumbnail_url,
			COALESCE((
				SELECT g.name FROM series_genres sg
				JOIN genres g ON g.id = sg.genre_id
				WHERE sg.series_id = s.id
				ORDER BY g.name LIMIT 1
			), '') AS genre_name,
			COALESCE(SUM(cvd.view_count), 0) AS read_count,
			COALESCE((
				SELECT ROUND(100.0 * SUM(CASE WHEN rp.percent >= 100 THEN 1 ELSE 0 END)::numeric / NULLIF(COUNT(*), 0), 1)
				FROM reading_progress rp
				WHERE rp.series_id = s.id AND rp.updated_at >= ?
			), 0) AS completion_rate
		`, start).
		Joins("JOIN series s ON s.id = cvd.series_id AND s.is_deleted = false").
		Where("cvd.date >= ?", startDate).
		Group("s.id, s.title_vn, s.author, s.thumbnail_url").
		Order("read_count DESC").
		Limit(limit)
	if len(f.CPFilter) > 0 {
		q = q.Where("s.content_provider_id IN ?", f.CPFilter)
	}
	if f.Format != "" {
		q = q.Where("s.format = ?", f.Format)
	}
	if f.GenreID != "" {
		q = q.Joins("JOIN series_genres sg_filter ON sg_filter.series_id = s.id").
			Where("sg_filter.genre_id = ?", f.GenreID)
	}

	var rows []topSeriesRow
	if err := q.Scan(&rows).Error; err != nil {
		return nil, err
	}
	items := make([]AnalyticsTopSeriesItem, len(rows))
	for i, row := range rows {
		items[i] = AnalyticsTopSeriesItem{
			SeriesID:       row.SeriesID,
			Title:          row.Title,
			Author:         row.Author,
			ThumbnailURL:   row.ThumbnailURL,
			GenreName:      row.GenreName,
			ReadCount:      row.ReadCount,
			CompletionRate: row.CompletionRate,
		}
	}
	return &AnalyticsTopSeries{Items: items}, nil
}
