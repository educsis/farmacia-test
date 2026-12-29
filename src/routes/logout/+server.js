import { redirect } from '@sveltejs/kit';
import {
	deleteSession,
	getSessionCookieDeleteOptions,
	SESSION_COOKIE_NAME
} from '#lib/server/auth';

export function POST({ cookies }) {
	const token = cookies.get(SESSION_COOKIE_NAME);

	if (token) {
		deleteSession(token);
	}

	cookies.delete(SESSION_COOKIE_NAME, getSessionCookieDeleteOptions());

	throw redirect(303, '/login');
}
