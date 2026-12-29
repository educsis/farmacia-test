import { randomBytes } from 'node:crypto';
import { db } from '#lib/server/db';
import { hashPassword, verifyPassword } from '#lib/server/security';

const SESSION_DURATION_MS = 1000 * 60 * 60 * 12; // 12 horas
const SESSION_COOKIE_NAME = 'farmacia_session';

export { SESSION_COOKIE_NAME };

export function getSessionCookieDeleteOptions() {
	return {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production'
	};
}

export function getSessionCookieOptions() {
	return {
		...getSessionCookieDeleteOptions(),
		maxAge: Math.floor(SESSION_DURATION_MS / 1000)
	};
}

function mapUser(row) {
	return {
		id: row.id,
		username: row.username,
		fullName: row.full_name,
		role: row.role,
		isActive: Boolean(row.is_active),
		createdAt: row.created_at
	};
}

export function createUser({ username, fullName, password, role = 'cashier' }) {
	const normalizedUsername = username.trim().toLowerCase();
	const normalizedRole = role === 'superadmin' ? 'superadmin' : 'cashier';
	const passwordHash = hashPassword(password);

	const result = db
		.prepare(
			`INSERT INTO users (username, full_name, password_hash, role)
			 VALUES (?, ?, ?, ?)`
		)
		.run(normalizedUsername, fullName?.trim() || null, passwordHash, normalizedRole);

	return db
		.prepare('SELECT * FROM users WHERE id = ?')
		.get(result.lastInsertRowid);
}

export function setUserStatus(userId, isActive) {
	db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(isActive ? 1 : 0, userId);
}

export function countActiveSuperAdmins() {
	return db
		.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'superadmin' AND is_active = 1")
		.get().count;
}

export function authenticateUser(username, password) {
	const user = db
		.prepare('SELECT * FROM users WHERE username = ? AND is_active = 1')
		.get(username.trim().toLowerCase());

	if (!user) return null;

	if (!verifyPassword(password, user.password_hash)) {
		return null;
	}

	return mapUser(user);
}

export function createSession(userId) {
	const token = randomBytes(32).toString('hex');
	const expiresAt = Date.now() + SESSION_DURATION_MS;

	db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
		token,
		userId,
		expiresAt
	);

	return { token, expiresAt };
}

export function deleteSession(token) {
	if (!token) return;
	db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function getSessionUser(token) {
	if (!token) return null;

	const row = db
		.prepare(
			`SELECT
				s.token,
				s.expires_at,
				u.id,
				u.username,
				u.full_name,
				u.role,
				u.is_active,
				u.created_at
			 FROM sessions s
			 INNER JOIN users u ON u.id = s.user_id
			 WHERE s.token = ?`
		)
		.get(token);

	if (!row) return null;

	if (!row.is_active || row.expires_at <= Date.now()) {
		deleteSession(token);
		return null;
	}

	return {
		token: row.token,
		user: mapUser(row)
	};
}

export function cleanupExpiredSessions() {
	db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
}
