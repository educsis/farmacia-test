import { fail } from '@sveltejs/kit';
import { countActiveSuperAdmins, createUser, setUserStatus } from '#lib/server/auth';
import { db } from '#lib/server/db';
import { requireRoles } from '#lib/server/guards';

export function load({ locals }) {
	requireRoles(locals, ['superadmin']);

	const users = db
		.prepare(
			`SELECT id, username, full_name, role, is_active, created_at
			 FROM users
			 ORDER BY id DESC`
		)
		.all();

	return { users };
}

export const actions = {
	create: async ({ request, locals }) => {
		requireRoles(locals, ['superadmin']);

		const data = await request.formData();
		const username = String(data.get('username') ?? '').trim();
		const fullName = String(data.get('full_name') ?? '').trim();
		const password = String(data.get('password') ?? '');
		const role = String(data.get('role') ?? 'cashier');

		if (!username || !password) {
			return fail(400, {
				error: 'Usuario y contraseña son requeridos'
			});
		}

		if (password.length < 6) {
			return fail(400, {
				error: 'La contraseña debe tener al menos 6 caracteres'
			});
		}

		if (!['cashier', 'superadmin'].includes(role)) {
			return fail(400, {
				error: 'Rol inválido'
			});
		}

		try {
			createUser({ username, fullName, password, role });
			return {
				success: `Usuario ${username.toLowerCase()} creado correctamente`
			};
		} catch (error) {
			if (String(error.message).includes('UNIQUE')) {
				return fail(400, { error: 'El usuario ya existe' });
			}

			return fail(500, { error: 'No se pudo crear el usuario' });
		}
	},

	toggleStatus: async ({ request, locals }) => {
		const currentUser = requireRoles(locals, ['superadmin']);
		const data = await request.formData();
		const userId = Number(data.get('user_id'));
		const currentActive = Number(data.get('current_active')) === 1;

		if (!Number.isInteger(userId)) {
			return fail(400, { error: 'Usuario inválido' });
		}

		const target = db
			.prepare('SELECT id, role, username, is_active FROM users WHERE id = ?')
			.get(userId);

		if (!target) {
			return fail(404, { error: 'Usuario no encontrado' });
		}

		const nextActive = currentActive ? 0 : 1;

		if (target.id === currentUser.id && nextActive === 0) {
			return fail(400, { error: 'No puedes desactivarte a ti mismo' });
		}

		if (target.role === 'superadmin' && nextActive === 0 && countActiveSuperAdmins() <= 1) {
			return fail(400, { error: 'Debe existir al menos un super admin activo' });
		}

		setUserStatus(userId, Boolean(nextActive));

		return {
			success: `Estado de usuario ${target.username} actualizado`
		};
	}
};
