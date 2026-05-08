import { ContactPointRef, MaintenanceWindow, ValidationErrors } from '../types/maintenance';

const jiraPattern = /^[A-Z][A-Z0-9]+-\d+$/;

export function slugify(input: string): string {
  return input.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function buildTags(item: Pick<MaintenanceWindow, 'serviceName' | 'environment' | 'location' | 'jiraTicket'>): string[] {
  return ['maintenance', `service:${slugify(item.serviceName)}`, `env:${slugify(item.environment)}`, `location:${slugify(item.location)}`, `jira:${item.jiraTicket.trim().toUpperCase()}`];
}

export function validateContactPoint(point: ContactPointRef): string | undefined {
  if (!point.name.trim()) {
    return 'Nazwa contact pointu jest wymagana.';
  }
  if (!point.type) {
    return 'Typ contact pointu jest wymagany.';
  }
  if (point.type === 'email' && point.target && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(point.target)) {
    return 'Adres email ma niepoprawny format.';
  }
  if ((point.type === 'webhook' || point.type === 'slack' || point.type === 'teams') && point.target) {
    try {
      const url = new URL(point.target);
      if (url.protocol !== 'https:') {
        return 'Webhook powinien używać HTTPS.';
      }
    } catch {
      return 'Webhook URL ma niepoprawny format.';
    }
  }
  return undefined;
}

export function validateMaintenance(item: MaintenanceWindow): ValidationErrors {
  const errors: ValidationErrors = {};
  const start = Date.parse(item.startTime);
  const end = Date.parse(item.endTime);
  if (!item.serviceName.trim()) {
    errors.serviceName = 'Nazwa serwisu jest wymagana.';
  }
  if (!item.environment.trim()) {
    errors.environment = 'Środowisko jest wymagane.';
  }
  if (!item.location.trim()) {
    errors.location = 'Lokalizacja jest wymagana.';
  }
  if (!jiraPattern.test(item.jiraTicket.trim().toUpperCase())) {
    errors.jiraTicket = 'Jira ticket musi mieć format PROJ-123.';
  }
  if (!Number.isFinite(start)) {
    errors.startTime = 'Podaj poprawną datę rozpoczęcia.';
  }
  if (!Number.isFinite(end)) {
    errors.endTime = 'Podaj poprawną datę zakończenia.';
  }
  if (Number.isFinite(start) && Number.isFinite(end) && end <= start) {
    errors.endTime = 'Zakończenie musi być późniejsze niż rozpoczęcie.';
  }
  if (item.contactPoints.length === 0) {
    errors.contactPoints = 'Dodaj co najmniej jeden contact point.';
  }
  const contactPointError = item.contactPoints.map(validateContactPoint).find(Boolean);
  if (contactPointError) {
    errors.contactPoints = contactPointError;
  }
  if (!item.notificationRules.some((rule) => rule.enabled)) {
    errors.notificationRules = 'Włącz co najmniej jedno powiadomienie.';
  }
  return errors;
}

export function hasValidationErrors(errors: ValidationErrors): boolean {
  return Object.values(errors).some(Boolean);
}

export function toDatetimeLocal(value: string): string {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function fromDatetimeLocal(value: string): string {
  return value ? new Date(value).toISOString() : '';
}
