package cms

// ListSeries godoc
// @Summary      List series (paginated)
// @Description  Search and filter series with pagination. Requires `series.view`. CP-scoped roles see only their providers' series.
// @Tags         Series
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        body  body      apidto.SeriesListRequest  false  "Filter and pagination"
// @Success      200   {object}  apidto.SeriesListResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      500   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/series/list [post]
func _swaggerListSeries() {}

// GetSeries godoc
// @Summary      Get series
// @Description  Get series detail including genre/trope/mood IDs. Requires `series.view`.
// @Tags         Series
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Series ID"
// @Success      200  {object}  github_com_dverse_backend_internal_models.Series
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/series/{id} [get]
func _swaggerGetSeries() {}

// CreateSeries godoc
// @Summary      Create series
// @Description  Create a new series under a Content Provider. Slug is auto-generated if omitted. Requires `series.create`.
// @Tags         Series
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        body  body      apidto.SeriesRequest  true  "Series data"
// @Success      201   {object}  github_com_dverse_backend_internal_models.Series
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/series [post]
func _swaggerCreateSeries() {}

// UpdateSeries godoc
// @Summary      Update series
// @Description  Full update of series metadata and taxonomy links. Requires `series.edit`.
// @Tags         Series
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string              true  "Series ID"
// @Param        body  body      apidto.SeriesRequest  true  "Series data"
// @Success      200   {object}  github_com_dverse_backend_internal_models.Series
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      404   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/series/{id} [put]
func _swaggerUpdateSeries() {}

// PatchSeries godoc
// @Summary      Partial update series
// @Description  Patch individual series fields without full replacement. Creates audit log entry. Requires `series.edit`.
// @Tags         Series
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string                    true  "Series ID"
// @Param        body  body      apidto.SeriesPatchRequest  true  "Fields to update"
// @Success      200   {object}  github_com_dverse_backend_internal_models.Series
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      404   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/series/{id} [patch]
func _swaggerPatchSeries() {}

// DeleteSeries godoc
// @Summary      Delete series (soft)
// @Description  Soft-delete a series (sets is_deleted=true). Requires `series.delete`.
// @Tags         Series
// @Security     BearerAuth
// @Param        id   path  string  true  "Series ID"
// @Success      204  "No Content"
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/series/{id} [delete]
func _swaggerDeleteSeries() {}

// ArchiveSeries godoc
// @Summary      Archive series
// @Description  Mark series as archived. Requires `series.edit`.
// @Tags         Series
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Series ID"
// @Success      200  {object}  github_com_dverse_backend_internal_models.Series
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/series/{id}/archive [patch]
func _swaggerArchiveSeries() {}

// UnarchiveSeries godoc
// @Summary      Unarchive series
// @Description  Restore an archived series. Requires `series.edit`.
// @Tags         Series
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Series ID"
// @Success      200  {object}  github_com_dverse_backend_internal_models.Series
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/series/{id}/unarchive [patch]
func _swaggerUnarchiveSeries() {}

// DuplicateSeries godoc
// @Summary      Duplicate series
// @Description  Clone a series with a new slug and "(Copy)" title suffix. Requires `series.create`.
// @Tags         Series
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Source Series ID"
// @Success      201  {object}  github_com_dverse_backend_internal_models.Series
// @Failure      400  {object}  apidto.ErrorResponse
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/series/{id}/duplicate [post]
func _swaggerDuplicateSeries() {}

// SeriesAuditLogs godoc
// @Summary      Series audit logs
// @Description  List audit log entries for a series (up to 100). Requires `series.view`.
// @Tags         Series
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Series ID"
// @Success      200  {array}   github_com_dverse_backend_internal_models.AuditLog
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/series/{id}/audit-logs [get]
func _swaggerSeriesAuditLogs() {}

// ExportSeries godoc
// @Summary      Export series CSV
// @Description  Download series list as CSV. Requires `series.view`.
// @Tags         Series
// @Produce      text/csv
// @Security     BearerAuth
// @Success      200  {file}    file
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/series/export [get]
func _swaggerExportSeries() {}

// ListChaptersBySeries godoc
// @Summary      List chapters by series
// @Description  List all chapters belonging to a series. Requires `chapter.view`.
// @Tags         Chapters
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Series ID"
// @Success      200  {array}   github_com_dverse_backend_internal_models.Chapter
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/series/{id}/chapters [get]
func _swaggerListChaptersBySeries() {}

// CreateChapter godoc
// @Summary      Create chapter
// @Description  Create a new chapter in draft status for a series. Requires `chapter.upload`.
// @Tags         Chapters
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string               true  "Series ID"
// @Param        body  body      apidto.ChapterRequest  true  "Chapter metadata"
// @Success      201   {object}  github_com_dverse_backend_internal_models.Chapter
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      404   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/series/{id}/chapters [post]
func _swaggerCreateChapter() {}
