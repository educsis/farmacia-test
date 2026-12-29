import { fail, redirect } from '@sveltejs/kit';
import {
	authenticateUser,
	createSession,
	getSessionCookieOptions,
	SESSION_COOKIE_NAME
} from '#lib/server/auth';

export function load({ locals }) {
	if (locals.user) {
		throw redirect(303, '/dashboard');
	}
}

export const actions = {
	default: async ({ request, cookies }) => {
		const data = await request.formData();
		const username = String(data.get('username') ?? '').trim();
		const password = String(data.get('password') ?? '');

		if (!username || !password) {
			return fail(400, {
				error: 'Usuario y contraseña son requeridos',
				username
			});
		}

		const user = authenticateUser(username, password);

		if (!user) {
			return fail(401, {
				error: 'Credenciales inválidas o usuario inactivo',
				username
			});
		}

		const session = createSession(user.id);
		cookies.set(SESSION_COOKIE_NAME, session.token, getSessionCookieOptions());

		throw redirect(303, '/dashboard');
	}
};
