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
const { createSignedResumeLink, verifySignedResumeParams } = await import('../src/lib/signedUrl.js');
const { buildApplicationsQuery, createApplicationsRouter } = await import('../src/routes/applications.js');

test('buildApplicationsQuery builds filters for jobTitle, status, date range, location contains, search, paging and sorting', () => {
  const q = buildApplicationsQuery({
    jobTitle: 'Sales',
    status: 'shortlisted',
    location: 'Puducherry',
    search: '99449',
    from: '2026-12-01',
    to: '2026-12-21',
    page: '2',
    limit: '10',
    sortBy: 'name',
    sortOrder: 'asc',
  });

  assert.deepEqual(q.filter.jobTitle, { $regex: 'Sales', $options: 'i' });
  assert.equal(q.filter.status, 'shortlisted');
  assert.deepEqual(q.filter.location, { $regex: 'Puducherry', $options: 'i' });
  assert.deepEqual(q.filter.$or, [
    { name: { $regex: '99449', $options: 'i' } },
    { phone: { $regex: '99449', $options: 'i' } },
  ]);
  assert.ok(q.filter.appliedDate.$gte instanceof Date);
  assert.ok(q.filter.appliedDate.$lte instanceof Date);
  assert.equal(q.page, 2);
  assert.equal(q.limit, 10);
  assert.deepEqual(q.sort, { name: 1, _id: 1 });
});

test('signed resume links verify validly and reject tampering', () => {
  const link = createSignedResumeLink('candidate-resume.pdf', 60);
  const url = new URL(`http://localhost${link}`);
  const params = Object.fromEntries(url.searchParams.entries());

  assert.equal(verifySignedResumeParams(params), true);
  assert.equal(verifySignedResumeParams({ ...params, key: 'other.pdf' }), false);
  assert.equal(verifySignedResumeParams({ ...params, exp: '1' }), false);
});

test('applications API enforces staff access, logs TeamActivityLog, returns expected fields, and is read-only', async () => {
  const sampleDocs = [
    {
      _id: 'app1',
      name: 'Priya Nair',
      phone: '9876543210',
      email: 'priya@example.com',
      jobTitle: 'Telecaller',
      location: 'Puducherry',
      appliedDate: new Date('2026-12-20T10:00:00Z'),
      status: 'screening',
      resumeKey: 'priya-cv.pdf',
    },
  ];
  const activityLogs = [];

  const mockApplicationModel = {
    find() {
      const chain = {
        sort() { return chain; },
        skip() { return chain; },
        limit() { return chain; },
        lean: async () => sampleDocs,
      };
      return chain;
    },
    countDocuments: async () => sampleDocs.length,
  };

  const mockTeamActivityLogModel = {
    create: async (entry) => {
      activityLogs.push(entry);
      return entry;
    },
  };

  const app = express();
  app.use('/api/admin/applications', createApplicationsRouter({
    ApplicationModel: mockApplicationModel,
    TeamActivityLogModel: mockTeamActivityLogModel,
  }));

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const unauth = await fetch(`${baseUrl}/api/admin/applications`);
    assert.equal(unauth.status, 401);

    const plainUserToken = signToken({ _id: 'u0', email: 'plain@example.com', role: 'user', permissions: [] });
    const plainRes = await fetch(`${baseUrl}/api/admin/applications`, {
      headers: { Authorization: `Bearer ${plainUserToken}` },
    });
    assert.equal(plainRes.status, 403);

    const telecallerToken = signToken({ _id: 't1', email: 'telecaller@coretalents.in', role: 'telecaller' });
    const okRes = await fetch(`${baseUrl}/api/admin/applications?jobTitle=Telecaller&location=Puducherry`, {
      headers: { Authorization: `Bearer ${telecallerToken}` },
    });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();

    assert.equal(body.applications.length, 1);
    const row = body.applications[0];
    assert.equal(row.name, 'Priya Nair');
    assert.equal(row.phone, '9876543210');
    assert.equal(row.email, 'priya@example.com');
    assert.equal(row.job, 'Telecaller');
    assert.equal(row.status, 'screening');
    assert.ok(row.appliedDate);
    assert.match(row.resumeUrl, /^\/api\/admin\/applications\/resume\?/);

    assert.equal(activityLogs.length, 1);
    assert.equal(activityLogs[0].action, 'applications.view');
    assert.equal(activityLogs[0].actorEmail, 'telecaller@coretalents.in');
    assert.equal(activityLogs[0].resultCount, 1);

    const exportAttempt = await fetch(`${baseUrl}/api/admin/applications/export`, {
      headers: { Authorization: `Bearer ${telecallerToken}` },
    });
    assert.equal(exportAttempt.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
