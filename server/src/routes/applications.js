import path from 'node:path';
import fs from 'node:fs/promises';
import { Router } from 'express';
import Application, { APPLICATION_STATUSES } from '../models/Application.js';
import TeamActivityLog from '../models/TeamActivityLog.js';
import { requireAdmin, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '../config/permissions.js';
import { env } from '../config/env.js';
import { createSignedResumeLink, verifySignedResumeParams } from '../lib/signedUrl.js';

const SORT_FIELDS = new Set(['appliedDate', 'name', 'jobTitle', 'status']);

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildApplicationsQuery(query = {}) {
  const filter = {};
  const jobTitle = String(query.jobTitle || '').trim();
  const status = String(query.status || '').trim();
  const location = String(query.location || '').trim();
  const search = String(query.search ?? query.q ?? '').trim();
  const from = String(query.from || '').trim();
  const to = String(query.to || '').trim();

  if (jobTitle) {
    filter.jobTitle = { $regex: escapeRegex(jobTitle), $options: 'i' };
  }
  if (status && APPLICATION_STATUSES.includes(status)) {
    filter.status = status;
  }
  if (location) {
    filter.location = { $regex: escapeRegex(location), $options: 'i' };
  }
  if (search) {
    const rx = { $regex: escapeRegex(search), $options: 'i' };
    filter.$or = [{ name: rx }, { phone: rx }];
  }

  if (from || to) {
    filter.appliedDate = {};
    if (from) {
      const d = new Date(from);
      if (!Number.isNaN(d.getTime())) filter.appliedDate.$gte = d;
    }
    if (to) {
      const d = new Date(to);
      if (!Number.isNaN(d.getTime())) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(to)) d.setUTCHours(23, 59, 59, 999);
        filter.appliedDate.$lte = d;
      }
    }
    if (!Object.keys(filter.appliedDate).length) delete filter.appliedDate;
  }

  const page = Math.max(1, Math.floor(Number(query.page) || 1));
  const limit = Math.min(100, Math.max(1, Math.floor(Number(query.limit) || 20)));
  const sortBy = SORT_FIELDS.has(query.sortBy) ? query.sortBy : 'appliedDate';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  return {
    filter,
    page,
    limit,
    sortBy,
    sortOrder,
    sort: { [sortBy]: sortOrder, _id: sortOrder },
    appliedFilters: {
      ...(jobTitle && { jobTitle }),
      ...(status && { status }),
      ...(location && { location }),
      ...(search && { search }),
      ...(from && { from }),
      ...(to && { to }),
    },
  };
}

export function formatApplicationRow(doc) {
  return {
    id: String(doc._id),
    name: doc.name,
    phone: doc.phone,
    email: doc.email,
    job: doc.jobTitle,
    location: doc.location || '',
    appliedDate: doc.appliedDate,
    status: doc.status,
    resumeUrl: createSignedResumeLink(doc.resumeKey),
  };
}

export function createApplicationsRouter({
  ApplicationModel = Application,
  TeamActivityLogModel = TeamActivityLog,
} = {}) {
  const router = Router();

  router.get('/resume', async (req, res) => {
    const { key, exp, sig } = req.query;
    if (!verifySignedResumeParams({ key, exp, sig })) {
      return res.status(403).json({ error: 'Invalid or expired resume link' });
    }
    const safeName = path.basename(String(key));
    const fullPath = path.resolve(env.uploadDir, safeName);
    if (!fullPath.startsWith(path.resolve(env.uploadDir))) {
      return res.status(403).json({ error: 'Invalid resume path' });
    }
    try {
      await fs.access(fullPath);
      return res.sendFile(fullPath);
    } catch {
      return res.status(404).json({ error: 'Resume not found' });
    }
  });

  router.use(requireAdmin, requirePermission(PERMISSIONS.CT_RECRUITMENT_VIEW));

  router.get('/', async (req, res) => {
    const { filter, page, limit, sortBy, sortOrder, sort, appliedFilters } = buildApplicationsQuery(req.query);
    const skip = (page - 1) * limit;

    const [docs, total] = await Promise.all([
      ApplicationModel.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      ApplicationModel.countDocuments(filter),
    ]);

    await TeamActivityLogModel.create({
      actorId: String(req.admin.id || ''),
      actorEmail: String(req.admin.email || ''),
      actorRole: String(req.admin.role || ''),
      action: 'applications.view',
      filters: appliedFilters,
      resultCount: docs.length,
    });

    res.json({
      applications: docs.map(formatApplicationRow),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      sort: {
        sortBy,
        sortOrder: sortOrder === 1 ? 'asc' : 'desc',
      },
    });
  });

  return router;
}

export const applicationsRouter = createApplicationsRouter();
