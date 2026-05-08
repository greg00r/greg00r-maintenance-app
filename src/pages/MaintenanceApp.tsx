import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Field, HorizontalGroup, Input, LoadingPlaceholder, Select, Tab, TabsBar, useStyles2 } from '@grafana/ui';
import { css } from '@emotion/css';
import { PluginPage } from '@grafana/runtime';
import { MaintenanceCalendar } from '../components/MaintenanceCalendar';
import { MaintenanceForm } from '../components/MaintenanceForm';
import { MaintenanceList } from '../components/MaintenanceList';
import { approveMaintenance, createMaintenance, deleteMaintenance, listMaintenance, rejectMaintenance, updateMaintenance } from '../services/maintenanceApi';
import { MaintenanceFilters, MaintenanceStatus, MaintenanceWindow } from '../types/maintenance';

type ViewMode = 'list' | 'calendar';

const defaultFilters: MaintenanceFilters = { query: '', serviceName: '', environment: '', location: '', jiraTicket: '', status: 'approved', from: '', to: '' };

export function MaintenanceApp() {
  const styles = useStyles2(getStyles);
  const [view, setView] = useState<ViewMode>('list');
  const [filters, setFilters] = useState<MaintenanceFilters>(defaultFilters);
  const [items, setItems] = useState<MaintenanceWindow[]>([]);
  const [editing, setEditing] = useState<MaintenanceWindow | undefined>();
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const load = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      setItems(await listMaintenance(filters));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nie udało się pobrać listy maintenance.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const statusOptions = useMemo(() => [
    { label: 'Wszystkie', value: 'all' },
    { label: 'Draft', value: 'draft' },
    { label: 'Pending approval', value: 'pending_approval' },
    { label: 'Approved', value: 'approved' },
    { label: 'Rejected', value: 'rejected' },
    { label: 'Completed', value: 'completed' },
  ], []);

  const onSave = async (item: MaintenanceWindow) => {
    setError(undefined);
    try {
      item.id ? await updateMaintenance(item) : await createMaintenance(item);
      setShowForm(false);
      setEditing(undefined);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nie udało się zapisać maintenance.');
    }
  };

  const onApprove = async (item: MaintenanceWindow) => {
    if (item.id) {
      await approveMaintenance(item.id);
      await load();
    }
  };

  const onReject = async (item: MaintenanceWindow) => {
    if (item.id) {
      await rejectMaintenance(item.id, window.prompt('Powód odrzucenia') ?? '');
      await load();
    }
  };

  const onDelete = async (item: MaintenanceWindow) => {
    if (item.id && window.confirm(`Usunąć maintenance ${item.serviceName}?`)) {
      await deleteMaintenance(item.id);
      await load();
    }
  };

  return (
    <PluginPage>
      <div className={styles.header}>
        <div>
          <h2>Maintenance</h2>
          <p>Okna serwisowe zapisane jako Grafana annotations z tagiem maintenance.</p>
        </div>
        <Button icon="plus" onClick={() => { setEditing(undefined); setShowForm(true); }}>Nowy maintenance</Button>
      </div>
      {error && <Alert title="Błąd" severity="error">{error}</Alert>}
      <TabsBar>
        <Tab label="Lista" active={view === 'list'} onChangeTab={() => setView('list')} />
        <Tab label="Kalendarz" active={view === 'calendar'} onChangeTab={() => setView('calendar')} />
      </TabsBar>
      <div className={styles.filters}>
        <Field label="Szukaj"><Input value={filters.query} onChange={(e) => setFilters({ ...filters, query: e.currentTarget.value })} placeholder="serwis, opis, Jira" /></Field>
        <Field label="Środowisko"><Input value={filters.environment} onChange={(e) => setFilters({ ...filters, environment: e.currentTarget.value })} /></Field>
        <Field label="Lokalizacja"><Input value={filters.location} onChange={(e) => setFilters({ ...filters, location: e.currentTarget.value })} /></Field>
        <Field label="Jira"><Input value={filters.jiraTicket} onChange={(e) => setFilters({ ...filters, jiraTicket: e.currentTarget.value.toUpperCase() })} /></Field>
        <Field label="Status"><Select options={statusOptions} value={statusOptions.find((o) => o.value === filters.status)} onChange={(o) => setFilters({ ...filters, status: o.value as MaintenanceStatus | 'all' })} /></Field>
      </div>
      <HorizontalGroup>
        <Field label="Od"><Input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.currentTarget.value })} /></Field>
        <Field label="Do"><Input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.currentTarget.value })} /></Field>
        <Button variant="secondary" icon="sync" onClick={load}>Odśwież</Button>
      </HorizontalGroup>
      {showForm && <MaintenanceForm item={editing} onCancel={() => { setShowForm(false); setEditing(undefined); }} onSave={onSave} />}
      {loading ? <LoadingPlaceholder text="Ładowanie maintenance..." /> : view === 'list'
        ? <MaintenanceList items={items} onEdit={(item) => { setEditing(item); setShowForm(true); }} onApprove={onApprove} onReject={onReject} onDelete={onDelete} />
        : <MaintenanceCalendar items={items} onEdit={(item) => { setEditing(item); setShowForm(true); }} />}
    </PluginPage>
  );
}

const getStyles = () => ({
  header: css({ alignItems: 'center', display: 'flex', justifyContent: 'space-between', marginBottom: 16, p: { margin: 0 } }),
  filters: css({ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', margin: '16px 0' }),
});
