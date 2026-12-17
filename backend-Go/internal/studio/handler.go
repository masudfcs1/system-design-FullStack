package studio

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"

	"go-mini-setup/internal/database/db"
	"go-mini-setup/pkg/errors"
	"go-mini-setup/pkg/middleware"
	"go-mini-setup/pkg/response"
)

type Handler struct {
	client *db.PrismaClient
}

func NewHandler(client *db.PrismaClient) *Handler {
	return &Handler{client: client}
}

type SaveArchitectureRequest struct {
	Title        string                   `json:"title"`
	Description  *string                  `json:"description,omitempty"`
	Kind         string                   `json:"kind,omitempty"`
	ProblemID    *string                  `json:"problemId,omitempty"`
	IsPublic     *bool                    `json:"isPublic,omitempty"`
	Nodes        []CanvasNode             `json:"nodes"`
	Edges        []CanvasEdge             `json:"edges"`
	Layers       []map[string]interface{} `json:"layers,omitempty"`
	Metadata     map[string]interface{}   `json:"metadata,omitempty"`
	SaveVersion  bool                     `json:"saveVersion,omitempty"`
	VersionLabel string                   `json:"versionLabel,omitempty"`
}

type ValidateRequest struct {
	Kind  string       `json:"kind"`
	Nodes []CanvasNode `json:"nodes"`
	Edges []CanvasEdge `json:"edges"`
}

func (h *Handler) GetComponents(w http.ResponseWriter, r *http.Request) {
	kind := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("kind")))
	category := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("category")))
	q := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("q")))

	all := GetComponentLibrary()
	out := make([]ComponentDefinition, 0, len(all))
	for _, c := range all {
		if kind != "" && strings.ToUpper(c.Kind) != kind {
			continue
		}
		if category != "" && strings.ToLower(c.Category) != category {
			continue
		}
		if q != "" && !strings.Contains(strings.ToLower(c.Name+" "+c.Description+" "+c.Category), q) {
			continue
		}
		out = append(out, c)
	}
	response.Success(w, http.StatusOK, "Component library loaded", out)
}

func (h *Handler) ValidateDiagram(w http.ResponseWriter, r *http.Request) {
	var req ValidateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid diagram JSON"))
		return
	}
	report := ValidateArchitecture(req.Nodes, req.Edges, req.Kind)
	response.Success(w, http.StatusOK, "Architecture validated", report)
}

func (h *Handler) ListArchitectures(w http.ResponseWriter, r *http.Request) {
	userID, hasUser := middleware.GetUserID(r.Context())
	publicOnly := r.URL.Query().Get("public") == "true"

	var list []db.ArchitectureModel
	var err error

	if publicOnly || !hasUser {
		list, err = h.client.Architecture.FindMany(
			db.Architecture.IsPublic.Equals(true),
		).OrderBy(db.Architecture.UpdatedAt.Order(db.SortOrderDesc)).With(
			db.Architecture.User.Fetch(),
		).Exec(r.Context())
	} else {
		list, err = h.client.Architecture.FindMany(
			db.Architecture.UserID.Equals(userID),
		).OrderBy(db.Architecture.UpdatedAt.Order(db.SortOrderDesc)).Exec(r.Context())
	}
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Architectures loaded", list)
}

func (h *Handler) GetArchitecture(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	userID, _ := middleware.GetUserID(r.Context())

	arch, err := h.client.Architecture.FindUnique(
		db.Architecture.ID.Equals(id),
	).With(
		db.Architecture.Versions.Fetch().OrderBy(db.ArchitectureVersion.VersionNumber.Order(db.SortOrderDesc)),
		db.Architecture.User.Fetch(),
	).Exec(r.Context())
	if err != nil || arch == nil {
		errors.HandleError(w, errors.NewNotFoundError("architecture not found"))
		return
	}
	if !arch.IsPublic && arch.UserID != userID {
		errors.HandleError(w, errors.NewForbiddenError("this architecture is private"))
		return
	}
	response.Success(w, http.StatusOK, "Architecture loaded", arch)
}

