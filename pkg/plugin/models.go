package plugin

import "time"

const metadataVersion = "maintenance.greg00r/v1"

type MaintenanceStatus string

const (
	StatusDraft           MaintenanceStatus = "draft"
	StatusPendingApproval MaintenanceStatus = "pending_approval"
	StatusApproved        MaintenanceStatus = "approved"
	StatusRejected        MaintenanceStatus = "rejected"
	StatusCompleted       MaintenanceStatus = "completed"
)

type ContactPointType string

const (
	ContactEmail        ContactPointType = "email"
	ContactWebhook      ContactPointType = "webhook"
	ContactSlack        ContactPointType = "slack"
	ContactTeams        ContactPointType = "teams"
	ContactGrafanaPoint ContactPointType = "grafana_contact_point"
)

type NotificationOffset string

const (
	NotifyOneDay    NotificationOffset = "P1D"
	NotifyOneHour   NotificationOffset = "PT1H"
	NotifyTenMinute NotificationOffset = "PT10M"
	NotifyEnd       NotificationOffset = "END"
)

type ContactPointRef struct {
	ID     string           `json:"id"`
	Name   string           `json:"name"`
	Type   ContactPointType `json:"type"`
	Target string           `json:"target,omitempty"`
}

type NotificationRule struct {
	Offset  NotificationOffset `json:"offset"`
	Enabled bool               `json:"enabled"`
	SentAt  *time.Time         `json:"sentAt,omitempty"`
}

type AuditEvent struct {
	Action string `json:"action"`
	At     string `json:"at"`
	By     string `json:"by"`
	Note   string `json:"note,omitempty"`
}

type MaintenanceWindow struct {
	ID                 int64              `json:"id,omitempty"`
	ServiceName        string             `json:"serviceName"`
	Environment        string             `json:"environment"`
	Location           string             `json:"location"`
	JiraTicket         string             `json:"jiraTicket"`
	StartTime          string             `json:"startTime"`
	EndTime            string             `json:"endTime"`
	Description        string             `json:"description,omitempty"`
	Status             MaintenanceStatus  `json:"status"`
	ContactPoints      []ContactPointRef  `json:"contactPoints"`
	NotificationMethod ContactPointType   `json:"notificationMethod"`
	NotificationRules  []NotificationRule `json:"notificationRules"`
	CreatedBy          string             `json:"createdBy,omitempty"`
	CreatedAt          string             `json:"createdAt,omitempty"`
	UpdatedBy          string             `json:"updatedBy,omitempty"`
	UpdatedAt          string             `json:"updatedAt,omitempty"`
	ApprovedBy         string             `json:"approvedBy,omitempty"`
	ApprovedAt         string             `json:"approvedAt,omitempty"`
	RejectionReason    string             `json:"rejectionReason,omitempty"`
	Audit              []AuditEvent       `json:"audit"`
}

type AnnotationText struct {
	Schema      string            `json:"schema"`
	Title       string            `json:"title"`
	Description string            `json:"description,omitempty"`
	Maintenance MaintenanceWindow `json:"maintenance"`
}

type GrafanaAnnotation struct {
	ID      int64    `json:"id,omitempty"`
	Time    int64    `json:"time"`
	TimeEnd int64    `json:"timeEnd"`
	Tags    []string `json:"tags"`
	Text    string   `json:"text"`
}
