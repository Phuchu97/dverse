package cms

// ListChapters godoc
// @Summary      List chapters (paginated)
// @Description  Search and filter chapters across series with pagination. Requires `chapter.view`.
// @Tags         Chapters
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        body  body      apidto.ChapterListRequest  false  "Filter and pagination"
// @Success      200   {object}  apidto.ChapterListResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      500   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/list [post]
func _swaggerListChapters() {}

// GetChapter godoc
// @Summary      Get chapter
// @Description  Get chapter detail including pages. Requires `chapter.view`.
// @Tags         Chapters
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Chapter ID"
// @Success      200  {object}  github_com_dverse_backend_internal_models.Chapter
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id} [get]
func _swaggerGetChapter() {}

// UpdateChapter godoc
// @Summary      Update chapter
// @Description  Update chapter metadata. Requires `chapter.edit`.
// @Tags         Chapters
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string                true  "Chapter ID"
// @Param        body  body      apidto.ChapterRequest  true  "Chapter data"
// @Success      200   {object}  github_com_dverse_backend_internal_models.Chapter
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      404   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id} [put]
func _swaggerUpdateChapter() {}

// PatchChapter godoc
// @Summary      Partial update chapter
// @Description  Patch individual chapter fields (title, unlock settings, preview, etc.). Requires `chapter.edit`.
// @Tags         Chapters
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string                     true  "Chapter ID"
// @Param        body  body      apidto.ChapterPatchRequest  true  "Fields to update"
// @Success      200   {object}  github_com_dverse_backend_internal_models.Chapter
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      404   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id} [patch]
func _swaggerPatchChapter() {}

// UploadChapterPages godoc
// @Summary      Upload chapter pages
// @Description  Upload one or more page images for a webtoon/comic chapter via multipart form. Images are stored in MinIO. Requires `chapter.upload`.
// @Tags         Chapters
// @Accept       multipart/form-data
// @Produce      json
// @Security     BearerAuth
// @Param        id     path      string   true   "Chapter ID"
// @Param        files  formData  file     true   "Page image files (multiple allowed)"
// @Success      201    {object}  apidto.UploadPagesResponse
// @Failure      400    {object}  apidto.ErrorResponse
// @Failure      401    {object}  apidto.ErrorResponse
// @Failure      403    {object}  apidto.ErrorResponse
// @Failure      404    {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/pages [post]
func _swaggerUploadChapterPages() {}

// ReorderChapterPages godoc
// @Summary      Reorder chapter pages
// @Description  Reorder pages by providing an ordered list of page IDs. Requires `chapter.edit`.
// @Tags         Chapters
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string                      true  "Chapter ID"
// @Param        body  body      apidto.ReorderPagesRequest  true  "Ordered page IDs"
// @Success      200   {object}  apidto.MessageResponse
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      404   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/pages/reorder [put]
func _swaggerReorderChapterPages() {}

// DeleteChapterPage godoc
// @Summary      Delete chapter page
// @Description  Delete a single page from a chapter and remove its image from MinIO. Requires `chapter.edit`.
// @Tags         Chapters
// @Security     BearerAuth
// @Param        id      path  string  true  "Chapter ID"
// @Param        pageId  path  string  true  "Page ID"
// @Success      204     "No Content"
// @Failure      401     {object}  apidto.ErrorResponse
// @Failure      403     {object}  apidto.ErrorResponse
// @Failure      404     {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/pages/{pageId} [delete]
func _swaggerDeleteChapterPage() {}

// SubmitChapter godoc
// @Summary      Submit chapter for review
// @Description  Transition chapter from `draft` to `pending_review`. Requires `chapter.edit`.
// @Tags         Chapters
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Chapter ID"
// @Success      200  {object}  github_com_dverse_backend_internal_models.Chapter
// @Failure      400  {object}  apidto.ErrorResponse
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/submit [post]
func _swaggerSubmitChapter() {}

// ApproveChapter godoc
// @Summary      Approve chapter
// @Description  Transition chapter from `pending_review` to `approved`. Requires `chapter.approve`.
// @Tags         Chapters
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Chapter ID"
// @Success      200  {object}  github_com_dverse_backend_internal_models.Chapter
// @Failure      400  {object}  apidto.ErrorResponse
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/approve [post]
func _swaggerApproveChapter() {}