func (h *Handler) CreateArchitecture(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok || userID == "" {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}

	var req SaveArchitectureRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid architecture payload"))
		return
	}
	if strings.TrimSpace(req.Title) == "" {
		req.Title = "Untitled System Architecture"
	}
	if req.Kind == "" {
		req.Kind = "HLD"
	}

	report := ValidateArchitecture(req.Nodes, req.Edges, req.Kind)
	nodesJSON, _ := json.Marshal(req.Nodes)
	edgesJSON, _ := json.Marshal(req.Edges)
	layersJSON, _ := json.Marshal(defaultLayers(req.Layers))
	metaJSON, _ := json.Marshal(defaultMeta(req.Metadata))
	reportJSON, _ := json.Marshal(report)

	params := []db.ArchitectureSetParam{
		db.Architecture.Kind.Set(db.ProblemKind(strings.ToUpper(req.Kind))),
		db.Architecture.Nodes.Set(db.JSON(nodesJSON)),
		db.Architecture.Edges.Set(db.JSON(edgesJSON)),
		db.Architecture.Layers.Set(db.JSON(layersJSON)),
		db.Architecture.Metadata.Set(db.JSON(metaJSON)),
		db.Architecture.ValidationReport.Set(db.JSON(reportJSON)),
	}
	if req.Description != nil {
		params = append(params, db.Architecture.Description.Set(*req.Description))
	}
	if req.ProblemID != nil && *req.ProblemID != "" {
		params = append(params, db.Architecture.ProblemID.Set(*req.ProblemID))
	}
	if req.IsPublic != nil {
		params = append(params, db.Architecture.IsPublic.Set(*req.IsPublic))
	}

	arch, err := h.client.Architecture.CreateOne(
		db.Architecture.User.Link(db.User.ID.Equals(userID)),
		db.Architecture.Title.Set(req.Title),
		params...,
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}

	_, _ = h.client.ArchitectureVersion.CreateOne(
		db.ArchitectureVersion.Architecture.Link(db.Architecture.ID.Equals(arch.ID)),
		db.ArchitectureVersion.VersionNumber.Set(1),
		db.ArchitectureVersion.Label.Set("Initial version"),
		db.ArchitectureVersion.Nodes.Set(db.JSON(nodesJSON)),
		db.ArchitectureVersion.Edges.Set(db.JSON(edgesJSON)),
		db.ArchitectureVersion.Layers.Set(db.JSON(layersJSON)),
		db.ArchitectureVersion.ValidationReport.Set(db.JSON(reportJSON)),
	).Exec(r.Context())

	h.syncNormalizedGraph(r.Context(), arch.ID, req.Nodes, req.Edges)
	response.Success(w, http.StatusCreated, "Architecture saved", arch)
}

