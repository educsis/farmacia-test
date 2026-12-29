import { fail } from '@sveltejs/kit';
import { db } from '#lib/server/db';
import { requireRoles } from '#lib/server/guards';

function parseInteger(value) {
	const n = Number(value);
	return Number.isInteger(n) ? n : null;
}

function parseMoney(value) {
	const n = Number(value);
	return Number.isFinite(n) ? Number(n.toFixed(2)) : null;
}

function roundMoney(value) {
	return Number(value.toFixed(2));
}

function normalizeNit(value) {
	return String(value ?? '').trim().toUpperCase();
}

function isValidNit(value) {
	return value === 'CF' || /^\d{9}$/.test(value);
}

function parseItems(rawItems) {
	try {
		const parsed = JSON.parse(String(rawItems ?? '[]'));
		if (!Array.isArray(parsed) || parsed.length === 0) return null;

		const grouped = new Map();

		for (const item of parsed) {
			const productId = parseInteger(item?.productId);
			const quantity = parseInteger(item?.quantity);

			if (!productId || !quantity || quantity <= 0) {
				return null;
			}

			grouped.set(productId, (grouped.get(productId) ?? 0) + quantity);
		}

		return [...grouped.entries()].map(([productId, quantity]) => ({ productId, quantity }));
	} catch {
		return null;
	}
}

const createSale = db.transaction(({ items, cashierId, customerNit, paidAmount }) => {
	const lines = [];
	let totalAmount = 0;
	let totalCost = 0;
	let totalItems = 0;

	for (const item of items) {
		const product = db
			.prepare(
				`SELECT id, name, stock, sale_price, cost_price
				 FROM products
				 WHERE id = ? AND is_active = 1`
			)
			.get(item.productId);

		if (!product) {
			throw new Error('Uno de los productos no está disponible para venta');
		}

		if (product.stock < item.quantity) {
			throw new Error(`Stock insuficiente para ${product.name}`);
		}

		const lineTotal = roundMoney(product.sale_price * item.quantity);
		const lineCost = roundMoney(product.cost_price * item.quantity);

		lines.push({
			productId: product.id,
			productName: product.name,
			quantity: item.quantity,
			unitPrice: product.sale_price,
			unitCost: product.cost_price,
			lineTotal,
			lineCost
		});

		totalAmount = roundMoney(totalAmount + lineTotal);
		totalCost = roundMoney(totalCost + lineCost);
		totalItems += item.quantity;
	}

	if (paidAmount < totalAmount) {
		throw new Error('El monto recibido es menor que el total de la venta');
	}

	const changeAmount = roundMoney(paidAmount - totalAmount);

	const sale = db
		.prepare(
			`INSERT INTO sales (
				cashier_id,
				customer_nit,
				total_amount,
				total_cost,
				paid_amount,
				change_amount
			 )
			 VALUES (?, ?, ?, ?, ?, ?)`
		)
		.run(cashierId, customerNit, totalAmount, totalCost, paidAmount, changeAmount);

	const saleId = Number(sale.lastInsertRowid);

	const insertSaleItem = db.prepare(
		`INSERT INTO sale_items (
			sale_id,
			product_id,
			quantity,
			unit_price,
			unit_cost,
			line_total,
			line_cost
		 )
		 VALUES (?, ?, ?, ?, ?, ?, ?)`
	);

	const updateStock = db.prepare(
		"UPDATE products SET stock = stock - ?, updated_at = datetime('now') WHERE id = ?"
	);

	for (const line of lines) {
		insertSaleItem.run(
			saleId,
			line.productId,
			line.quantity,
			line.unitPrice,
			line.unitCost,
			line.lineTotal,
			line.lineCost
		);

		updateStock.run(line.quantity, line.productId);
	}

	return {
		saleId,
		totalAmount,
		changeAmount,
		customerNit,
		totalItems,
		linesCount: lines.length
	};
});

export function load({ locals }) {
	requireRoles(locals, ['superadmin', 'cashier']);

	const products = db
		.prepare(
			`SELECT id, name, sku, barcode, stock, sale_price
			 FROM products
			 WHERE is_active = 1
			 	AND stock > 0
			 ORDER BY name ASC`
		)
		.all();

	return { products };
}

export const actions = {
	charge: async ({ request, locals }) => {
		const user = requireRoles(locals, ['superadmin', 'cashier']);
		const data = await request.formData();
		const items = parseItems(data.get('items_json'));
		const customerNit = normalizeNit(data.get('customer_nit'));
		const paidAmount = parseMoney(data.get('paid_amount'));

		if (!items) {
			return fail(400, { error: 'Carrito inválido. Agrega al menos un producto con cantidad válida.' });
		}

		if (!isValidNit(customerNit)) {
			return fail(400, { error: 'NIT inválido. Debe ser CF o 9 dígitos.' });
		}

		if (paidAmount === null || paidAmount <= 0) {
			return fail(400, { error: 'Monto recibido inválido.' });
		}

		try {
			const result = createSale({
				items,
				cashierId: user.id,
				customerNit,
				paidAmount
			});

			return {
				success: `Venta registrada. Ticket #${result.saleId} (${result.linesCount} productos / ${result.totalItems} unidades).`,
				total: result.totalAmount,
				change: result.changeAmount,
				nit: result.customerNit,
				saleId: result.saleId
			};
		} catch (error) {
			return fail(400, { error: error.message || 'No se pudo registrar la venta' });
		}
	}
};
