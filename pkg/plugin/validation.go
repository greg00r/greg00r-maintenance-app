package plugin

import (
	"errors"
	"net/url"
	"regexp"
	"strings"
	"time"
)

var jiraPattern = regexp.MustCompile(`^[A-Z][A-Z0-9]+-\d+$`)

func validateMaintenance(item MaintenanceWindow) error {
	if strings.TrimSpace(item.ServiceName) == "" {
		return errors.New("serviceName is required")
	}
	if strings.TrimSpace(item.Environment) == "" {
		return errors.New("environment is required")
	}
	if strings.TrimSpace(item.Location) == "" {
		return errors.New("location is required")
	}
	if !jiraPattern.MatchString(strings.ToUpper(strings.TrimSpace(item.JiraTicket))) {
		return errors.New("jiraTicket must use PROJ-123 format")
	}
	start, err := time.Parse(time.RFC3339, item.StartTime)
	if err != nil {
		return errors.New("startTime must be RFC3339")
	}
	end, err := time.Parse(time.RFC3339, item.EndTime)
	if err != nil {
		return errors.New("endTime must be RFC3339")
	}
	if !end.After(start) {
		return errors.New("endTime must be after startTime")
	}
	if len(item.ContactPoints) == 0 {
		return errors.New("at least one contactPoint is required")
	}
	for _, point := range item.ContactPoints {
		if err := validateContactPoint(point); err != nil {
			return err
		}
	}
	for _, rule := range item.NotificationRules {
		if rule.Enabled {
			return nil
		}
	}
	return errors.New("at least one notification rule must be enabled")
}

func validateContactPoint(point ContactPointRef) error {
	if strings.TrimSpace(point.Name) == "" {
		return errors.New("contact point name is required")
	}
	if point.Type == "" {
		return errors.New("contact point type is required")
	}
	if point.Target == "" {
		return nil
	}
	if point.Type == ContactEmail {
		if !strings.Contains(point.Target, "@") {
			return errors.New("email contact point target must be a valid email")
		}
		return nil
	}
	if point.Type == ContactWebhook || point.Type == ContactSlack || point.Type == ContactTeams {
		parsed, err := url.Parse(point.Target)
		if err != nil || parsed.Scheme != "https" || parsed.Host == "" {
			return errors.New("webhook contact point target must be a valid https URL")
		}
	}
	return nil
}
