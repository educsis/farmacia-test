import { fail } from '@sveltejs/kit';
import { db } from '#lib/server/db';
import { requireRoles } from '#lib/server/guards';

function parseNumber(value) {
	const n = Number(value);
	return Number.isFinite(n) ? n : null;
}

function parseInteger(value) {
	const n = Number(value);
	return Number.isInteger(n) ? n : null;
}

function normalizeBarcode(value) {
	return String(value ?? '')
		.trim()
		.replace(/\s+/g, '');
}

const DEMO_CATEGORIES = [
	{ name: 'Analgésicos', description: 'Control de dolor y fiebre' },
	{ name: 'Antigripales', description: 'Síntomas de gripe y resfriado' },
	{ name: 'Vitaminas', description: 'Suplementos vitamínicos' },
	{ name: 'Gastrointestinal', description: 'Molestias estomacales y digestivas' },
	{ name: 'Cuidado personal', description: 'Higiene y cuidado diario' }
];

const DEMO_PRODUCTS = [
	{
		category: 'Analgésicos',
		sku: 'ANL-001',
		barcode: '7501000000011',
		name: 'Paracetamol 500mg x 20 tabletas',
		description: 'Analgésico y antipirético',
		cost: 1.65,
		price: 2.5,
		stock: 120,
		minimum: 20
	},
	{
		category: 'Analgésicos',
		sku: 'ANL-002',
		barcode: '7501000000012',
		name: 'Ibuprofeno 400mg x 10 cápsulas',
		description: 'Antiinflamatorio y analgésico',
		cost: 2.1,
		price: 3.2,
		stock: 85,
		minimum: 15
	},
	{
		category: 'Antigripales',
		sku: 'AGR-001',
		barcode: '7501000000013',
		name: 'Antigripal Día y Noche x 16 cápsulas',
		description: 'Alivio de síntomas de gripe',
		cost: 3.35,
		price: 5.4,
		stock: 70,
		minimum: 12
	},
	{
		category: 'Vitaminas',
		sku: 'VIT-001',
		barcode: '7501000000014',
		name: 'Vitamina C 1000mg x 30 tabletas',
		description: 'Suplemento vitamínico diario',
		cost: 4.8,
		price: 7.5,
		stock: 55,
		minimum: 10
	},
	{
		category: 'Vitaminas',
		sku: 'VIT-002',
		barcode: '7501000000015',
		name: 'Multivitamínico Adulto x 60 cápsulas',
		description: 'Complejo vitamínico general',
		cost: 6.2,
		price: 9.9,
		stock: 40,
		minimum: 8
	},
	{
		category: 'Gastrointestinal',
		sku: 'GST-001',
		barcode: '7501000000016',
		name: 'Omeprazol 20mg x 14 cápsulas',
		description: 'Protector gástrico',
		cost: 2.8,
		price: 4.4,
		stock: 65,
		minimum: 12
	},
	{
		category: 'Gastrointestinal',
		sku: 'GST-002',
		barcode: '7501000000017',
		name: 'Sales de rehidratación oral x 4 sobres',
		description: 'Hidratación oral',
		cost: 1.25,
		price: 2.1,
		stock: 90,
		minimum: 20
	},
	{
		category: 'Cuidado personal',
		sku: 'CUI-001',
		barcode: '7501000000018',
		name: 'Alcohol gel 500ml',
		description: 'Higiene de manos',
		cost: 2.0,
		price: 3.5,
		stock: 75,
		minimum: 15
	},
	{
		category: 'Cuidado personal',
		sku: 'CUI-002',
		barcode: '7501000000019',
		name: 'Mascarillas quirúrgicas x 50 unidades',
		description: 'Uso médico general',
		cost: 3.7,
		price: 6.0,
		stock: 45,
		minimum: 10
	},
	{
		category: 'Analgésicos',
		sku: 'ANL-003',
		barcode: '7501000000020',
		name: 'Diclofenaco gel 60g',
		description: 'Alivio tópico muscular',
		cost: 3.15,
		price: 5.1,
		stock: 35,
		minimum: 8
	}
];

export function load({ locals }) {
	requireRoles(locals, ['superadmin']);

	const categories = db.prepare('SELECT id, name FROM categories ORDER BY name ASC').all();
	const products = db
		.prepare(
			`SELECT
				p.id,
				p.name,
				p.sku,
				p.barcode,
				p.description,
				p.cost_price,
				p.sale_price,
				p.stock,
				p.minimum_stock,
				p.is_active,
				p.updated_at,
				c.name AS category_name
			 FROM products p
			 LEFT JOIN categories c ON c.id = p.category_id
			 ORDER BY p.id DESC`
		)
		.all();

	return { categories, products };
}

