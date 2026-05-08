export const PLUGIN_ID = 'greg00r-maintenance-app';
export const RESOURCE_BASE = `/api/plugins/${PLUGIN_ID}/resources`;

export const RBAC_ACTIONS = {
  read: `${PLUGIN_ID}.maintenance:read`,
  write: `${PLUGIN_ID}.maintenance:write`,
  approve: `${PLUGIN_ID}.maintenance:approve`,
  admin: `${PLUGIN_ID}.maintenance:admin`,
} as const;
