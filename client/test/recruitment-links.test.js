import test from 'node:test';
import assert from 'node:assert/strict';
import { signedResumeHref } from '../src/admin/recruitmentLinks.js';

const signed = '/api/admin/applications/resume?key=mock.pdf&exp=9999999999&sig=' + 'a'.repeat(64);

test('recruitment only renders the signed endpoint, supports same-origin and configured API origin', () => {
  assert.equal(signedResumeHref(signed), signed);
  assert.equal(signedResumeHref(signed, 'https://api.example.test/'), 'https://api.example.test' + signed);
});

test('raw links, external URLs, missing signatures and duplicate signed fields are rejected', () => {
  for (const value of ['/uploads/mock.pdf', 'https://example.test/mock.pdf', 'javascript:alert(1)',
    '//example.test' + signed, '/api/admin/applications/resume?key=mock.pdf', signed + '&key=other.pdf',
    signed + '#fragment', '']) assert.equal(signedResumeHref(value), '');
});
