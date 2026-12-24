import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';

process.env.MONGO_URI ||= 'mongodb://127.0.0.1:27017/coretalents_test';
process.env.CLIENT_ORIGIN ||= 'http://localhost:5173';
process.env.ADMIN_EMAIL ||= 'admin@coretalents.in';
process.env.ADMIN_PASSWORD ||= 'test-password-123';
process.env.JWT_SECRET ||= 'test-jwt-secret-at-least-32-characters-long';

const { signToken } = await import('../src/middleware/auth.js');
const { createRequirementsRouter } = await import('../src/routes/requirements.js');

test('shortlist API supports matches, add with note, duplicate prevention (409), list, remove, and permissions', async () => {
  const requirements = [
    {
      _id: 'req-1',
      title: 'Inside Sales Executive',
      openings: 2,
      skills: ['Sales', 'CRM', 'Tamil'],
      experience: '1-3 years',
      location: 'Chennai',
      status: 'Open',
      createdBy: 'admin@coretalents.in',
    },
  ];
  const candidates = [
    {
      _id: 'cand-1',
      name: 'Karthik R',
      phone: '9876500001',
      location: 'Chennai',
      skills: ['Sales', 'CRM', 'Tamil'],
      experienceLevel: '1-3 years',
      resumeKey: 'karthik.pdf',
      isDeleted: false,
    },
    {
      _id: 'cand-2',
      name: 'Meena V',
      phone: '9876500002',
      location: 'Chennai',
      skills: ['Sales'],
      experienceLevel: '0-1 years',
      resumeKey: 'meena.pdf',
      isDeleted: false,
    },
    {
      _id: 'cand-del',
      name: 'Deleted User',
      phone: '9000000000',
      location: 'Chennai',
      skills: ['Sales', 'CRM', 'Tamil'],
      experienceLevel: '1-3 years',
      resumeKey: 'del.pdf',
      isDeleted: true,
    },
  ];
  const shortlists = [];
  let seq = 1;

  const mockRequirementModel = {
    findById(id) {
      return {
        lean: async () => requirements.find((r) => r._id === id) || null,
      };
    },
  };

  const mockJobSeekerModel = {
    find(query = {}) {
      if (query._id?.$in) {
        const ids = new Set(query._id.$in.map(String));
        return { lean: async () => candidates.filter((c) => ids.has(String(c._id))) };
      }
      return { lean: async () => candidates };
    },
    findById(id) {
      return {
        lean: async () => candidates.find((c) => c._id === id) || null,
      };
    },
  };

  const mockShortlistModel = {
    find(filter = {}) {
      const rows = shortlists.filter((s) => String(s.requirementId) === String(filter.requirementId));
      return {
        sort() {
          return { lean: async () => [...rows].reverse() };
        },
        lean: async () => rows,
      };
    },
    findOne(filter = {}) {
      return {
        lean: async () => shortlists.find(
          (s) => String(s.requirementId) === String(filter.requirementId)
            && String(s.candidateId) === String(filter.candidateId),
        ) || null,
      };
    },
    async create(doc) {
      const dup = shortlists.find(
        (s) => String(s.requirementId) === String(doc.requirementId)
          && String(s.candidateId) === String(doc.candidateId),
      );
      if (dup) {
        const err = new Error('Duplicate');
        err.code = 11000;
        throw err;
      }
      const created = {
        _id: `sl-${seq++}`,
        ...doc,
        createdAt: new Date().toISOString(),
      };
      shortlists.push(created);
      return created;
    },
    async findOneAndDelete(filter = {}) {
      const idx = shortlists.findIndex(
        (s) => String(s.requirementId) === String(filter.requirementId)
          && String(s.candidateId) === String(filter.candidateId),
      );
      if (idx === -1) return null;
      return shortlists.splice(idx, 1)[0];
    },
  };

  const app = express();
  app.use(express.json());
  app.use('/api/admin/requirements', createRequirementsRouter({
    RequirementModel: mockRequirementModel,
    JobSeekerModel: mockJobSeekerModel,
    ShortlistModel: mockShortlistModel,
    isValidId: (id) => /^req-\d+$/.test(id),
  }));

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const noAuth = await fetch(`${baseUrl}/api/admin/requirements/req-1/shortlist`);
    assert.equal(noAuth.status, 401);

    const noPermToken = signToken({ _id: 'u1', email: 'viewer@coretalents.in', role: 'telecaller', permissions: ['ct_recruitment_view'] });
    const denied = await fetch(`${baseUrl}/api/admin/requirements/req-1/shortlist`, {
      headers: { Authorization: `Bearer ${noPermToken}` },
    });
    assert.equal(denied.status, 403);

    const telecallerToken = signToken({ _id: 't1', email: 'telecaller@coretalents.in', role: 'telecaller' });

    const matchesRes = await fetch(`${baseUrl}/api/admin/requirements/req-1/matches`, {
      headers: { Authorization: `Bearer ${telecallerToken}` },
    });
    assert.equal(matchesRes.status, 200);
    const matchesBody = await matchesRes.json();
    assert.equal(matchesBody.matches.length, 2);
    assert.equal(matchesBody.matches[0].name, 'Karthik R');
    assert.equal(matchesBody.matches[0].shortlisted, false);

    const addRes = await fetch(`${baseUrl}/api/admin/requirements/req-1/shortlist`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${telecallerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidateId: 'cand-1', note: 'Strong Tamil & CRM' }),
    });
    assert.equal(addRes.status, 201);
    const addBody = await addRes.json();
    assert.equal(addBody.item.note, 'Strong Tamil & CRM');
    assert.equal(addBody.item.addedBy, 'telecaller@coretalents.in');
    assert.equal(addBody.item.candidate.name, 'Karthik R');
    assert.match(addBody.item.candidate.resumeUrl, /^\/api\/admin\/applications\/resume\?/);

    const dupRes = await fetch(`${baseUrl}/api/admin/requirements/req-1/shortlist`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${telecallerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ candidateId: 'cand-1', note: 'Duplicate attempt' }),
    });
    assert.equal(dupRes.status, 409);

    const matchesAfterRes = await fetch(`${baseUrl}/api/admin/requirements/req-1/matches`, {
      headers: { Authorization: `Bearer ${telecallerToken}` },
    });
    const matchesAfterBody = await matchesAfterRes.json();
    assert.equal(matchesAfterBody.matches[0].shortlisted, true);
    assert.equal(matchesAfterBody.matches[1].shortlisted, false);

    const listRes = await fetch(`${baseUrl}/api/admin/requirements/req-1/shortlist`, {
      headers: { Authorization: `Bearer ${telecallerToken}` },
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.shortlist.length, 1);

    const delRes = await fetch(`${baseUrl}/api/admin/requirements/req-1/shortlist/cand-1`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${telecallerToken}` },
    });
    assert.equal(delRes.status, 200);

    const listAfterDel = await fetch(`${baseUrl}/api/admin/requirements/req-1/shortlist`, {
      headers: { Authorization: `Bearer ${telecallerToken}` },
    });
    const listAfterDelBody = await listAfterDel.json();
    assert.equal(listAfterDelBody.shortlist.length, 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
