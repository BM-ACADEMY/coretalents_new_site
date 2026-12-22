import { Router } from 'express';
import JobSeeker from '../models/JobSeeker.js';
import { requireAdmin, requirePermission } from '../middleware/auth.js';
import { PERMISSIONS } from '../config/permissions.js';
import { createSignedResumeLink } from '../lib/signedUrl.js';

export function normalizeSkills(raw) {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(',')
      : [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const clean = String(item || '').trim().toLowerCase();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

export function isDeletedProfile(doc) {
  return Boolean(doc?.isDeleted === true || doc?.deletedAt || doc?.status === 'deleted');
}

export function scoreJobSeeker(doc, criteria = {}) {
  const querySkills = normalizeSkills(criteria.skills);
  const queryExperience = String(criteria.experienceLevel ?? criteria.experience ?? '').trim().toLowerCase();
  const queryLocation = String(criteria.location || '').trim().toLowerCase();

  const candidateSkills = normalizeSkills(doc.skills);
  const candidateExperience = String(doc.experienceLevel || '').trim().toLowerCase();
  const candidateLocation = String(doc.location || '').trim().toLowerCase();

  let score = 0;
  let matchedSkillsCount = 0;
  const matchedSkills = [];

  for (const qSkill of querySkills) {
    if (candidateSkills.includes(qSkill)) {
      score += 10;
      matchedSkillsCount += 1;
      matchedSkills.push(qSkill);
    } else if (candidateSkills.some((cSkill) => cSkill.includes(qSkill) || qSkill.includes(cSkill))) {
      score += 4;
    }
  }

  let experienceMatch = false;
  if (queryExperience && candidateExperience) {
    if (candidateExperience === queryExperience) {
      score += 8;
      experienceMatch = true;
    } else if (candidateExperience.includes(queryExperience) || queryExperience.includes(candidateExperience)) {
      score += 4;
      experienceMatch = true;
    }
  }

  let locationMatch = false;
  if (queryLocation && candidateLocation && candidateLocation.includes(queryLocation)) {
    score += 6;
    locationMatch = true;
  }

  return {
    score,
    matchedSkills,
    matchedSkillsCount,
    experienceMatch,
    locationMatch,
  };
}

export function formatMatchedResume(doc, score) {
  return {
    id: String(doc._id),
    name: doc.name,
    phone: doc.phone,
    location: doc.location || '',
    skills: Array.isArray(doc.skills) ? doc.skills : [],
    experienceLevel: doc.experienceLevel || '',
    score,
    resumeUrl: createSignedResumeLink(doc.resumeKey),
  };
}

export function searchAndScoreJobSeekers(docs = [], query = {}) {
  const querySkills = normalizeSkills(query.skills);
  const queryExperience = String(query.experienceLevel ?? query.experience ?? '').trim();
  const queryLocation = String(query.location || '').trim();
  const hasCriteria = Boolean(querySkills.length || queryExperience || queryLocation);

  const scored = [];
  for (const doc of docs) {
    if (isDeletedProfile(doc)) continue;
    const result = scoreJobSeeker(doc, {
      skills: querySkills,
      experienceLevel: queryExperience,
      location: queryLocation,
    });
    if (hasCriteria && result.score <= 0) continue;
    scored.push({ doc, ...result });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.matchedSkillsCount !== a.matchedSkillsCount) return b.matchedSkillsCount - a.matchedSkillsCount;
    if (b.locationMatch !== a.locationMatch) return b.locationMatch ? 1 : -1;
    if (b.experienceMatch !== a.experienceMatch) return b.experienceMatch ? 1 : -1;
    const timeA = new Date(a.doc.updatedAt || a.doc.createdAt || 0).getTime() || 0;
    const timeB = new Date(b.doc.updatedAt || b.doc.createdAt || 0).getTime() || 0;
    if (timeB !== timeA) return timeB - timeA;
    return String(a.doc.name || '').localeCompare(String(b.doc.name || ''));
  });

  const page = Math.max(1, Math.floor(Number(query.page) || 1));
  const limit = Math.min(100, Math.max(1, Math.floor(Number(query.limit) || 20)));
  const total = scored.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const paged = scored.slice(start, start + limit);

  return {
    results: paged.map((entry) => formatMatchedResume(entry.doc, entry.score)),
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export function createResumesRouter({ JobSeekerModel = JobSeeker } = {}) {
  const router = Router();
  router.use(requireAdmin, requirePermission(PERMISSIONS.CT_RECRUITMENT_VIEW));

  async function handleMatch(req, res) {
    const docs = await JobSeekerModel.find({
      isDeleted: { $ne: true },
      $or: [{ deletedAt: null }, { deletedAt: { $exists: false } }],
    }).lean();

    const payload = searchAndScoreJobSeekers(docs, req.query);
    return res.json(payload);
  }

  router.get('/', handleMatch);
  router.get('/match', handleMatch);

  return router;
}

export const resumesRouter = createResumesRouter();
