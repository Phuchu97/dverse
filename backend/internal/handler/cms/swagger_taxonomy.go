package cms

// ListGenres godoc
// @Summary      List genres
// @Description  List all genre taxonomy entries.
// @Tags         Taxonomy
// @Produce      json
// @Security     BearerAuth
// @Success      200  {array}   github_com_dverse_backend_internal_models.Genre
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/genres [get]
func _swaggerListGenres() {}

// CreateGenre godoc
// @Summary      Create genre
// @Description  Add a new genre to the taxonomy.
// @Tags         Taxonomy
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        body  body      apidto.NameRequest  true  "Genre name"
// @Success      201   {object}  github_com_dverse_backend_internal_models.Genre
// @Failure      400   {object}  apidto.ErrorResponse
// @Failure      401   {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/genres [post]
func _swaggerCreateGenre() {}

// ListTropes godoc
// @Summary      List tropes
// @Description  List all trope taxonomy entries.
// @Tags         Taxonomy
// @Produce      json
// @Security     BearerAuth
// @Success      200  {array}   github_com_dverse_backend_internal_models.Trope
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/tropes [get]
func _swaggerListTropes() {}

// ListMoods godoc
// @Summary      List moods
// @Description  List all mood taxonomy entries.
// @Tags         Taxonomy
// @Produce      json
// @Security     BearerAuth
// @Success      200  {array}   github_com_dverse_backend_internal_models.Mood
// @Failure      401  {object}  apidto.ErrorResponse
// @Failure      500  {object}  apidto.ErrorResponse
// @Router       /api/v1/cms/moods [get]
func _swaggerListMoods() {}
