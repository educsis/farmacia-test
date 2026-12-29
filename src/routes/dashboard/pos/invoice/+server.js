import { error } from '@sveltejs/kit';
import PDFDocument from 'pdfkit';
import { db } from '#lib/server/db';
import { requireRoles } from '#lib/server/guards';

function formatMoney(value) {
	return new Intl.NumberFormat('es-GT', {
		style: 'currency',
		currency: 'GTQ'
	}).format(Number(value ?? 0));
}

function toPdfBuffer(build) {
	return new Promise((resolve, reject) => {
		const doc = new PDFDocument({ size: 'A4', margin: 40 });
		const chunks = [];

		doc.on('data', (chunk) => chunks.push(chunk));
		doc.on('end', () => resolve(Buffer.concat(chunks)));
		doc.on('error', reject);

		build(doc);
		doc.end();
	});
}

async function buildInvoicePdf({ sale, items }) {
	return toPdfBuffer((doc) => {
		doc.fontSize(20).text('Farmacia');
		doc.fontSize(12).text(`Factura / Ticket #${sale.id}`);
		doc.moveDown(0.5);
		doc.fontSize(10).fillColor('#444').text(`Fecha: ${sale.created_at}`);
		doc.text(`Cajero: ${sale.cashier_name || sale.cashier_username}`);
		doc.text(`NIT cliente: ${sale.customer_nit}`);
		doc.fillColor('#000');
		doc.moveDown();

		doc.fontSize(11).text('Detalle', { underline: true });
		doc.moveDown(0.4);

		const tableTop = doc.y;
		const colProduct = 40;
		const colQty = 330;
		const colUnit = 390;
		const colSubtotal = 480;

		doc.fontSize(10).text('Producto', colProduct, tableTop);
		doc.text('Cant.', colQty, tableTop, { width: 45, align: 'right' });
		doc.text('Precio', colUnit, tableTop, { width: 75, align: 'right' });
		doc.text('Subtotal', colSubtotal, tableTop, { width: 75, align: 'right' });

		doc.moveTo(40, tableTop + 14).lineTo(555, tableTop + 14).stroke();

		let y = tableTop + 22;
		for (const item of items) {
			doc.fontSize(10).text(item.product_name, colProduct, y, { width: 270 });
			doc.text(String(item.quantity), colQty, y, { width: 45, align: 'right' });
			doc.text(formatMoney(item.unit_price), colUnit, y, { width: 75, align: 'right' });
			doc.text(formatMoney(item.line_total), colSubtotal, y, { width: 75, align: 'right' });
			y += 18;

			if (y > 740) {
				doc.addPage();
				y = 40;
			}
		}

		doc.moveDown(1.5);
		doc.moveTo(320, doc.y).lineTo(555, doc.y).stroke();
		doc.moveDown(0.5);

		doc.fontSize(11).text(`Total: ${formatMoney(sale.total_amount)}`, 320, doc.y, {
			width: 235,
			align: 'right'
		});
		doc.text(`Recibido: ${formatMoney(sale.paid_amount)}`, 320, doc.y, {
			width: 235,
			align: 'right'
		});
		doc.font('Helvetica-Bold').text(`Cambio: ${formatMoney(sale.change_amount)}`, 320, doc.y, {
			width: 235,
			align: 'right'
		});
		doc.font('Helvetica');

		doc.moveDown(1.2);
		doc.fontSize(9).fillColor('#555').text('Gracias por su compra.', { align: 'center' });
	});
}

export async function GET({ url, locals }) {
	const user = requireRoles(locals, ['superadmin', 'cashier']);
	const saleId = Number(url.searchParams.get('sale_id'));

	if (!Number.isInteger(saleId) || saleId <= 0) {
		throw error(400, 'ID de venta inválido');
	}

	const sale = db
		.prepare(
			`SELECT
				s.id,
				s.cashier_id,
				s.customer_nit,
				s.total_amount,
				s.paid_amount,
				s.change_amount,
				s.created_at,
				u.username AS cashier_username,
				u.full_name AS cashier_name
			 FROM sales s
			 INNER JOIN users u ON u.id = s.cashier_id
			 WHERE s.id = ?`
		)
		.get(saleId);

	if (!sale) {
		throw error(404, 'Venta no encontrada');
	}

	if (user.role === 'cashier' && sale.cashier_id !== user.id) {
		throw error(403, 'No autorizado para esta factura');
	}

	const items = db
		.prepare(
			`SELECT
				si.quantity,
				si.unit_price,
				si.line_total,
				p.name AS product_name
			 FROM sale_items si
			 INNER JOIN products p ON p.id = si.product_id
			 WHERE si.sale_id = ?
			 ORDER BY si.id ASC`
		)
		.all(saleId);

	const pdf = await buildInvoicePdf({ sale, items });

	return new Response(pdf, {
		headers: {
			'content-type': 'application/pdf',
			'content-disposition': `inline; filename="factura-${sale.id}.pdf"`,
			'cache-control': 'no-store'
		}
	});
}
