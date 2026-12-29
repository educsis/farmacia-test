import { requireAuth } from '#lib/server/guards';

export function load({ locals }) {
	const user = requireAuth(locals);

	return { user };
}
