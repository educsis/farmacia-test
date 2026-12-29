import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const SCRYPT_KEY_LENGTH = 64;

export function hashPassword(password) {
	const salt = randomBytes(16).toString('hex');
	const derived = scryptSync(password, salt, SCRYPT_KEY_LENGTH).toString('hex');
	return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password, passwordHash) {
	if (typeof passwordHash !== 'string') return false;

	const [algorithm, salt, originalHex] = passwordHash.split('$');

	if (algorithm !== 'scrypt' || !salt || !originalHex) {
		return false;
	}

	const derived = scryptSync(password, salt, SCRYPT_KEY_LENGTH);
	const original = Buffer.from(originalHex, 'hex');

	if (original.length !== derived.length) {
		return false;
	}

	return timingSafeEqual(original, derived);
}
