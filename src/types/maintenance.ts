export type MaintenanceStatus = 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'completed';
export type NotificationOffset = 'P1D' | 'PT1H' | 'PT10M' | 'END';
export type ContactPointType = 'email' | 'webhook' | 'slack' | 'teams' | 'grafana_contact_point';

export interface ContactPointRef {
  id: string;
  name: string;
  type: ContactPointType;
  target?: string;
}

export interface NotificationRule {
  offset: NotificationOffset;
  enabled: boolean;
  sentAt?: string;
}

export interface AuditEvent {
  action: 'created' | 'updated' | 'submitted' | 'approved' | 'rejected' | 'deleted' | 'completed' | 'notification_sent';
  at: string;
  by: string;
  note?: string;
}

export interface MaintenanceWindow {
  id?: number;
  serviceName: string;
  environment: string;
  location: string;
  jiraTicket: string;
  startTime: string;
  endTime: string;
  description?: string;
  status: MaintenanceStatus;
  contactPoints: ContactPointRef[];
  notificationMethod: ContactPointType;
  notificationRules: NotificationRule[];
  createdBy?: string;
  createdAt?: string;
  updatedBy?: string;
  updatedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  audit: AuditEvent[];
}

export interface MaintenanceFilters {
  query: string;
  serviceName: string;
  environment: string;
  location: string;
  jiraTicket: string;
  status: MaintenanceStatus | 'all';
  from: string;
  to: string;
}

export interface ValidationErrors {
  [field: string]: string | undefined;
}
