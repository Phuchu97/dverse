package cms

// Dashboard godoc
// @Summary      Dashboard statistics
// @Description  Aggregate counts for series, chapters, published/pending chapters, CPs, and app users. CP-scoped roles see only their assigned providers' data.
// @Tags         Dashboard
// @Produce      json
// @Security     BearerAuth
// @Success      200  {object}  apidto.DashboardStats
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/dashboard/stats [get]
func _swaggerDashboardStats() {}

// PendingChapters godoc
// @Summary      Pending review chapters
// @Description  List up to 20 chapters awaiting approval (status=pending_review), filtered by CP scope.
// @Tags         Dashboard
// @Produce      json
// @Security     BearerAuth
// @Success      200  {array}   github_com_dverse_backend_internal_models.Chapter
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/dashboard/pending-chapters [get]
func _swaggerDashboardPendingChapters() {}

// CPStats godoc
// @Summary      Content Provider dashboard stats
// @Description  Series/chapter counts and storage estimate for a specific Content Provider.
// @Tags         Dashboard
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Content Provider ID"
// @Success      200  {object}  apidto.CPStats
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/dashboard/cp/{id}/stats [get]
func _swaggerDashboardCPStats() {}
