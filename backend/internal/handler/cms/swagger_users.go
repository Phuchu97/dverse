package cms

// ListAppUsers godoc
// @Summary      List app users (paginated)
// @Description  Search and filter end-user accounts. Requires `user.view`.
// @Tags         App Users
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        body  body      apidto.AppUserListRequest  false  "Filter and pagination"
// @Success      200   {object}  apidto.AppUserListResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      500   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/app-users/list [post]
func _swaggerListAppUsers() {}

// GetAppUser godoc
// @Summary      Get app user
// @Description  Get end-user profile by ID. Requires `user.view`.
// @Tags         App Users
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "App User ID"
// @Success      200  {object}  github_com_dverse_backend_internal_models.AppUser
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/app-users/{id} [get]
func _swaggerGetAppUser() {}

// UpdateAppUserStatus godoc
// @Summary      Update app user status
// @Description  Change end-user account status. Requires `user.ban`.
// @Tags         App Users
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string              true  "App User ID"
// @Param        body  body      apidto.StatusRequest  true  "New status"
// @Success      200   {object}  apidto.MessageResponse
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/app-users/{id}/status [patch]
func _swaggerUpdateAppUserStatus() {}

// BanAppUser godoc
// @Summary      Ban app user
// @Description  Create a ban record and set user status to banned. Requires `user.ban`.
// @Tags         App Users
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string               true  "App User ID"
// @Param        body  body      apidto.BanUserRequest  true  "Ban details"
// @Success      201   {object}  github_com_dverse_backend_internal_models.UserBan
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/app-users/{id}/ban [post]
func _swaggerBanAppUser() {}

// ListCmsUsers godoc
// @Summary      List CMS users
// @Description  List all CMS admin accounts. Requires `cms_user.view`.
// @Tags         CMS Users
// @Produce      json
// @Security     BearerAuth
// @Success      200  {array}   github_com_dverse_backend_internal_models.CmsUser
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/users [get]
func _swaggerListCmsUsers() {}

// CreateCmsUser godoc
// @Summary      Create CMS user
// @Description  Create a new CMS admin account with role assignment. Requires `cms_user.create`.
// @Tags         CMS Users
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        body  body      apidto.CmsUserRequest  true  "User data (password required)"
// @Success      201   {object}  github_com_dverse_backend_internal_models.CmsUser
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/users [post]
func _swaggerCreateCmsUser() {}

// UpdateCmsUser godoc
// @Summary      Update CMS user
// @Description  Update CMS user name, email, role, or status. Requires `cms_user.edit`.
// @Tags         CMS Users
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string               true  "CMS User ID"
// @Param        body  body      apidto.CmsUserRequest  true  "User data"
// @Success      200   {object}  github_com_dverse_backend_internal_models.CmsUser
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      404   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/users/{id} [put]
func _swaggerUpdateCmsUser() {}

// PatchCmsUserStatus godoc
// @Summary      Update CMS user status
// @Description  Activate or deactivate a CMS user account. Requires `cms_user.edit`.
// @Tags         CMS Users
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string              true  "CMS User ID"
// @Param        body  body      apidto.StatusRequest  true  "New status"
// @Success      200   {object}  apidto.MessageResponse
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/users/{id}/status [patch]
func _swaggerPatchCmsUserStatus() {}

// ResetCmsUserPassword godoc
// @Summary      Reset CMS user password
// @Description  Set a new password for a CMS user. Requires `cms_user.edit`.
// @Tags         CMS Users
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string                      true  "CMS User ID"
// @Param        body  body      apidto.ResetPasswordRequest  true  "New password"
// @Success      200   {object}  apidto.MessageResponse
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/users/{id}/reset-password [post]
func _swaggerResetCmsUserPassword() {}

// GetCmsUserCPAssignments godoc
// @Summary      Get CMS user CP assignments
// @Description  List Content Provider IDs assigned to a CMS user. Requires `cms_user.view`.
// @Tags         CMS Users
// @Produce      json
// @Security     BearerAuth
// @Param        id   path      string  true  "CMS User ID"
// @Success      200  {object}  apidto.CPAssignmentsResponse
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/users/{id}/cp-assignments [get]
func _swaggerGetCmsUserCPAssignments() {}

// SetCmsUserCPAssignments godoc
// @Summary      Set CMS user CP assignments
// @Description  Replace Content Provider assignments for a CMS user (CP Editor/Manager scope). Requires `cms_user.edit`.
// @Tags         CMS Users
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string                 true  "CMS User ID"
// @Param        body  body      apidto.CPAssignRequest  true  "Content Provider IDs"
// @Success      200   {object}  apidto.MessageResponse
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/users/{id}/cp-assignments [put]
func _swaggerSetCmsUserCPAssignments() {}
