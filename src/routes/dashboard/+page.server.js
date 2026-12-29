import { redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db';
import { requireAuth } from '#lib/server/guards';

export function load({ locals }) {
	const user = requireAuth(locals);

	if (user.role === 'cashier') {
		throw redirect(303, '/dashboard/pos');
	}

	const summary = db
		.prepare(`
			SELECT
				(SELECT COUNT(*) FROM products WHERE is_active = 1) AS activeProducts,
				(SELECT COUNT(*) FROM categories) AS categories,
				(SELECT COUNT(*) FROM users WHERE is_active = 1) AS activeUsers,
				(SELECT COALESCE(SUM(stock), 0) FROM products WHERE is_active = 1) AS stockUnits,
				(SELECT COUNT(*) FROM sales WHERE date(created_at) = date('now')) AS todayTickets,
				(SELECT COALESCE(SUM(total_amount), 0) FROM sales WHERE date(created_at) = date('now')) AS todaySales
		`)
		.get();

	const lowStockProducts = db
		.prepare(
			`SELECT id, name, stock, minimum_stock
			 FROM products
			 WHERE is_active = 1
				AND stock <= minimum_stock
			 ORDER BY stock ASC, name ASC
			 LIMIT 8`
		)
		.all();

	const recentSales = db
		.prepare(
			`SELECT
				s.id,
				s.created_at,
				s.total_amount,
				u.username AS cashier_username,
				u.full_name AS cashier_name
			 FROM sales s
			 INNER JOIN users u ON u.id = s.cashier_id
			 ORDER BY s.id DESC
			 LIMIT 8`
		)
		.all();

	const dailySales = db
		.prepare(
			`WITH RECURSIVE days(day) AS (
				SELECT date('now', '-13 day')
				UNION ALL
				SELECT date(day, '+1 day')
				FROM days
				WHERE day < date('now')
			)
			SELECT
				days.day,
				COALESCE(SUM(s.total_amount), 0) AS total,
				COALESCE(SUM(s.total_amount - s.total_cost), 0) AS profit,
				COUNT(s.id) AS tickets
			FROM days
			LEFT JOIN sales s ON date(s.created_at) = days.day
			GROUP BY days.day
			ORDER BY days.day ASC`
		)
		.all();

	const categoryPerformance = db
		.prepare(
			`SELECT
				COALESCE(c.name, 'Sin categoría') AS category,
				COALESCE(SUM(si.line_total), 0) AS revenue,
				COALESCE(SUM(si.line_total - si.line_cost), 0) AS profit,
				COALESCE(SUM(si.quantity), 0) AS units
			FROM sale_items si
			INNER JOIN sales s ON s.id = si.sale_id
			INNER JOIN products p ON p.id = si.product_id
			LEFT JOIN categories c ON c.id = p.category_id
			WHERE date(s.created_at) BETWEEN date('now', '-29 day') AND date('now')
			GROUP BY c.id, c.name
			ORDER BY revenue DESC
			LIMIT 5`
		)
		.all();

	return {
		user,
		summary,
		lowStockProducts,
		recentSales,
		dailySales,
		categoryPerformance
	};
}