export const actions = {
	create: async ({ request, locals }) => {
		requireRoles(locals, ['superadmin']);

		const data = await request.formData();
		const name = String(data.get('name') ?? '').trim();
		const sku = String(data.get('sku') ?? '').trim();
		const barcode = normalizeBarcode(data.get('barcode'));
		const description = String(data.get('description') ?? '').trim();
		const categoryIdRaw = String(data.get('category_id') ?? '').trim();
		const costPrice = parseNumber(data.get('cost_price'));
		const salePrice = parseNumber(data.get('sale_price'));
		const stock = parseInteger(data.get('stock'));
		const minimumStock = parseInteger(data.get('minimum_stock'));

		if (!name) {
			return fail(400, { error: 'El nombre del producto es requerido' });
		}

		if (costPrice === null || costPrice < 0 || salePrice === null || salePrice < 0) {
			return fail(400, { error: 'Costo y precio deben ser números válidos >= 0' });
		}

		if (stock === null || stock < 0 || minimumStock === null || minimumStock < 0) {
			return fail(400, { error: 'Stock y stock mínimo deben ser enteros >= 0' });
		}

		let categoryId = null;
		if (categoryIdRaw) {
			const parsedCategoryId = parseInteger(categoryIdRaw);
			if (!parsedCategoryId) {
				return fail(400, { error: 'Categoría inválida' });
			}

			const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(parsedCategoryId);
			if (!category) {
				return fail(400, { error: 'Categoría no encontrada' });
			}
			categoryId = parsedCategoryId;
		}

		try {
			db.prepare(
				`INSERT INTO products (
					category_id,
					sku,
					barcode,
					name,
					description,
					cost_price,
					sale_price,
					stock,
					minimum_stock,
					updated_at
				 )
				 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
			).run(
				categoryId,
				sku || null,
				barcode || null,
				name,
				description || null,
				costPrice,
				salePrice,
				stock,
				minimumStock
			);

			return { success: `Producto ${name} creado correctamente` };
		} catch (error) {
			if (String(error.message).includes('UNIQUE')) {
				return fail(400, { error: 'SKU o código de barras duplicado. Deben ser únicos' });
			}

			return fail(500, { error: 'No se pudo crear el producto' });
		}
	},

	adjustStock: async ({ request, locals }) => {
		requireRoles(locals, ['superadmin']);
		const data = await request.formData();
		const productId = parseInteger(data.get('product_id'));
		const delta = parseInteger(data.get('delta'));

		if (!productId || delta === null || delta === 0) {
			return fail(400, { error: 'Datos inválidos para ajustar stock' });
		}

		const product = db.prepare('SELECT id, name, stock FROM products WHERE id = ?').get(productId);
		if (!product) {
			return fail(404, { error: 'Producto no encontrado' });
		}

		const newStock = product.stock + delta;
		if (newStock < 0) {
			return fail(400, { error: `Stock insuficiente para ${product.name}` });
		}

		db.prepare("UPDATE products SET stock = ?, updated_at = datetime('now') WHERE id = ?").run(
			newStock,
			productId
		);

		return {
			success: `Stock de ${product.name} actualizado (${product.stock} → ${newStock})`
		};
	},

	toggleActive: async ({ request, locals }) => {
		requireRoles(locals, ['superadmin']);
		const data = await request.formData();
		const productId = parseInteger(data.get('product_id'));
		const currentActive = parseInteger(data.get('current_active'));

		if (!productId || currentActive === null) {
			return fail(400, { error: 'Producto inválido' });
		}

		const nextActive = currentActive === 1 ? 0 : 1;
		db.prepare("UPDATE products SET is_active = ?, updated_at = datetime('now') WHERE id = ?").run(
			nextActive,
			productId
		);

		return { success: 'Estado del producto actualizado' };
	},

	seedDemo: async ({ locals }) => {
		requireRoles(locals, ['superadmin']);

		try {
			const inserted = db.transaction(() => {
				const insertCategory = db.prepare(
					'INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)'
				);

				for (const category of DEMO_CATEGORIES) {
					insertCategory.run(category.name, category.description);
				}

				const categories = db.prepare('SELECT id, name FROM categories').all();
				const categoriesByName = new Map(categories.map((category) => [category.name, category.id]));

				const insertProduct = db.prepare(
					`INSERT OR IGNORE INTO products (
						category_id,
						sku,
						barcode,
						name,
						description,
						cost_price,
						sale_price,
						stock,
						minimum_stock,
						updated_at
					 )
					 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
				);

				let insertedCount = 0;

				for (const product of DEMO_PRODUCTS) {
					const categoryId = categoriesByName.get(product.category) ?? null;

					const result = insertProduct.run(
						categoryId,
						product.sku,
						product.barcode,
						product.name,
						product.description,
						product.cost,
						product.price,
						product.stock,
						product.minimum
					);

					insertedCount += result.changes;
				}

				return insertedCount;
			})();

			if (inserted === 0) {
				return { success: 'No se agregaron productos. El demo ya estaba cargado.' };
			}

			return { success: `Se cargaron ${inserted} productos ficticios de prueba.` };
		} catch {
			return fail(500, { error: 'No se pudieron cargar los productos demo' });
		}
	}
};
