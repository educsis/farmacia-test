import { error, redirect } from '@sveltejs/kit';

export function requireAuth(locals) {
	if (!locals.user) {
		throw redirect(303, '/login');
	}

	return locals.user;
}

export function requireRoles(locals, roles) {
	const user = requireAuth(locals);

	if (!roles.includes(user.role)) {
		throw error(403, 'No autorizado');
	}

	return user;
}