// RejectChapter godoc
// @Summary      Reject chapter
// @Description  Reject a pending chapter and return it to `draft` status. Requires `chapter.approve`.
// @Tags         Chapters
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string                      true  "Chapter ID"
// @Param        body  body      apidto.RejectChapterRequest  false  "Rejection reason"
// @Success      200   {object}  github_com_dverse_backend_internal_models.Chapter
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      404   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/reject [post]
func _swaggerRejectChapter() {}

// PublishChapter godoc
// @Summary      Publish chapter
// @Description  Publish an approved chapter immediately (sets published_at). Creates version snapshot. Requires `chapter.publish`.
// @Tags         Chapters
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Chapter ID"
// @Success      200  {object}  github_com_dverse_backend_internal_models.Chapter
// @Failure      400  {object}  apidto.ErrorResponse
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/publish [post]
func _swaggerPublishChapter() {}

// UnpublishChapter godoc
// @Summary      Unpublish chapter
// @Description  Hide a published chapter (transition to `hidden`). Requires `chapter.publish`.
// @Tags         Chapters
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Chapter ID"
// @Success      200  {object}  github_com_dverse_backend_internal_models.Chapter
// @Failure      400  {object}  apidto.ErrorResponse
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/unpublish [post]
func _swaggerUnpublishChapter() {}

// ScheduleChapter godoc
// @Summary      Schedule chapter publish
// @Description  Schedule an approved chapter for future publish (RFC3339 datetime). Background worker auto-publishes at scheduled time. Requires `chapter.schedule`.
// @Tags         Chapters
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string                        true  "Chapter ID"
// @Param        body  body      apidto.ScheduleChapterRequest  true  "Scheduled publish time"
// @Success      200   {object}  github_com_dverse_backend_internal_models.Chapter
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      404   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/schedule [post]
func _swaggerScheduleChapter() {}

// PreviewChapter godoc
// @Summary      Preview chapter
// @Description  Get chapter with pages for preview (same as GET detail). Requires `chapter.view`.
// @Tags         Chapters
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Chapter ID"
// @Success      200  {object}  github_com_dverse_backend_internal_models.Chapter
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/preview [get]
func _swaggerPreviewChapter() {}

// ChapterApprovalLogs godoc
// @Summary      Chapter approval logs
// @Description  List approval workflow history (submit, approve, reject, publish, schedule). Requires `chapter.view`.
// @Tags         Chapters
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Chapter ID"
// @Success      200  {array}   github_com_dverse_backend_internal_models.ChapterApprovalLog
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/approval-logs [get]
func _swaggerChapterApprovalLogs() {}

// PutChapterTextContent godoc
// @Summary      Save novel text content
// @Description  Upsert text content for a novel-format chapter. Requires `chapter.edit`.
// @Tags         Chapters
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string                  true  "Chapter ID"
// @Param        body  body      apidto.TextContentRequest  true  "Chapter text"
// @Success      200   {object}  apidto.MessageResponse
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      404   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/text-content [put]
func _swaggerPutChapterTextContent() {}

// GetChapterTextContent godoc
// @Summary      Get novel text content
// @Description  Retrieve text content for a novel-format chapter. Requires `chapter.view`.
// @Tags         Chapters
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "Chapter ID"
// @Success      200  {object}  github_com_dverse_backend_internal_models.ChapterTextContent
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/text-content [get]
func _swaggerGetChapterTextContent() {}

// UploadChapterFile godoc
// @Summary      Upload chapter file
// @Description  Upload a file attachment for a chapter (e.g. PDF). Requires `chapter.upload`.
// @Tags         Chapters
// @Accept       multipart/form-data
// @Produce      json
// @Security     BearerAuth
// @Param        id        path      string  true   "Chapter ID"
// @Param        file      formData  file    true   "File to upload"
// @Param        fileType  formData  string  false  "File type"  default(pdf)  Enums(pdf,epub)
// @Success      201       {object}  github_com_dverse_backend_internal_models.ChapterFile
// @Failure      400       {object}  apidto.ErrorResponse
// @Failure      401       {object}  apidto.ErrorResponse
// @Failure      403       {object}  apidto.ErrorResponse
// @Failure      404       {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/chapters/{id}/files [post]
func _swaggerUploadChapterFile() {}
