import React, { useMemo, useState } from 'react';
import { Alert, Button, Checkbox, Field, HorizontalGroup, Input, Select, TextArea, useStyles2 } from '@grafana/ui';
import { css } from '@emotion/css';
import { ContactPointRef, ContactPointType, MaintenanceWindow, NotificationOffset } from '../types/maintenance';
import { fromDatetimeLocal, hasValidationErrors, toDatetimeLocal, validateMaintenance } from '../utils/maintenance';

interface Props {
  item?: MaintenanceWindow;
  onCancel: () => void;
  onSave: (item: MaintenanceWindow) => Promise<void>;
}

const notificationLabels: Record<NotificationOffset, string> = { P1D: '1 dzień przed', PT1H: '1 godzinę przed', PT10M: '10 minut przed', END: 'Po zakończeniu' };
const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

const defaultItem: MaintenanceWindow = {
  serviceName: '',
  environment: '',
  location: '',
  jiraTicket: '',
  startTime: '',
  endTime: '',
  description: '',
  status: 'pending_approval',
  contactPoints: [{ id: newId(), name: '', type: 'email', target: '' }],
  notificationMethod: 'email',
  notificationRules: [{ offset: 'P1D', enabled: true }, { offset: 'PT1H', enabled: true }, { offset: 'PT10M', enabled: true }, { offset: 'END', enabled: true }],
  audit: [],
};

export function MaintenanceForm({ item, onCancel, onSave }: Props) {
  const styles = useStyles2(getStyles);
  const [draft, setDraft] = useState<MaintenanceWindow>(() => item ?? defaultItem);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | undefined>();
  const errors = useMemo(() => validateMaintenance(draft), [draft]);
  const notificationMethodOptions = [
    { label: 'Email', value: 'email' },
    { label: 'Webhook', value: 'webhook' },
    { label: 'Slack', value: 'slack' },
    { label: 'Microsoft Teams', value: 'teams' },
    { label: 'Grafana Contact Point', value: 'grafana_contact_point' },
  ];
  const updateContactPoint = (id: string, patch: Partial<ContactPointRef>) => setDraft({ ...draft, contactPoints: draft.contactPoints.map((point) => point.id === id ? { ...point, ...patch } : point) });
  const submit = async () => {
    if (hasValidationErrors(errors)) {
      setSubmitError('Popraw błędy formularza przed zapisem.');
      return;
    }
    setSaving(true);
    setSubmitError(undefined);
    try {
      await onSave({ ...draft, jiraTicket: draft.jiraTicket.trim().toUpperCase() });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Nie udało się zapisać maintenance.');
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className={styles.container}>
      <h3>{item?.id ? 'Edycja maintenance' : 'Nowy maintenance'}</h3>
      {submitError && <Alert title="Błąd walidacji" severity="error">{submitError}</Alert>}
      <div className={styles.grid}>
        <Field label="Nazwa serwisu" invalid={!!errors.serviceName} error={errors.serviceName}><Input value={draft.serviceName} onChange={(e) => setDraft({ ...draft, serviceName: e.currentTarget.value })} /></Field>
        <Field label="Środowisko" invalid={!!errors.environment} error={errors.environment}><Input value={draft.environment} onChange={(e) => setDraft({ ...draft, environment: e.currentTarget.value })} placeholder="prod, stage, dev" /></Field>
        <Field label="Lokalizacja" invalid={!!errors.location} error={errors.location}><Input value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.currentTarget.value })} placeholder="dc1, eu-west, on-prem" /></Field>
        <Field label="Jira ticket" invalid={!!errors.jiraTicket} error={errors.jiraTicket}><Input value={draft.jiraTicket} onChange={(e) => setDraft({ ...draft, jiraTicket: e.currentTarget.value.toUpperCase() })} placeholder="PROJ-123" /></Field>
        <Field label="Start" invalid={!!errors.startTime} error={errors.startTime}><Input type="datetime-local" value={toDatetimeLocal(draft.startTime)} onChange={(e) => setDraft({ ...draft, startTime: fromDatetimeLocal(e.currentTarget.value) })} /></Field>
        <Field label="Koniec" invalid={!!errors.endTime} error={errors.endTime}><Input type="datetime-local" value={toDatetimeLocal(draft.endTime)} onChange={(e) => setDraft({ ...draft, endTime: fromDatetimeLocal(e.currentTarget.value) })} /></Field>
      </div>
      <Field label="Opis opcjonalny"><TextArea rows={4} value={draft.description ?? ''} onChange={(e) => setDraft({ ...draft, description: e.currentTarget.value })} /></Field>
      <Field label="Sposób powiadomienia"><Select options={notificationMethodOptions} value={notificationMethodOptions.find((o) => o.value === draft.notificationMethod)} onChange={(o) => setDraft({ ...draft, notificationMethod: o.value as ContactPointType })} /></Field>
      <Field label="Powiadomienia" invalid={!!errors.notificationRules} error={errors.notificationRules}>
        <div className={styles.checks}>{draft.notificationRules.map((rule) => <Checkbox key={rule.offset} label={notificationLabels[rule.offset]} value={rule.enabled} onChange={(e) => setDraft({ ...draft, notificationRules: draft.notificationRules.map((r) => r.offset === rule.offset ? { ...r, enabled: e.currentTarget.checked } : r) })} />)}</div>
      </Field>
      <Field label="Contact pointy" invalid={!!errors.contactPoints} error={errors.contactPoints}>
        <div className={styles.contacts}>
          {draft.contactPoints.map((point) => (
            <div key={point.id} className={styles.contactRow}>
              <Input value={point.name} onChange={(e) => updateContactPoint(point.id, { name: e.currentTarget.value })} placeholder="Nazwa" />
              <Select options={notificationMethodOptions} value={notificationMethodOptions.find((o) => o.value === point.type)} onChange={(o) => updateContactPoint(point.id, { type: o.value as ContactPointType })} />
              <Input value={point.target ?? ''} onChange={(e) => updateContactPoint(point.id, { target: e.currentTarget.value })} placeholder="Email, URL lub env:SECRET_NAME" />
              <Button icon="trash-alt" variant="secondary" aria-label="Usuń contact point" onClick={() => setDraft({ ...draft, contactPoints: draft.contactPoints.filter((candidate) => candidate.id !== point.id) })} />
            </div>
          ))}
          <Button icon="plus" variant="secondary" onClick={() => setDraft({ ...draft, contactPoints: [...draft.contactPoints, { id: newId(), name: '', type: draft.notificationMethod, target: '' }] })}>Dodaj contact point</Button>
        </div>
      </Field>
      <HorizontalGroup justify="flex-end">
        <Button variant="secondary" onClick={onCancel}>Anuluj</Button>
        <Button icon="save" disabled={saving} onClick={submit}>{saving ? 'Zapisywanie...' : 'Zapisz'}</Button>
      </HorizontalGroup>
    </div>
  );
}

const getStyles = () => ({
  container: css({ border: '1px solid var(--border-weak)', borderRadius: 8, margin: '16px 0', padding: 16 }),
  grid: css({ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }),
  checks: css({ display: 'flex', flexWrap: 'wrap', gap: 16 }),
  contacts: css({ display: 'grid', gap: 8 }),
  contactRow: css({ alignItems: 'center', display: 'grid', gap: 8, gridTemplateColumns: '1fr 180px 1.4fr auto' }),
});
