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
const { verifySignedResumeParams } = await import('../src/lib/signedUrl.js');
const { createResumesRouter, searchAndScoreJobSeekers } = await import('../src/routes/resumes.js');

const SAMPLE_SEEKERS = [
  {
    _id: 'js-deleted',
    name: 'Deleted Candidate',
    phone: '9000000000',
    location: 'Chennai, Tamil Nadu',
    skills: ['Sales', 'CRM', 'Tamil'],
    experienceLevel: '1-3 years',
    resumeKey: 'deleted-cv.pdf',
    isDeleted: true,
    updatedAt: '2026-12-22T10:00:00Z',
  },
  {
    _id: 'js-soft-deleted',
    name: 'Soft Deleted Candidate',
    phone: '9000000001',
    location: 'Chennai',
    skills: ['Sales', 'CRM', 'Tamil'],
    experienceLevel: '1-3 years',
    resumeKey: 'soft-deleted-cv.pdf',
    isDeleted: false,
    deletedAt: new Date('2026-12-21T10:00:00Z'),
    updatedAt: '2026-12-22T10:00:00Z',
  },
  {
    _id: 'js-low',
    name: 'Arun Kumar',
    phone: '9876500001',
    location: 'Madurai',
    skills: ['Accounting', 'Tally'],
    experienceLevel: '5+ years',
    resumeKey: 'arun-cv.pdf',
    isDeleted: false,
    updatedAt: '2026-12-20T10:00:00Z',
  },
  {
    _id: 'js-mid',
    name: 'Divya S',
    phone: '9876500002',
    location: 'Chennai',
    skills: ['Tamil', 'Excel'],
    experienceLevel: '0-1 years',
    resumeKey: 'divya-cv.pdf',
    isDeleted: false,
    updatedAt: '2026-12-21T10:00:00Z',
  },
  {
    _id: 'js-best',
    name: 'Karthik R',
    phone: '9876500003',
    location: 'Chennai, Anna Nagar',
    skills: ['Sales', 'CRM', 'Tamil'],
    experienceLevel: '1-3 years',
    resumeKey: 'karthik-cv.pdf',
    isDeleted: false,
    updatedAt: '2026-12-19T10:00:00Z',
  },
  {
    _id: 'js-second',
    name: 'Meena V',
    phone: '9876500004',
    location: 'Chennai',
    skills: ['Sales', 'English'],
    experienceLevel: '1-3 years',
    resumeKey: 'meena-cv.pdf',
    isDeleted: false,
    updatedAt: '2026-12-18T10:00:00Z',
  },
];

test('searchAndScoreJobSeekers ranks relevant matches first, skips deleted users, and paginates', () => {
  const { results, pagination } = searchAndScoreJobSeekers(SAMPLE_SEEKERS, {
    skills: 'Sales, CRM, Tamil',
    experienceLevel: '1-3 years',
    location: 'chennai',
    page: '1',
    limit: '2',
  });

  assert.equal(pagination.total, 3);
  assert.equal(pagination.totalPages, 2);
  assert.equal(pagination.page, 1);
  assert.equal(pagination.limit, 2);

  assert.equal(results.length, 2);
  assert.equal(results[0].name, 'Karthik R');
  assert.equal(results[1].name, 'Meena V');
  assert.ok(results[0].score > results[1].score);
  assert.equal(results.some((r) => r.name.includes('Deleted')), false);

  const page2 = searchAndScoreJobSeekers(SAMPLE_SEEKERS, {
    skills: 'Sales, CRM, Tamil',
    experienceLevel: '1-3 years',
    location: 'chennai',
    page: '2',
    limit: '2',
  });
  assert.equal(page2.results.length, 1);
  assert.equal(page2.results[0].name, 'Divya S');
  assert.ok(results[1].score > page2.results[0].score);
});

test('resume match search API enforces staff access, skips deleted users, and returns signed resume links', async () => {
  const mockModel = {
    find() {
      return {
        lean: async () => SAMPLE_SEEKERS,
      };
    },
  };

  const app = express();
  app.use('/api/admin/resumes', createResumesRouter({ JobSeekerModel: mockModel }));

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const noAuth = await fetch(`${baseUrl}/api/admin/resumes/match?skills=Sales`);
    assert.equal(noAuth.status, 401);

    const noPermToken = signToken({ _id: 'u1', email: 'reqonly@coretalents.in', role: 'telecaller', permissions: ['ct_requirement_manage'] });
    const denied = await fetch(`${baseUrl}/api/admin/resumes/match?skills=Sales`, {
      headers: { Authorization: `Bearer ${noPermToken}` },
    });
    assert.equal(denied.status, 403);

    const telecallerToken = signToken({ _id: 't1', email: 'telecaller@coretalents.in', role: 'telecaller' });
    const okRes = await fetch(
      `${baseUrl}/api/admin/resumes/match?skills=Sales,CRM,Tamil&experienceLevel=1-3%20years&location=Chennai&page=1&limit=10`,
      { headers: { Authorization: `Bearer ${telecallerToken}` } },
    );
    assert.equal(okRes.status, 200);
    const body = await okRes.json();

    assert.equal(body.results.length, 3);
    assert.deepEqual(
      body.results.map((r) => r.name),
      ['Karthik R', 'Meena V', 'Divya S'],
    );

    const top = body.results[0];
    assert.equal(top.phone, '9876500003');
    assert.equal(top.location, 'Chennai, Anna Nagar');
    assert.deepEqual(top.skills, ['Sales', 'CRM', 'Tamil']);
    assert.match(top.resumeUrl, /^\/api\/admin\/applications\/resume\?/);

    const url = new URL(`http://localhost${top.resumeUrl}`);
    const params = Object.fromEntries(url.searchParams.entries());
    assert.equal(verifySignedResumeParams(params), true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