func (h *Handler) UpdateArchitecture(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok || userID == "" {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	id := chi.URLParam(r, "id")

	existing, err := h.client.Architecture.FindUnique(db.Architecture.ID.Equals(id)).Exec(r.Context())
	if err != nil || existing == nil {
		errors.HandleError(w, errors.NewNotFoundError("architecture not found"))
		return
	}
	if existing.UserID != userID {
		errors.HandleError(w, errors.NewForbiddenError("you do not own this architecture"))
		return
	}

	var req SaveArchitectureRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		errors.HandleError(w, errors.NewBadRequestError("invalid architecture payload"))
		return
	}

	kind := string(existing.Kind)
	if req.Kind != "" {
		kind = strings.ToUpper(req.Kind)
	}
	report := ValidateArchitecture(req.Nodes, req.Edges, kind)
	nodesJSON, _ := json.Marshal(req.Nodes)
	edgesJSON, _ := json.Marshal(req.Edges)
	layersJSON, _ := json.Marshal(defaultLayers(req.Layers))
	metaJSON, _ := json.Marshal(defaultMeta(req.Metadata))
	reportJSON, _ := json.Marshal(report)

	nextVersion := existing.LatestVersion
	if req.SaveVersion {
		nextVersion++
	}

	params := []db.ArchitectureSetParam{
		db.Architecture.Nodes.Set(db.JSON(nodesJSON)),
		db.Architecture.Edges.Set(db.JSON(edgesJSON)),
		db.Architecture.Layers.Set(db.JSON(layersJSON)),
		db.Architecture.Metadata.Set(db.JSON(metaJSON)),
		db.Architecture.ValidationReport.Set(db.JSON(reportJSON)),
		db.Architecture.LatestVersion.Set(nextVersion),
	}
	if strings.TrimSpace(req.Title) != "" {
		params = append(params, db.Architecture.Title.Set(req.Title))
	}
	if req.Description != nil {
		params = append(params, db.Architecture.Description.Set(*req.Description))
	}
	if req.IsPublic != nil {
		params = append(params, db.Architecture.IsPublic.Set(*req.IsPublic))
	}

	updated, err := h.client.Architecture.FindUnique(db.Architecture.ID.Equals(id)).Update(params...).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}

	if req.SaveVersion {
		label := strings.TrimSpace(req.VersionLabel)
		if label == "" {
			label = fmt.Sprintf("Snapshot v%d", nextVersion)
		}
		_, _ = h.client.ArchitectureVersion.CreateOne(
			db.ArchitectureVersion.Architecture.Link(db.Architecture.ID.Equals(id)),
			db.ArchitectureVersion.VersionNumber.Set(nextVersion),
			db.ArchitectureVersion.Label.Set(label),
			db.ArchitectureVersion.Nodes.Set(db.JSON(nodesJSON)),
			db.ArchitectureVersion.Edges.Set(db.JSON(edgesJSON)),
			db.ArchitectureVersion.Layers.Set(db.JSON(layersJSON)),
			db.ArchitectureVersion.ValidationReport.Set(db.JSON(reportJSON)),
		).Exec(r.Context())
	}

	h.syncNormalizedGraph(r.Context(), id, req.Nodes, req.Edges)
	response.Success(w, http.StatusOK, "Architecture updated", updated)
}

func (h *Handler) DeleteArchitecture(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	id := chi.URLParam(r, "id")
	existing, err := h.client.Architecture.FindUnique(db.Architecture.ID.Equals(id)).Exec(r.Context())
	if err != nil || existing == nil {
		errors.HandleError(w, errors.NewNotFoundError("architecture not found"))
		return
	}
	if existing.UserID != userID {
		errors.HandleError(w, errors.NewForbiddenError("cannot delete another user's architecture"))
		return
	}
	if _, err := h.client.Architecture.FindUnique(db.Architecture.ID.Equals(id)).Delete().Exec(r.Context()); err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Architecture deleted", nil)
}

func (h *Handler) RestoreVersion(w http.ResponseWriter, r *http.Request) {
	userID, ok := middleware.GetUserID(r.Context())
	if !ok {
		errors.HandleError(w, errors.NewUnauthorizedError("authentication required"))
		return
	}
	id := chi.URLParam(r, "id")
	verID := chi.URLParam(r, "versionId")

	arch, err := h.client.Architecture.FindUnique(db.Architecture.ID.Equals(id)).Exec(r.Context())
	if err != nil || arch == nil {
		errors.HandleError(w, errors.NewNotFoundError("architecture not found"))
		return
	}
	if arch.UserID != userID {
		errors.HandleError(w, errors.NewForbiddenError("forbidden"))
		return
	}
	ver, err := h.client.ArchitectureVersion.FindUnique(db.ArchitectureVersion.ID.Equals(verID)).Exec(r.Context())
	if err != nil || ver == nil || ver.ArchitectureID != id {
		errors.HandleError(w, errors.NewNotFoundError("version not found"))
		return
	}

	updated, err := h.client.Architecture.FindUnique(db.Architecture.ID.Equals(id)).Update(
		db.Architecture.Nodes.Set(ver.Nodes),
		db.Architecture.Edges.Set(ver.Edges),
		db.Architecture.Layers.Set(ver.Layers),
		db.Architecture.ValidationReport.Set(ver.ValidationReport),
	).Exec(r.Context())
	if err != nil {
		errors.HandleError(w, err)
		return
	}
	response.Success(w, http.StatusOK, "Architecture restored to snapshot", updated)
}

