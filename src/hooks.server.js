import {
	cleanupExpiredSessions,
	getSessionCookieDeleteOptions,
	getSessionUser,
	SESSION_COOKIE_NAME
} from '#lib/server/auth';

let lastCleanupAt = 0;

export async function handle({ event, resolve }) {
	const sessionToken = event.cookies.get(SESSION_COOKIE_NAME);

	if (sessionToken) {
		const session = getSessionUser(sessionToken);

		if (session) {
			event.locals.user = session.user;
		} else {
			event.locals.user = null;
			event.cookies.delete(SESSION_COOKIE_NAME, getSessionCookieDeleteOptions());
		}
	} else {
		event.locals.user = null;
	}

	if (Date.now() - lastCleanupAt > 1000 * 60 * 30) {
		cleanupExpiredSessions();
		lastCleanupAt = Date.now();
	}

	return resolve(event);
}
