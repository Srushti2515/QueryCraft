import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import pool from '../config/db.js';

const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const userIds = [];
let server;

const api = async (baseUrl, path, token, options = {}) => {
  const response = await fetch(`${baseUrl}/api${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  return { status: response.status, body: await response.json() };
};

try {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required for this integration check.');

  const password = 'QueryCraftProfileTest123!';
  const passwordHash = await bcrypt.hash(password, 4);
  const initialEmail = `profile-update-${suffix}@example.invalid`;
  const secondEmail = `profile-other-${suffix}@example.invalid`;
  const updatedEmail = `profile-saved-${suffix}@example.invalid`;
  const firstUser = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, bio)
     VALUES ('Profile Test User', $1, $2, 'Initial bio') RETURNING id`,
    [initialEmail, passwordHash]
  );
  userIds.push(firstUser.rows[0].id);
  const secondUser = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, bio)
     VALUES ('Other Profile User', $1, $2, 'Private bio') RETURNING id`,
    [secondEmail, passwordHash]
  );
  userIds.push(secondUser.rows[0].id);

  const [userId, otherUserId] = userIds;
  const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '15m' });
  const refreshedToken = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '15m' });
  const otherToken = jwt.sign({ userId: otherUserId }, process.env.JWT_SECRET, { expiresIn: '15m' });

  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const unauthenticated = await api(baseUrl, '/auth/me', null, {
    method: 'PATCH',
    body: JSON.stringify({ fullName: 'Unauthorized edit' }),
  });
  assert.equal(unauthenticated.status, 401, 'Profile updates must require authentication.');

  const initialProfile = await api(baseUrl, '/auth/me', token);
  assert.equal(initialProfile.status, 200, initialProfile.body.message);
  assert.deepEqual(
    [initialProfile.body.user.fullName, initialProfile.body.user.email, initialProfile.body.user.bio],
    ['Profile Test User', initialEmail, 'Initial bio']
  );
  assert.equal(Object.hasOwn(initialProfile.body.user, 'password'), false);
  assert.equal(Object.hasOwn(initialProfile.body.user, 'passwordHash'), false);

  const updatedProfile = await api(baseUrl, '/auth/me', token, {
    method: 'PATCH',
    body: JSON.stringify({
      userId: otherUserId,
      fullName: 'Updated Profile User',
      email: updatedEmail,
      bio: 'Saved profile biography',
    }),
  });
  assert.equal(updatedProfile.status, 200, updatedProfile.body.message);
  assert.deepEqual(
    [updatedProfile.body.user.fullName, updatedProfile.body.user.email, updatedProfile.body.user.bio],
    ['Updated Profile User', updatedEmail, 'Saved profile biography']
  );
  assert.equal(Object.hasOwn(updatedProfile.body.user, 'passwordHash'), false);

  const databaseRows = await pool.query(
    `SELECT id, full_name, email, bio
     FROM users WHERE id = ANY($1::BIGINT[]) ORDER BY id`,
    [userIds]
  );
  assert.deepEqual(databaseRows.rows.map((row) => [row.full_name, row.email, row.bio]), [
    ['Updated Profile User', updatedEmail, 'Saved profile biography'],
    ['Other Profile User', secondEmail, 'Private bio'],
  ], 'Only the authenticated user’s profile row should be updated.');

  const refreshedProfile = await api(baseUrl, '/auth/me', refreshedToken);
  assert.equal(refreshedProfile.body.user.fullName, 'Updated Profile User', 'The authenticated profile GET returns persisted values after refresh.');
  assert.equal(refreshedProfile.body.user.email, updatedEmail);
  assert.equal(refreshedProfile.body.user.bio, 'Saved profile biography');

  const duplicateEmail = await api(baseUrl, '/auth/me', token, {
    method: 'PATCH',
    body: JSON.stringify({ email: secondEmail }),
  });
  assert.equal(duplicateEmail.status, 409, 'An email already owned by another user must be rejected.');
  const invalidProfile = await api(baseUrl, '/auth/me', token, {
    method: 'PATCH',
    body: JSON.stringify({ fullName: '   ' }),
  });
  assert.equal(invalidProfile.status, 400, 'Invalid profile fields must not be persisted.');

  const login = await api(baseUrl, '/auth/login', null, {
    method: 'POST',
    body: JSON.stringify({ email: updatedEmail, password }),
  });
  assert.equal(login.status, 200, login.body.message);
  assert.equal(login.body.user.fullName, 'Updated Profile User');
  assert.equal(login.body.user.email, updatedEmail);
  const profileAfterLogin = await api(baseUrl, '/auth/me', login.body.token);
  assert.equal(profileAfterLogin.body.user.bio, 'Saved profile biography', 'Saved profile details remain after logging in again.');

  const otherProfile = await api(baseUrl, '/auth/me', otherToken);
  assert.deepEqual(
    [otherProfile.body.user.fullName, otherProfile.body.user.email, otherProfile.body.user.bio],
    ['Other Profile User', secondEmail, 'Private bio'],
    'Another account must continue to see only its own profile data.'
  );

  console.log('Profile update integration checks passed: authenticated update, PostgreSQL persistence, refresh, re-login with the new email, unique-email validation, sensitive-field exclusion, and account isolation.');
} catch (error) {
  console.error('Profile update integration check failed:', error.stack || error.code || error.message);
  process.exitCode = 1;
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  for (const userId of userIds) await pool.query('DELETE FROM users WHERE id = $1', [userId]).catch(() => {});
  await pool.end();
}
