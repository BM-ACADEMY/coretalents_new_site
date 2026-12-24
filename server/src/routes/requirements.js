import { Router } from 'express';
import mongoose from 'mongoose';
import Requirement, { REQUIREMENT_STATUSES } from '../models/Requirement.js';
import JobSeeker from '../models/JobSeeker.js';
import Shortlist from '../models/Shortlist.js';
import { requireAdmin, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '../config/permissions.js';
import { createSignedResumeLink } from '../lib/signedUrl.js';
import { isDeletedProfile, searchAndScoreJobSeekers } from './resumes.js';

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

function formatShortlistItem(entry, candidate) {
  return {
    id: String(entry._id),
    requirementId: String(entry.requirementId),
    candidateId: String(entry.candidateId),
    note: entry.note || '',
    addedBy: entry.addedBy || '',
    createdAt: entry.createdAt,
    candidate: candidate ? {
      id: String(candidate._id),
      name: candidate.name,
      phone: candidate.phone,
      location: candidate.location || '',
      skills: Array.isArray(candidate.skills) ? candidate.skills : [],
      experienceLevel: candidate.experienceLevel || '',
      resumeUrl: createSignedResumeLink(candidate.resumeKey),
    } : null,
  };
}

export function createRequirementsRouter({
  RequirementModel = Requirement,
  JobSeekerModel = JobSeeker,
  ShortlistModel = Shortlist,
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

  router.get('/:id/matches', async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Requirement not found' });
    const requirement = await RequirementModel.findById(req.params.id).lean();
    if (!requirement) return res.status(404).json({ error: 'Requirement not found' });

    const [candidates, shortlisted] = await Promise.all([
      JobSeekerModel.find({
        isDeleted: { $ne: true },
        $or: [{ deletedAt: null }, { deletedAt: { $exists: false } }],
      }).lean(),
      ShortlistModel.find({ requirementId: req.params.id }).lean(),
    ]);

    const shortlistedIds = new Set(shortlisted.map((s) => String(s.candidateId)));
    const payload = searchAndScoreJobSeekers(candidates, {
      skills: requirement.skills,
      experienceLevel: requirement.experience,
      location: requirement.location,
      page: req.query.page,
      limit: req.query.limit,
    });

    return res.json({
      matches: payload.results.map((item) => ({
        ...item,
        shortlisted: shortlistedIds.has(String(item.id)),
      })),
      pagination: payload.pagination,
    });
  });

  router.get('/:id/shortlist', async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Requirement not found' });
    const requirement = await RequirementModel.findById(req.params.id).lean();
    if (!requirement) return res.status(404).json({ error: 'Requirement not found' });

    const entries = await ShortlistModel.find({ requirementId: req.params.id }).sort({ createdAt: -1 }).lean();
    const candidateIds = entries.map((e) => e.candidateId).filter(Boolean);
    const candidates = candidateIds.length
      ? await JobSeekerModel.find({ _id: { $in: candidateIds } }).lean()
      : [];
    const byId = new Map(candidates.map((c) => [String(c._id), c]));

    return res.json({
      shortlist: entries.map((entry) => formatShortlistItem(entry, byId.get(String(entry.candidateId)) || null)),
    });
  });

  router.post('/:id/shortlist', async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Requirement not found' });
    const candidateId = String(req.body?.candidateId || '').trim();
    if (!candidateId) return res.status(400).json({ error: 'candidateId is required' });
    const note = String(req.body?.note || '').trim();

    const requirement = await RequirementModel.findById(req.params.id).lean();
    if (!requirement) return res.status(404).json({ error: 'Requirement not found' });

    const candidate = await JobSeekerModel.findById(candidateId).lean();
    if (!candidate || isDeletedProfile(candidate)) {
      return res.status(404).json({ error: 'Candidate not found' });
    }

    const existing = await ShortlistModel.findOne({ requirementId: req.params.id, candidateId }).lean();
    if (existing) {
      return res.status(409).json({ error: 'Candidate is already shortlisted for this requirement' });
    }

    try {
      const created = await ShortlistModel.create({
        requirementId: req.params.id,
        candidateId,
        note,
        addedBy: String(req.admin.email || req.admin.id || ''),
      });
      return res.status(201).json({ item: formatShortlistItem(created, candidate) });
    } catch (err) {
      if (err?.code === 11000) {
        return res.status(409).json({ error: 'Candidate is already shortlisted for this requirement' });
      }
      throw err;
    }
  });

  router.delete('/:id/shortlist/:candidateId', async (req, res) => {
    if (!isValidId(req.params.id)) return res.status(404).json({ error: 'Requirement not found' });
    const candidateId = String(req.params.candidateId || '').trim();
    if (!candidateId) return res.status(400).json({ error: 'candidateId is required' });

    const removed = await ShortlistModel.findOneAndDelete({
      requirementId: req.params.id,
      candidateId,
    });
    if (!removed) return res.status(404).json({ error: 'Shortlist entry not found' });
    return res.json({ ok: true });
  });

  return router;
}

export const requirementsRouter = createRequirementsRouter();
