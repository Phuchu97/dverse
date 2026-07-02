package cms

// Swagger annotations for AuthHandler (see auth.go for implementations).

// Login godoc
// @Summary      CMS login
// @Description  Authenticate a CMS user with email and password. Returns JWT access token with embedded permissions and CP scope. Account is locked for 15 minutes after 5 failed attempts.
// @Tags         Auth
// @Accept       json
// @Produce      json
// @Param        body  body      apidto.LoginRequest  true  "Login credentials"
// @Success      200   {object}  apidto.LoginResponse
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Failure      429   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/auth/login [post]
func _swaggerLogin() {}

// Logout godoc
// @Summary      CMS logout
// @Description  Revoke the current session (invalidates the JWT token ID in Redis).
// @Tags         Auth
// @Produce      json
// @Security     BearerAuth
// @Success      200  {object}  apidto.MessageResponse
// @Failure      401  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/auth/logout [post]
func _swaggerLogout() {}

// LogoutAll godoc
// @Summary      Revoke all sessions
// @Description  Invalidate all active sessions for the current CMS user across all devices.
// @Tags         Auth
// @Produce      json
// @Security     BearerAuth
// @Success      200  {object}  apidto.MessageResponse
// @Failure      401  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/auth/logout-all [post]
func _swaggerLogoutAll() {}

// Me godoc
// @Summary      Current user profile
// @Description  Returns the authenticated CMS user's profile, role, permissions, and assigned Content Provider IDs.
// @Tags         Auth
// @Produce      json
// @Security     BearerAuth
// @Success      200  {object}  apidto.MeResponse
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      404  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/auth/me [get]
func _swaggerMe() {}
