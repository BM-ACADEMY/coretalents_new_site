import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';

import * as serverPerms from '../src/config/permissions.js';
import * as clientPerms from '../../client/src/admin/permissions.js';

// Ensure env.js validation succeeds in CI where server/.env is absent
process.env.MONGO_URI ||= 'mongodb://127.0.0.1:27017/coretalents_test';
process.env.CLIENT_ORIGIN ||= 'http://localhost:5173';
process.env.ADMIN_EMAIL ||= 'admin@coretalents.in';
process.env.ADMIN_PASSWORD ||= 'test-password-123';
process.env.JWT_SECRET ||= 'test-jwt-secret-at-least-32-characters-long';

const { signToken, requireAdmin, requirePermission, requireRole } = await import('../src/middleware/auth.js');
const { recruitmentRouter } = await import('../src/routes/recruitment.js');
const { createRequirementsRouter } = await import('../src/routes/requirements.js');

const requirementsRouter = createRequirementsRouter({
  RequirementModel: {
    find: () => ({ sort: () => ({ lean: async () => [] }) }),
  },
});

test('server and client permission files stay in sync', () => {
  assert.deepEqual(serverPerms.PERMISSIONS, clientPerms.PERMISSIONS);
  assert.deepEqual(serverPerms.ALL_PERMISSIONS, clientPerms.ALL_PERMISSIONS);
  assert.deepEqual(serverPerms.STAFF_PRESETS, clientPerms.STAFF_PRESETS);
  assert.deepEqual(serverPerms.STAFF_ROLES, clientPerms.STAFF_ROLES);
});

test('telecaller preset and required permissions exist', () => {
  assert.equal(serverPerms.PERMISSIONS.CT_RECRUITMENT_VIEW, 'ct_recruitment_view');
  assert.equal(serverPerms.PERMISSIONS.CT_REQUIREMENT_MANAGE, 'ct_requirement_manage');
  assert.ok(serverPerms.STAFF_ROLES.includes('telecaller'));
  assert.deepEqual(serverPerms.STAFF_PRESETS.telecaller.permissions, [
    'ct_recruitment_view',
    'ct_requirement_manage',
  ]);
});

test('admin has every permission and users without permission are denied', () => {
  const admin = { role: 'admin', permissions: [] };
  assert.equal(serverPerms.hasPermission(admin, 'ct_recruitment_view'), true);
  assert.equal(serverPerms.hasPermission(admin, 'ct_requirement_manage'), true);
  assert.equal(clientPerms.hasPermission(admin, 'ct_recruitment_view'), true);
  assert.equal(clientPerms.hasPermission(admin, 'ct_requirement_manage'), true);

  const limited = { role: 'telecaller', permissions: ['ct_recruitment_view'] };
  assert.equal(serverPerms.hasPermission(limited, 'ct_recruitment_view'), true);
  assert.equal(serverPerms.hasPermission(limited, 'ct_requirement_manage'), false);
});

test('routes return 403 when user lacks permission, 200 when permitted, 401 when unauthenticated', async () => {
  const app = express();
  app.use('/api/admin/recruitment', recruitmentRouter);
  app.use('/api/admin/requirements', requirementsRouter);
  app.get('/api/admin/admin-only', requireAdmin, requireRole('admin'), (req, res) => res.json({ ok: true }));
  app.get('/api/admin/check-perm', requireAdmin, requirePermission('ct_recruitment_view'), (req, res) => res.json({ ok: true }));

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const noAuth = await fetch(`${baseUrl}/api/admin/recruitment`);
    assert.equal(noAuth.status, 401);

    const noPermToken = signToken({ _id: 'u1', email: 'limited@coretalents.in', role: 'telecaller', permissions: [] });
    const deniedRecruitment = await fetch(`${baseUrl}/api/admin/recruitment`, {
      headers: { Authorization: `Bearer ${noPermToken}` },
    });
    assert.equal(deniedRecruitment.status, 403);

    const deniedRequirements = await fetch(`${baseUrl}/api/admin/requirements`, {
      headers: { Authorization: `Bearer ${noPermToken}` },
    });
    assert.equal(deniedRequirements.status, 403);

    const telecallerToken = signToken({ _id: 'u2', email: 'telecaller@coretalents.in', role: 'telecaller' });
    const allowedRecruitment = await fetch(`${baseUrl}/api/admin/recruitment`, {
      headers: { Authorization: `Bearer ${telecallerToken}` },
    });
    assert.equal(allowedRecruitment.status, 200);

    const allowedRequirements = await fetch(`${baseUrl}/api/admin/requirements`, {
      headers: { Authorization: `Bearer ${telecallerToken}` },
    });
    assert.equal(allowedRequirements.status, 200);

    const telecallerAdminOnly = await fetch(`${baseUrl}/api/admin/admin-only`, {
      headers: { Authorization: `Bearer ${telecallerToken}` },
    });
    assert.equal(telecallerAdminOnly.status, 403);

    const adminToken = signToken({ _id: 'a1', email: 'admin@coretalents.in', role: 'admin', permissions: [] });
    const adminAllowed = await fetch(`${baseUrl}/api/admin/requirements`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminAllowed.status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
