package plugin

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"
	"unicode"
)

type annotationClient struct {
	baseURL string
	token   string
	client  *http.Client
}

func newAnnotationClient() *annotationClient {
	baseURL := strings.TrimRight(os.Getenv("MAINTENANCE_GRAFANA_URL"), "/")
	if baseURL == "" {
		baseURL = strings.TrimRight(os.Getenv("GF_SERVER_ROOT_URL"), "/")
	}
	if baseURL == "" {
		baseURL = "http://localhost:3000"
	}
	token := os.Getenv("GF_PLUGIN_APP_CLIENT_SECRET")
	if token == "" {
		token = os.Getenv("MAINTENANCE_GRAFANA_TOKEN")
	}
	return &annotationClient{baseURL: baseURL, token: token, client: &http.Client{Timeout: 15 * time.Second}}
}

func (c *annotationClient) list(ctx context.Context, query url.Values) ([]MaintenanceWindow, error) {
	query.Set("tags", "maintenance")
	reqURL := c.baseURL + "/api/annotations?" + query.Encode()
	var raw []GrafanaAnnotation
	if err := c.do(ctx, http.MethodGet, reqURL, nil, &raw); err != nil {
		return nil, err
	}
	items := make([]MaintenanceWindow, 0, len(raw))
	for _, annotation := range raw {
		item, err := decodeMaintenance(annotation)
		if err == nil {
			items = append(items, item)
		}
	}
	return items, nil
}

func (c *annotationClient) create(ctx context.Context, item MaintenanceWindow) (MaintenanceWindow, error) {
	annotation, err := encodeMaintenance(item)
	if err != nil {
		return MaintenanceWindow{}, err
	}
	var response struct{ ID int64 `json:"id"` }
	if err := c.do(ctx, http.MethodPost, c.baseURL+"/api/annotations", annotation, &response); err != nil {
		return MaintenanceWindow{}, err
	}
	item.ID = response.ID
	return item, nil
}

func (c *annotationClient) update(ctx context.Context, item MaintenanceWindow) (MaintenanceWindow, error) {
	if item.ID == 0 {
		return MaintenanceWindow{}, errors.New("annotation id is required")
	}
	annotation, err := encodeMaintenance(item)
	if err != nil {
		return MaintenanceWindow{}, err
	}
	if err := c.do(ctx, http.MethodPut, fmt.Sprintf("%s/api/annotations/%d", c.baseURL, item.ID), annotation, nil); err != nil {
		return MaintenanceWindow{}, err
	}
	return item, nil
}

func (c *annotationClient) delete(ctx context.Context, id int64) error {
	return c.do(ctx, http.MethodDelete, fmt.Sprintf("%s/api/annotations/%d", c.baseURL, id), nil, nil)
}

func (c *annotationClient) get(ctx context.Context, id int64) (MaintenanceWindow, error) {
	items, err := c.list(ctx, url.Values{})
	if err != nil {
		return MaintenanceWindow{}, err
	}
	for _, item := range items {
		if item.ID == id {
			return item, nil
		}
	}
	return MaintenanceWindow{}, errors.New("maintenance annotation not found")
}

func (c *annotationClient) do(ctx context.Context, method string, reqURL string, body any, out any) error {
	var reader io.Reader
	if body != nil {
		payload, err := json.Marshal(body)
		if err != nil {
			return err
		}
		reader = bytes.NewReader(payload)
	}
	req, err := http.NewRequestWithContext(ctx, method, reqURL, reader)
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	if c.token != "" {
		req.Header.Set("Authorization", "Bearer "+c.token)
	}
	resp, err := c.client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	payload, _ := io.ReadAll(resp.Body)
	if resp.StatusCode >= 300 {
		return fmt.Errorf("grafana annotation api returned %d: %s", resp.StatusCode, strings.TrimSpace(string(payload)))
	}
	if out != nil && len(payload) > 0 {
		return json.Unmarshal(payload, out)
	}
	return nil
}

func encodeMaintenance(item MaintenanceWindow) (GrafanaAnnotation, error) {
	start, err := time.Parse(time.RFC3339, item.StartTime)
	if err != nil {
		return GrafanaAnnotation{}, err
	}
	end, err := time.Parse(time.RFC3339, item.EndTime)
	if err != nil {
		return GrafanaAnnotation{}, err
	}
	text, err := json.Marshal(AnnotationText{Schema: metadataVersion, Title: fmt.Sprintf("%s maintenance (%s/%s)", item.ServiceName, item.Environment, item.Location), Description: item.Description, Maintenance: item})
	if err != nil {
		return GrafanaAnnotation{}, err
	}
	return GrafanaAnnotation{ID: item.ID, Time: start.UnixMilli(), TimeEnd: end.UnixMilli(), Tags: buildTags(item), Text: string(text)}, nil
}

func decodeMaintenance(annotation GrafanaAnnotation) (MaintenanceWindow, error) {
	var text AnnotationText
	if err := json.Unmarshal([]byte(annotation.Text), &text); err != nil {
		return MaintenanceWindow{}, err
	}
	if text.Schema != metadataVersion {
		return MaintenanceWindow{}, errors.New("unsupported maintenance metadata schema")
	}
	item := text.Maintenance
	item.ID = annotation.ID
	return item, nil
}

func buildTags(item MaintenanceWindow) []string {
	return []string{"maintenance", "service:" + slugify(item.ServiceName), "env:" + slugify(item.Environment), "location:" + slugify(item.Location), "jira:" + strings.ToUpper(strings.TrimSpace(item.JiraTicket))}
}

func slugify(input string) string {
	var b strings.Builder
	lastDash := false
	for _, r := range strings.ToLower(strings.TrimSpace(input)) {
		if unicode.IsLetter(r) || unicode.IsDigit(r) {
			b.WriteRune(r)
			lastDash = false
			continue
		}
		if !lastDash {
			b.WriteRune('-')
			lastDash = true
		}
	}
	return strings.Trim(b.String(), "-")
}
