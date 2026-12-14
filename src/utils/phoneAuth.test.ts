import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapFirebaseAuthError,
  mergeStudyProgress,
  normalizePhoneNumber,
  sanitizeStudyProgressForCloud,
  validateAuthForm,
} from './phoneAuth';
import { INITIAL_PROGRESS } from './quizEngine';

test('normalizePhoneNumber maps Bangladeshi local and international formats identically', () => {
  const a = normalizePhoneNumber('01712345678');
  const b = normalizePhoneNumber('+880 1712-345678');
  const c = normalizePhoneNumber('008801712345678');
  assert.ok(a && b && c);
  assert.equal(a.canonicalDigits, '8801712345678');
  assert.equal(b.canonicalDigits, '8801712345678');
  assert.equal(c.canonicalDigits, '8801712345678');
  assert.equal(a.syntheticEmail, '8801712345678@phone.medigk.app');
  assert.equal(b.syntheticEmail, a.syntheticEmail);
});

test('normalizePhoneNumber rejects invalid or short numbers', () => {
  assert.equal(normalizePhoneNumber(''), null);
  assert.equal(normalizePhoneNumber('12345'), null);
  assert.equal(normalizePhoneNumber('123456789012345678'), null);
});

test('validateAuthForm checks password length and confirmation match', () => {
  const badPhone = validateAuthForm({
    mode: 'login',
    phone: '123',
    password: 'secret12',
  });
  assert.equal(badPhone.ok, false);

  const shortPass = validateAuthForm({
    mode: 'login',
    phone: '01712345678',
    password: '123',
  });
  assert.equal(shortPass.ok, false);

  const mismatch = validateAuthForm({
    mode: 'register',
    phone: '01712345678',
    password: 'secret12',
    confirmPassword: 'different',
  });
  assert.equal(mismatch.ok, false);

  const valid = validateAuthForm({
    mode: 'register',
    phone: '01712345678',
    password: 'secret12',
    confirmPassword: 'secret12',
    displayName: 'Rahim',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.normalized.displayPhone, '+8801712345678');
    assert.equal(valid.displayName, 'Rahim');
  }
});

test('mapFirebaseAuthError returns readable messages for auth codes', () => {
  assert.match(mapFirebaseAuthError({ code: 'auth/wrong-password' }), /Incorrect phone number or password/);
  assert.match(mapFirebaseAuthError({ code: 'auth/operation-not-allowed' }), /Email\/Password provider/);
});

test('mergeStudyProgress combines cloud and local records without dropping stats or activity', () => {
  const cloud = sanitizeStudyProgressForCloud({
    ...INITIAL_PROGRESS,
    bookmarkIds: ['q1'],
    studyActivityByDate: { '2026-12-13': 5 },
  });
  const local = sanitizeStudyProgressForCloud({
    ...INITIAL_PROGRESS,
    bookmarkIds: ['q2'],
    studyActivityByDate: { '2026-12-13': 8, '2026-12-14': 3 },
  });

  const merged = mergeStudyProgress(cloud, local);
  assert.deepEqual(merged.bookmarkIds, ['q1', 'q2']);
  assert.equal(merged.studyActivityByDate['2026-12-13'], 8);
  assert.equal(merged.studyActivityByDate['2026-12-14'], 3);
});
