import { Router } from 'express';
import mongoose from 'mongoose';
import Requirement, { REQUIREMENT_STATUSES } from '../models/Requirement.js';
import { requireAdmin, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '../config/permissions.js';

function normalizeSkills(raw) {
  if (Array.isArray(raw)) {
    return raw.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

function parseRequirementBody(body = {}) {
  const title = String(body.title || '').trim();
  if (!title) return { error: 'Title is required' };

  const openings = body.openings === undefined || body.openings === ''
    ? 1
    : Math.floor(Number(body.openings));
  if (!Number.isFinite(openings) || openings < 1) {
    return { error: 'Openings must be at least 1' };
  }

  const status = body.status ? String(body.status).trim() : 'Open';
  if (!REQUIREMENT_STATUSES.includes(status)) {
    return { error: `Status must be one of: ${REQUIREMENT_STATUSES.join(', ')}` };
  }

  return {
    data: {
      title,
      openings,
      skills: normalizeSkills(body.skills),
      experience: String(body.experience || '').trim(),
      location: String(body.location || '').trim(),
      notes: String(body.notes || '').trim(),
      status,
    },
  };
}

export function formatRequirement(doc) {
  return {
    id: String(doc._id),
    title: doc.title,
    openings: doc.openings,
    skills: Array.isArray(doc.skills) ? doc.skills : [],
    experience: doc.experience || '',
    location: doc.location || '',
    notes: doc.notes || '',
    status: doc.status,
    createdBy: doc.createdBy,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function createRequirementsRouter({
  RequirementModel = Requirement,
  isValidId = (id) => mongoose.isValidObjectId(id),
} = {}) {
  const router = Router();
  router.use(requireAdmin, requirePermission(PERMISSIONS.CT_REQUIREMENT_MANAGE));

  router.get('/', async (req, res) => {
    const filter = {};
    const status = String(req.query.status || '').trim();
    const search = String(req.query.search || '').trim();

    if (status && REQUIREMENT_STATUSES.includes(status)) {
      filter.status = status;
    }
    if (search) {
      const rx = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
      filter.$or = [{ title: rx }, { location: rx }, { skills: rx }];
    }

    const docs = await RequirementModel.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ requirements: docs.map(formatRequirement) });
  });

  router.post('/', async (req, res) => {
    const { data, error } = parseRequirementBody(req.body);
    if (error) return res.status(400).json({ error });

    const created = await RequirementModel.create({
      ...data,
      createdBy: String(req.admin.email || req.admin.id || ''),
    });
    return res.status(201).json({ requirement: formatRequirement(created) });
  });

  router.put('/:id', async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Requirement not found' });
    const { data, error } = parseRequirementBody(req.body);
    if (error) return res.status(400).json({ error });

    const updated = await RequirementModel.findByIdAndUpdate(
      req.params.id,
      { $set: data },
      { new: true, runValidators: true },
    );
    if (!updated) return res.status(404).json({ error: 'Requirement not found' });
    return res.json({ requirement: formatRequirement(updated) });
  });

  router.patch('/:id/status', async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Requirement not found' });
    const status = String(req.body?.status || '').trim();
    if (!REQUIREMENT_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${REQUIREMENT_STATUSES.join(', ')}` });
    }

    const updated = await RequirementModel.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true, runValidators: true },
    );
    if (!updated) return res.status(404).json({ error: 'Requirement not found' });
    return res.json({ requirement: formatRequirement(updated) });
  });

  return router;
}

export const requirementsRouter = createRequirementsRouter();
