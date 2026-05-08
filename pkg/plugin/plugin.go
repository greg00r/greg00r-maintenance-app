package plugin

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/grafana/grafana-plugin-sdk-go/backend"
	"github.com/grafana/grafana-plugin-sdk-go/backend/log"
	"github.com/grafana/grafana-plugin-sdk-go/backend/resource/httpadapter"
)

type App struct {
	client          *annotationClient
	resourceHandler backend.CallResourceHandler
	stopScheduler   chan struct{}
	schedulerOnce   sync.Once
}

func New() (*App, error) {
	app := &App{client: newAnnotationClient(), stopScheduler: make(chan struct{})}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /maintenance", app.handleListMaintenance)
	mux.HandleFunc("POST /maintenance", app.handleCreateMaintenance)
	mux.HandleFunc("PUT /maintenance/{id}", app.handleUpdateMaintenance)
	mux.HandleFunc("DELETE /maintenance/{id}", app.handleDeleteMaintenance)
	mux.HandleFunc("POST /maintenance/{id}/approve", app.handleApproveMaintenance)
	mux.HandleFunc("POST /maintenance/{id}/reject", app.handleRejectMaintenance)
	mux.HandleFunc("GET /contact-points", app.handleContactPoints)
	mux.HandleFunc("GET /health", app.handleHealth)
	app.resourceHandler = httpadapter.New(mux)
	go app.runScheduler()
	return app, nil
}

func (a *App) Dispose() {
	a.schedulerOnce.Do(func() { close(a.stopScheduler) })
}

func (a *App) CallResource(ctx context.Context, req *backend.CallResourceRequest, sender backend.CallResourceResponseSender) error {
	return a.resourceHandler.CallResource(ctx, req, sender)
}

func (a *App) CheckHealth(_ context.Context, _ *backend.CheckHealthRequest) (*backend.CheckHealthResult, error) {
	return &backend.CheckHealthResult{Status: backend.HealthStatusOk, Message: "maintenance backend is healthy"}, nil
}

