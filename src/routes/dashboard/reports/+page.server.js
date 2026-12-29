import { db } from '#lib/server/db';
import { requireRoles } from '#lib/server/guards';

function isDate(value) {
	return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function getDefaultRange() {
	const end = new Date();
	const start = new Date();
	start.setDate(end.getDate() - 29);

	const toISODate = (date) => date.toISOString().slice(0, 10);

	return {
		startDate: toISODate(start),
		endDate: toISODate(end)
	};
}

export function load({ locals, url }) {
	requireRoles(locals, ['superadmin']);

	const defaults = getDefaultRange();
	const startDate = isDate(url.searchParams.get('start') || '')
		? String(url.searchParams.get('start'))
		: defaults.startDate;
	const endDate = isDate(url.searchParams.get('end') || '')
		? String(url.searchParams.get('end'))
		: defaults.endDate;

	const summary = db
		.prepare(
			`SELECT
				COUNT(*) AS tickets,
				COALESCE(SUM(total_amount), 0) AS revenue,
				COALESCE(SUM(total_cost), 0) AS cost
			 FROM sales
			 WHERE date(created_at) BETWEEN date(?) AND date(?)`
		)
		.get(startDate, endDate);

	const topProducts = db
		.prepare(
			`SELECT
				p.name,
				SUM(si.quantity) AS quantity_sold,
				SUM(si.line_total) AS revenue,
				SUM(si.line_cost) AS cost,
				SUM(si.line_total - si.line_cost) AS profit
			 FROM sale_items si
			 INNER JOIN products p ON p.id = si.product_id
			 INNER JOIN sales s ON s.id = si.sale_id
			 WHERE date(s.created_at) BETWEEN date(?) AND date(?)
			 GROUP BY p.id
			 ORDER BY quantity_sold DESC, revenue DESC
			 LIMIT 15`
		)
		.all(startDate, endDate);

	const sales = db
		.prepare(
			`SELECT
				s.id,
				s.created_at,
				s.total_amount,
				s.total_cost,
				(s.total_amount - s.total_cost) AS profit,
				u.username AS cashier_username,
				u.full_name AS cashier_name
			 FROM sales s
			 INNER JOIN users u ON u.id = s.cashier_id
			 WHERE date(s.created_at) BETWEEN date(?) AND date(?)
			 ORDER BY s.id DESC
			 LIMIT 100`
		)
		.all(startDate, endDate);

	return {
		filters: { startDate, endDate },
		summary: {
			tickets: summary.tickets,
			revenue: summary.revenue,
			cost: summary.cost,
			profit: Number((summary.revenue - summary.cost).toFixed(2))
		},
		topProducts,
		sales
	};
}
