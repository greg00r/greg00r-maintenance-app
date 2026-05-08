import { AppPlugin } from '@grafana/data';
import { MaintenanceApp } from './pages/MaintenanceApp';

export const plugin = new AppPlugin<{}>().setRootPage(MaintenanceApp);
