package plugin

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"strings"
	"time"
)

func sendNotification(ctx context.Context, item MaintenanceWindow, rule NotificationRule) error {
	payload := map[string]string{"title": fmt.Sprintf("Maintenance %s: %s", rule.Offset, item.ServiceName), "service": item.ServiceName, "environment": item.Environment, "location": item.Location, "jira": item.JiraTicket, "startTime": item.StartTime, "endTime": item.EndTime, "description": item.Description}
	for _, point := range item.ContactPoints {
		switch point.Type {
		case ContactWebhook, ContactSlack, ContactTeams:
			if err := postJSON(ctx, resolveSecretTarget(point), payload); err != nil {
				return err
			}
		case ContactEmail, ContactGrafanaPoint:
			fmt.Printf("maintenance notification for %s to %s (%s)\n", item.JiraTicket, point.Name, point.Type)
		}
	}
	return nil
}

func resolveSecretTarget(point ContactPointRef) string {
	if strings.HasPrefix(point.Target, "env:") {
		return os.Getenv(strings.TrimPrefix(point.Target, "env:"))
	}
	return point.Target
}

func postJSON(ctx context.Context, target string, payload map[string]string) error {
	if target == "" {
		return fmt.Errorf("empty webhook target")
	}
	body, err := json.Marshal(payload)
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, target, bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		return fmt.Errorf("webhook returned %d", resp.StatusCode)
	}
	return nil
}
