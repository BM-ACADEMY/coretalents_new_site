export const PERMISSIONS = Object.freeze({
  CT_RECRUITMENT_VIEW: 'ct_recruitment_view',
  CT_REQUIREMENT_MANAGE: 'ct_requirement_manage',
});

export const ALL_PERMISSIONS = Object.freeze(Object.values(PERMISSIONS));

export const STAFF_PRESETS = Object.freeze({
  admin: Object.freeze({
    label: 'Admin',
    permissions: ALL_PERMISSIONS,
  }),
  telecaller: Object.freeze({
    label: 'Telecaller',
    permissions: Object.freeze([
      PERMISSIONS.CT_RECRUITMENT_VIEW,
      PERMISSIONS.CT_REQUIREMENT_MANAGE,
    ]),
  }),
});

export const STAFF_ROLES = Object.freeze(Object.keys(STAFF_PRESETS));

export function getPresetPermissions(role) {
  return STAFF_PRESETS[role]?.permissions ?? [];
}

export function resolvePermissions(user) {
  if (!user) return [];
  if (user.role === 'admin') return ALL_PERMISSIONS;
  if (Array.isArray(user.permissions)) return user.permissions;
  return getPresetPermissions(user.role);
}

export function hasPermission(user, permission) {
  if (!user || !permission) return false;
  if (user.role === 'admin') return true;
  return resolvePermissions(user).includes(permission);
}