func (h *Handler) syncNormalizedGraph(ctx context.Context, archID string, nodes []CanvasNode, edges []CanvasEdge) {
	_, _ = h.client.ArchitectureNode.FindMany(db.ArchitectureNode.ArchitectureID.Equals(archID)).Delete().Exec(ctx)
	_, _ = h.client.ArchitectureEdge.FindMany(db.ArchitectureEdge.ArchitectureID.Equals(archID)).Delete().Exec(ctx)

	for _, n := range nodes {
		lbl := n.ID
		if n.Data != nil {
			if s, ok := n.Data["label"].(string); ok && s != "" {
				lbl = s
			}
		}
		layerID := "default"
		if n.Data != nil {
			if l, ok := n.Data["layerId"].(string); ok && l != "" {
				layerID = l
			}
		}
		cfgJSON, _ := json.Marshal(n.Data)
		_, _ = h.client.ArchitectureNode.CreateOne(
			db.ArchitectureNode.Architecture.Link(db.Architecture.ID.Equals(archID)),
			db.ArchitectureNode.NodeKey.Set(n.ID),
			db.ArchitectureNode.ComponentType.Set(getNodeComponentType(n)),
			db.ArchitectureNode.Label.Set(lbl),
			db.ArchitectureNode.PosX.Set(n.Position["x"]),
			db.ArchitectureNode.PosY.Set(n.Position["y"]),
			db.ArchitectureNode.LayerID.Set(layerID),
			db.ArchitectureNode.Config.Set(db.JSON(cfgJSON)),
		).Exec(ctx)
	}

	for _, e := range edges {
		var params []db.ArchitectureEdgeSetParam
		if e.Label != "" {
			params = append(params, db.ArchitectureEdge.Label.Set(e.Label))
		}
		if e.Data != nil {
			if p, ok := e.Data["protocol"].(string); ok && p != "" {
				params = append(params, db.ArchitectureEdge.Protocol.Set(p))
			}
		}
		_, _ = h.client.ArchitectureEdge.CreateOne(
			db.ArchitectureEdge.Architecture.Link(db.Architecture.ID.Equals(archID)),
			db.ArchitectureEdge.EdgeKey.Set(e.ID),
			db.ArchitectureEdge.SourceNodeKey.Set(e.Source),
			db.ArchitectureEdge.TargetNodeKey.Set(e.Target),
			params...,
		).Exec(ctx)
	}
}

func defaultLayers(layers []map[string]interface{}) []map[string]interface{} {
	if len(layers) > 0 {
		return layers
	}
	return []map[string]interface{}{
		{"id": "default", "name": "Core Architecture", "visible": true},
	}
}

func defaultMeta(m map[string]interface{}) map[string]interface{} {
	if m != nil {
		return m
	}
	return map[string]interface{}{}
}

func RegisterRoutes(r chi.Router, h *Handler, jwtSecret, jwtIssuer, jwtAudience string) {
	r.Get("/studio/components", h.GetComponents)
	r.Post("/studio/validate", h.ValidateDiagram)

	r.Route("/architectures", func(r chi.Router) {
		r.With(middleware.OptionalAuth(jwtSecret, jwtIssuer, jwtAudience)).Get("/", h.ListArchitectures)
		r.With(middleware.OptionalAuth(jwtSecret, jwtIssuer, jwtAudience)).Get("/{id}", h.GetArchitecture)

		r.Group(func(r chi.Router) {
			r.Use(middleware.RequireAuth(jwtSecret, jwtIssuer, jwtAudience))
			r.Post("/", h.CreateArchitecture)
			r.Patch("/{id}", h.UpdateArchitecture)
			r.Delete("/{id}", h.DeleteArchitecture)
			r.Post("/{id}/restore/{versionId}", h.RestoreVersion)
		})
	})
}
