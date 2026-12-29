import { getTheme } from '#lib/server/settings';

export function load({ locals }) {
	return {
		user: locals.user ?? null,
		theme: getTheme()
	};
}
