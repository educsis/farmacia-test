import { fail } from '@sveltejs/kit';
import { requireRoles } from '#lib/server/guards';
import { AVAILABLE_THEMES, getTheme, setTheme } from '#lib/server/settings';

export function load({ locals }) {
	requireRoles(locals, ['superadmin']);

	return {
		theme: getTheme(),
		themes: AVAILABLE_THEMES
	};
}

export const actions = {
	default: async ({ request, locals }) => {
		requireRoles(locals, ['superadmin']);

		const data = await request.formData();
		const theme = String(data.get('theme') ?? '')
			.trim()
			.toLowerCase();

		if (!AVAILABLE_THEMES.includes(theme)) {
			return fail(400, {
				error: 'Tema inválido. Selecciona una opción permitida.',
				theme
			});
		}

		const applied = setTheme(theme);

		return {
			success: `Tema actualizado a ${applied}.`,
			theme: applied
		};
	}
};
