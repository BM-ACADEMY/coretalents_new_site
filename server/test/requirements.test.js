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

test('requirements API supports create, list, edit, change status, and enforces permissions', async () => {
  const store = [];
  let seq = 1;

  const mockModel = {
    find(filter = {}) {
      let results = [...store];
      if (filter.status) results = results.filter((r) => r.status === filter.status);
      return {
        sort() {
          return {
            lean: async () => results,
          };
        },
      };
    },
    async create(doc) {
      const created = {
        _id: `req-${seq++}`,
        ...doc,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      store.unshift(created);
      return created;
    },
    async findByIdAndUpdate(id, update) {
      const idx = store.findIndex((r) => r._id === id);
      if (idx === -1) return null;
      store[idx] = { ...store[idx], ...(update.$set || {}), updatedAt: new Date().toISOString() };
      return store[idx];
    },
  };

  const app = express();
  app.use(express.json());
  app.use('/api/admin/requirements', createRequirementsRouter({
    RequirementModel: mockModel,
    isValidId: (id) => /^req-\d+$/.test(id),
  }));

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const noAuth = await fetch(`${baseUrl}/api/admin/requirements`);
    assert.equal(noAuth.status, 401);

    const noPermToken = signToken({ _id: 'u1', email: 'viewer@coretalents.in', role: 'telecaller', permissions: ['ct_recruitment_view'] });
    const denied = await fetch(`${baseUrl}/api/admin/requirements`, {
      headers: { Authorization: `Bearer ${noPermToken}` },
    });
    assert.equal(denied.status, 403);

    const telecallerToken = signToken({ _id: 't1', email: 'telecaller@coretalents.in', role: 'telecaller' });
    const createRes = await fetch(`${baseUrl}/api/admin/requirements`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${telecallerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Inside Sales Executive',
        openings: 3,
        skills: 'Tamil, English, CRM',
        experience: '1-3 years',
        location: 'Puducherry',
        notes: 'Day shift',
        status: 'Open',
      }),
    });
    assert.equal(createRes.status, 201);
    const createdBody = await createRes.json();
    const id = createdBody.requirement.id;
    assert.equal(createdBody.requirement.title, 'Inside Sales Executive');
    assert.equal(createdBody.requirement.openings, 3);
    assert.deepEqual(createdBody.requirement.skills, ['Tamil', 'English', 'CRM']);
    assert.equal(createdBody.requirement.createdBy, 'telecaller@coretalents.in');

    const listRes = await fetch(`${baseUrl}/api/admin/requirements`, {
      headers: { Authorization: `Bearer ${telecallerToken}` },
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.requirements.length, 1);

    const editRes = await fetch(`${baseUrl}/api/admin/requirements/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${telecallerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Senior Inside Sales Executive',
        openings: 5,
        skills: ['Tamil', 'CRM'],
        experience: '2-4 years',
        location: 'Chennai',
        notes: 'Updated notes',
        status: 'In Progress',
      }),
    });
    assert.equal(editRes.status, 200);
    const editedBody = await editRes.json();
    assert.equal(editedBody.requirement.title, 'Senior Inside Sales Executive');
    assert.equal(editedBody.requirement.openings, 5);
    assert.equal(editedBody.requirement.status, 'In Progress');

    const statusRes = await fetch(`${baseUrl}/api/admin/requirements/${id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${telecallerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Closed' }),
    });
    assert.equal(statusRes.status, 200);
    const statusBody = await statusRes.json();
    assert.equal(statusBody.requirement.status, 'Closed');

    const closedFilterRes = await fetch(`${baseUrl}/api/admin/requirements?status=Closed`, {
      headers: { Authorization: `Bearer ${telecallerToken}` },
    });
    assert.equal(closedFilterRes.status, 200);
    const closedFilterBody = await closedFilterRes.json();
    assert.equal(closedFilterBody.requirements.length, 1);

    const openFilterRes = await fetch(`${baseUrl}/api/admin/requirements?status=Open`, {
      headers: { Authorization: `Bearer ${telecallerToken}` },
    });
    assert.equal(openFilterRes.status, 200);
    const openFilterBody = await openFilterRes.json();
    assert.equal(openFilterBody.requirements.length, 0);

    const badStatusRes = await fetch(`${baseUrl}/api/admin/requirements/${id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${telecallerToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'InvalidStatus' }),
    });
    assert.equal(badStatusRes.status, 400);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
