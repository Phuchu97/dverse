package cms

// ListContentProviders godoc
// @Summary      List content providers
// @Description  List Content Providers. CP-scoped roles only see assigned providers. Requires `cp_management.view`.
// @Tags         Content Providers
// @Produce      json
// @Security     BearerAuth
// @Param        status  query     string  false  "Filter by status"  Enums(active, inactive, suspended)
// @Param        search  query     string  false  "Search by name or contact email"
// @Success      200     {array}   github_com_dverse_backend_internal_models.ContentProvider
// @Failure      401     {object}  apidto.ErrorResponse
// @Failure      403     {object}  apidto.ErrorResponse
// @Failure      500     {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/content-providers [get]
func _swaggerListContentProviders() {}

// GetContentProvider godoc
// @Summary      Get content provider
// @Description  Get a Content Provider by ID. Requires `cp_management.view` and CP access.
// @Tags         Content Providers
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Content Provider ID"
// @Success      200  {object}  github_com_dverse_backend_internal_models.ContentProvider
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/content-providers/{id} [get]
func _swaggerGetContentProvider() {}

// CreateContentProvider godoc
// @Summary      Create content provider
// @Description  Create a new Content Provider. Requires `cp_management.create`.
// @Tags         Content Providers
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        body  body      apidto.ContentProviderRequest  true  "Content Provider data"
// @Success      201   {object}  github_com_dverse_backend_internal_models.ContentProvider
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/content-providers [post]
func _swaggerCreateContentProvider() {}

// UpdateContentProvider godoc
// @Summary      Update content provider
// @Description  Full update of a Content Provider. Requires `cp_management.edit`.
// @Tags         Content Providers
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string                         true  "Content Provider ID"
// @Param        body  body      apidto.ContentProviderRequest  true  "Content Provider data"
// @Success      200   {object}  github_com_dverse_backend_internal_models.ContentProvider
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      404   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/content-providers/{id} [put]
func _swaggerUpdateContentProvider() {}

// PatchContentProviderStatus godoc
// @Summary      Update content provider status
// @Description  Change Content Provider status (active/inactive/suspended). Requires `cp_management.edit`.
// @Tags         Content Providers
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string               true  "Content Provider ID"
// @Param        body  body      apidto.CPStatusRequest  true  "New status"
// @Success      200   {object}  apidto.MessageResponse
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/content-providers/{id}/status [patch]
func _swaggerPatchContentProviderStatus() {}

// ContentProviderSummary godoc
// @Summary      Content provider summary
// @Description  Series/chapter counts and pending review count for a Content Provider.
// @Tags         Content Providers
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Content Provider ID"
// @Success      200  {object}  apidto.CPStats
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/content-providers/{id}/summary [get]
func _swaggerContentProviderSummary() {}

// ContentProviderStorageStats godoc
// @Summary      Content provider storage stats
// @Description  Total page count and storage size (KB) for a Content Provider's uploaded chapter pages.
// @Tags         Content Providers
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Content Provider ID"
// @Success      200  {object}  apidto.CPStorageStats
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/content-providers/{id}/storage-stats [get]
func _swaggerContentProviderStorageStats() {}

// ExportContentProviders godoc
// @Summary      Export content providers CSV
// @Description  Download Content Providers as CSV. Requires `cp_management.view`.
// @Tags         Content Providers
// @Produce      text/csv
// @Security     BearerAuth
// @Success      200  {file}    file
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/content-providers/export [get]
func _swaggerExportContentProviders() {}
