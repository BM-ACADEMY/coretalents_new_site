import { Router } from 'express';
import { requireAdmin, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '../config/permissions.js';

export const recruitmentRouter = Router();
recruitmentRouter.use(requireAdmin, requirePermission(PERMISSIONS.CT_RECRUITMENT_VIEW));

recruitmentRouter.get('/', (req, res) => {
  res.json({ ok: true, permission: PERMISSIONS.CT_RECRUITMENT_VIEW, items: [] });
});

export const requirementsRouter = Router();
requirementsRouter.use(requireAdmin, requirePermission(PERMISSIONS.CT_REQUIREMENT_MANAGE));

requirementsRouter.get('/', (req, res) => {
  res.json({ ok: true, permission: PERMISSIONS.CT_REQUIREMENT_MANAGE, items: [] });
});
