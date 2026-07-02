package cms

// ListRoles godoc
// @Summary      List roles
// @Description  List all CMS roles (system and custom). Requires `cms_user.view`.
// @Tags         Roles
// @Produce      json
// @Security     BearerAuth
// @Success      200  {array}   github_com_dverse_backend_internal_models.Role
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/roles [get]
func _swaggerListRoles() {}

// CreateRole godoc
// @Summary      Create custom role
// @Description  Create a new custom role. Super Admin only.
// @Tags         Roles
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        body  body      apidto.RoleRequest  true  "Role name"
// @Success      201   {object}  github_com_dverse_backend_internal_models.Role
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/roles [post]
func _swaggerCreateRole() {}

// UpdateRole godoc
// @Summary      Update role
// @Description  Rename a custom role. Super Admin only. System roles cannot be renamed via this endpoint.
// @Tags         Roles
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string              true  "Role ID"
// @Param        body  body      apidto.RoleRequest  true  "New role name"
// @Success      200   {object}  github_com_dverse_backend_internal_models.Role
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Failure      404   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/roles/{id} [put]
func _swaggerUpdateRole() {}

// DeleteRole godoc
// @Summary      Delete custom role
// @Description  Delete a custom role. Super Admin only. System roles cannot be deleted.
// @Tags         Roles
// @Security     BearerAuth
// @Param        id   path  string  true  "Role ID"
// @Success      204  "No Content"
// @Failure      400  {object}  apidto.ErrorResponse
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/roles/{id} [delete]
func _swaggerDeleteRole() {}

// ListPermissions godoc
// @Summary      List permissions
// @Description  List all available RBAC permission codes grouped by module. Requires `cms_user.view`.
// @Tags         Roles
// @Produce      json
// @Security     BearerAuth
// @Success      200  {array}   github_com_dverse_backend_internal_models.Permission
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/permissions [get]
func _swaggerListPermissions() {}

// PermissionsMatrix godoc
// @Summary      Role permissions matrix
// @Description  Returns a map of role ID to permission codes for the full RBAC matrix. Requires `cms_user.view`.
// @Tags         Roles
// @Produce      json
// @Security     BearerAuth
// @Success      200  {object}  map[string][]string
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      403  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/roles/permissions-matrix [get]
func _swaggerPermissionsMatrix() {}

// SetRolePermissions godoc
// @Summary      Set role permissions
// @Description  Replace all permissions assigned to a role. Requires `cms_user.edit`.
// @Tags         Roles
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id    path      string                   true  "Role ID"
// @Param        body  body      apidto.RolePermsRequest  true  "Permission IDs"
// @Success      200   {object}  apidto.MessageResponse
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      403   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/roles/{id}/permissions [put]
func _swaggerSetRolePermissions() {}

// UploadFile godoc
// @Summary      Upload generic file
// @Description  Upload an image or document to MinIO (covers, banners, contracts). Returns public URL path.
// @Tags         Uploads
// @Accept       multipart/form-data
// @Produce      json
// @Security     BearerAuth
// @Param        file  formData  file  true  "File to upload"
// @Success      201   {object}  apidto.UploadResponse
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      500   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/uploads [post]
func _swaggerUploadFile() {}

// DownloadFile godoc
// @Summary      Download file from storage
// @Description  Stream a file from MinIO by object path. No authentication required (public file access).
// @Tags         Uploads
// @Produce      octet-stream
// @Param        objectName  path  string  true  "Object path (e.g. uploads/uuid_file.jpg)"
// @Success      200         {file}  file
// @Failure      404         {object}  apidto.ErrorResponse
// @Router       /api/v1/files/{objectName} [get]
func _swaggerDownloadFile() {}