func (a *App) handleHealth(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (a *App) handleListMaintenance(w http.ResponseWriter, r *http.Request) {
	query := url.Values{}
	if from := r.URL.Query().Get("from"); from != "" {
		if parsed, err := time.Parse("2006-01-02", from); err == nil {
			query.Set("from", strconv.FormatInt(parsed.UnixMilli(), 10))
		}
	}
	if to := r.URL.Query().Get("to"); to != "" {
		if parsed, err := time.Parse("2006-01-02", to); err == nil {
			query.Set("to", strconv.FormatInt(parsed.Add(24*time.Hour).UnixMilli(), 10))
		}
	}
	items, err := a.client.list(r.Context(), query)
	if err != nil {
		writeError(w, http.StatusBadGateway, err)
		return
	}
	writeJSON(w, http.StatusOK, filterMaintenance(items, r.URL.Query()))
}

func (a *App) handleCreateMaintenance(w http.ResponseWriter, r *http.Request) {
	var item MaintenanceWindow
	if err := json.NewDecoder(r.Body).Decode(&item); err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	now := time.Now().UTC().Format(time.RFC3339)
	user := requestUser(r)
	item.ID = 0
	item.JiraTicket = strings.ToUpper(strings.TrimSpace(item.JiraTicket))
	if item.Status == "" || item.Status == StatusDraft {
		item.Status = StatusPendingApproval
	}
	item.CreatedBy, item.CreatedAt, item.UpdatedBy, item.UpdatedAt = user, now, user, now
	item.Audit = append(item.Audit, AuditEvent{Action: "created", At: now, By: user}, AuditEvent{Action: "submitted", At: now, By: user})
	if err := validateMaintenance(item); err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	created, err := a.client.create(r.Context(), item)
	if err != nil {
		writeError(w, http.StatusBadGateway, err)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (a *App) handleUpdateMaintenance(w http.ResponseWriter, r *http.Request) {
	id, err := pathID(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	var item MaintenanceWindow
	if err := json.NewDecoder(r.Body).Decode(&item); err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	now := time.Now().UTC().Format(time.RFC3339)
	user := requestUser(r)
	item.ID, item.UpdatedBy, item.UpdatedAt = id, user, now
	item.JiraTicket = strings.ToUpper(strings.TrimSpace(item.JiraTicket))
	item.Audit = append(item.Audit, AuditEvent{Action: "updated", At: now, By: user})
	if err := validateMaintenance(item); err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	updated, err := a.client.update(r.Context(), item)
	if err != nil {
		writeError(w, http.StatusBadGateway, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (a *App) handleApproveMaintenance(w http.ResponseWriter, r *http.Request) {
	a.transition(w, r, StatusApproved, "approved", "")
}

func (a *App) handleRejectMaintenance(w http.ResponseWriter, r *http.Request) {
	var body struct{ Reason string `json:"reason"` }
	_ = json.NewDecoder(r.Body).Decode(&body)
	a.transition(w, r, StatusRejected, "rejected", body.Reason)
}

func (a *App) handleDeleteMaintenance(w http.ResponseWriter, r *http.Request) {
	id, err := pathID(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	if err := a.client.delete(r.Context(), id); err != nil {
		writeError(w, http.StatusBadGateway, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *App) transition(w http.ResponseWriter, r *http.Request, status MaintenanceStatus, action string, note string) {
	id, err := pathID(r)
	if err != nil {
		writeError(w, http.StatusBadRequest, err)
		return
	}
	item, err := a.client.get(r.Context(), id)
	if err != nil {
		writeError(w, http.StatusNotFound, err)
		return
	}
	now := time.Now().UTC().Format(time.RFC3339)
	user := requestUser(r)
	item.Status, item.UpdatedBy, item.UpdatedAt = status, user, now
	if status == StatusApproved {
		item.ApprovedBy, item.ApprovedAt = user, now
	}
	if status == StatusRejected {
		item.RejectionReason = note
	}
	item.Audit = append(item.Audit, AuditEvent{Action: action, At: now, By: user, Note: note})
	updated, err := a.client.update(r.Context(), item)
	if err != nil {
		writeError(w, http.StatusBadGateway, err)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (a *App) handleContactPoints(w http.ResponseWriter, _ *http.Request) {
	points := []ContactPointRef{}
	raw := strings.TrimSpace(getenv("MAINTENANCE_CONTACT_POINTS_JSON", "[]"))
	if err := json.Unmarshal([]byte(raw), &points); err != nil {
		writeError(w, http.StatusInternalServerError, errors.New("MAINTENANCE_CONTACT_POINTS_JSON is invalid"))
		return
	}
	writeJSON(w, http.StatusOK, points)
}

func filterMaintenance(items []MaintenanceWindow, query url.Values) []MaintenanceWindow {
	out := make([]MaintenanceWindow, 0, len(items))
	for _, item := range items {
		if status := query.Get("status"); status != "" && status != "all" && string(item.Status) != status {
			continue
		}
		if !containsFold(item.ServiceName, query.Get("serviceName")) || !containsFold(item.Environment, query.Get("environment")) || !containsFold(item.Location, query.Get("location")) || !containsFold(item.JiraTicket, query.Get("jiraTicket")) {
			continue
		}
		if q := query.Get("query"); q != "" && !containsFold(item.ServiceName+" "+item.Description+" "+item.JiraTicket, q) {
			continue
		}
		out = append(out, item)
	}
	return out
}

func (a *App) runScheduler() {
	ticker := time.NewTicker(time.Minute)
	defer ticker.Stop()
	for {
		select {
		case <-ticker.C:
			if err := a.processNotifications(context.Background()); err != nil {
				log.DefaultLogger.Warn("maintenance notification scheduler failed", "error", err)
			}
		case <-a.stopScheduler:
			return
		}
	}
}

func (a *App) processNotifications(ctx context.Context) error {
	query := url.Values{"from": {strconv.FormatInt(time.Now().Add(-24 * time.Hour).UnixMilli(), 10)}, "to": {strconv.FormatInt(time.Now().Add(48 * time.Hour).UnixMilli(), 10)}}
	items, err := a.client.list(ctx, query)
	if err != nil {
		return err
	}
	now := time.Now().UTC()
	for _, item := range items {
		if item.Status != StatusApproved {
			continue
		}
		changed := false
		for index, rule := range item.NotificationRules {
			if rule.Enabled && rule.SentAt == nil && due(item, rule, now) {
				if err := sendNotification(ctx, item, rule); err != nil {
					log.DefaultLogger.Warn("maintenance notification send failed", "id", item.ID, "offset", rule.Offset, "error", err)
					continue
				}
				item.NotificationRules[index].SentAt = &now
				item.Audit = append(item.Audit, AuditEvent{Action: "notification_sent", At: now.Format(time.RFC3339), By: "backend-scheduler", Note: string(rule.Offset)})
				changed = true
			}
		}
		if changed {
			_, _ = a.client.update(ctx, item)
		}
	}
	return nil
}

func due(item MaintenanceWindow, rule NotificationRule, now time.Time) bool {
	start, err := time.Parse(time.RFC3339, item.StartTime)
	if err != nil {
		return false
	}
	end, err := time.Parse(time.RFC3339, item.EndTime)
	if err != nil {
		return false
	}
	target := start
	switch rule.Offset {
	case NotifyOneDay:
		target = start.Add(-24 * time.Hour)
	case NotifyOneHour:
		target = start.Add(-time.Hour)
	case NotifyTenMinute:
		target = start.Add(-10 * time.Minute)
	case NotifyEnd:
		target = end
	default:
		return false
	}
	return !now.Before(target) && now.Sub(target) < 2*time.Minute
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}

func writeError(w http.ResponseWriter, status int, err error) {
	writeJSON(w, status, map[string]string{"message": err.Error()})
}

func pathID(r *http.Request) (int64, error) {
	return strconv.ParseInt(r.PathValue("id"), 10, 64)
}

func requestUser(r *http.Request) string {
	cfg := backend.PluginConfigFromContext(r.Context())
	if cfg.User != nil && cfg.User.Login != "" {
		return cfg.User.Login
	}
	return "unknown"
}

func containsFold(value string, needle string) bool {
	return needle == "" || strings.Contains(strings.ToLower(value), strings.ToLower(needle))
}

func getenv(key string, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
