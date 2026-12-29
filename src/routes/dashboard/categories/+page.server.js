import { fail } from '@sveltejs/kit';
import { db } from '#lib/server/db';
import { requireRoles } from '#lib/server/guards';

export function load({ locals }) {
	requireRoles(locals, ['superadmin']);

	const categories = db
		.prepare(
			`SELECT
				c.id,
				c.name,
				c.description,
				c.created_at,
				COUNT(p.id) AS products_count
			 FROM categories c
			 LEFT JOIN products p ON p.category_id = c.id
			 GROUP BY c.id
			 ORDER BY c.name ASC`
		)
		.all();

	return { categories };
}

export const actions = {
	create: async ({ request, locals }) => {
		requireRoles(locals, ['superadmin']);

		const data = await request.formData();
		const name = String(data.get('name') ?? '').trim();
		const description = String(data.get('description') ?? '').trim();

		if (!name) {
			return fail(400, { error: 'El nombre de la categoría es requerido' });
		}

		try {
			db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)').run(
				name,
				description || null
			);

			return { success: `Categoría ${name} creada correctamente` };
		} catch (error) {
			if (String(error.message).includes('UNIQUE')) {
				return fail(400, { error: 'Ya existe una categoría con ese nombre' });
			}

			return fail(500, { error: 'No se pudo crear la categoría' });
		}
	}
};
