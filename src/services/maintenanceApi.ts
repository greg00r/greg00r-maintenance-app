import { getBackendSrv } from '@grafana/runtime';
import { RESOURCE_BASE } from '../constants';
import { ContactPointRef, MaintenanceFilters, MaintenanceWindow } from '../types/maintenance';

export async function listMaintenance(filters: MaintenanceFilters): Promise<MaintenanceWindow[]> {
  return getBackendSrv().get(`${RESOURCE_BASE}/maintenance`, filters);
}

export async function createMaintenance(item: MaintenanceWindow): Promise<MaintenanceWindow> {
  return getBackendSrv().post(`${RESOURCE_BASE}/maintenance`, item);
}

export async function updateMaintenance(item: MaintenanceWindow): Promise<MaintenanceWindow> {
  if (!item.id) {
    throw new Error('Brak id maintenance do aktualizacji.');
  }
  return getBackendSrv().put(`${RESOURCE_BASE}/maintenance/${item.id}`, item);
}

export async function deleteMaintenance(id: number): Promise<void> {
  await getBackendSrv().delete(`${RESOURCE_BASE}/maintenance/${id}`);
}

export async function approveMaintenance(id: number): Promise<MaintenanceWindow> {
  return getBackendSrv().post(`${RESOURCE_BASE}/maintenance/${id}/approve`);
}

export async function rejectMaintenance(id: number, reason: string): Promise<MaintenanceWindow> {
  return getBackendSrv().post(`${RESOURCE_BASE}/maintenance/${id}/reject`, { reason });
}

export async function listContactPoints(): Promise<ContactPointRef[]> {
  return getBackendSrv().get(`${RESOURCE_BASE}/contact-points`);
}
