import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { hashPassword } from '#lib/server/security';

const DB_PATH = resolve('data', 'farmacia.sqlite');

mkdirSync(dirname(DB_PATH), { recursive: true });

/** @type {import('better-sqlite3').Database | undefined} */
let db = globalThis.__farmaciaDb;

if (!db) {
	db = new Database(DB_PATH);
	db.pragma('journal_mode = WAL');
	db.pragma('foreign_keys = ON');
	globalThis.__farmaciaDb = db;
}

function hasColumn(tableName, columnName) {
	const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
	return columns.some((column) => column.name === columnName);
}

function ensureProductBarcodeColumn() {
	if (!hasColumn('products', 'barcode')) {
		db.exec('ALTER TABLE products ADD COLUMN barcode TEXT');
	}
}

function ensureSalesInvoiceColumns() {
	if (!hasColumn('sales', 'customer_nit')) {
		db.exec("ALTER TABLE sales ADD COLUMN customer_nit TEXT NOT NULL DEFAULT 'CF'");
	}

	if (!hasColumn('sales', 'paid_amount')) {
		db.exec('ALTER TABLE sales ADD COLUMN paid_amount REAL NOT NULL DEFAULT 0');
	}

	if (!hasColumn('sales', 'change_amount')) {
		db.exec('ALTER TABLE sales ADD COLUMN change_amount REAL NOT NULL DEFAULT 0');
	}
}

function seedDemoProductsIfEmpty() {
	const count = db.prepare('SELECT COUNT(*) AS count FROM products').get().count;
	if (count > 0) return;

	const demoCategories = [
		{ name: 'Analgésicos', description: 'Control de dolor y fiebre' },
		{ name: 'Antigripales', description: 'Síntomas de gripe y resfriado' },
		{ name: 'Vitaminas', description: 'Suplementos vitamínicos' },
		{ name: 'Gastrointestinal', description: 'Molestias estomacales y digestivas' },
		{ name: 'Cuidado personal', description: 'Higiene y cuidado diario' }
	];

	const insertCategory = db.prepare(
		'INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)' 
	);

	for (const category of demoCategories) {
		insertCategory.run(category.name, category.description);
	}

	const categories = db.prepare('SELECT id, name FROM categories').all();
	const categoriesByName = new Map(categories.map((category) => [category.name, category.id]));

	const demoProducts = [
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

	for (const product of demoProducts) {
		const categoryId = categoriesByName.get(product.category) ?? null;

		insertProduct.run(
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
	}
}

if (!globalThis.__farmaciaDbInitialized) {
	db.exec(`
		CREATE TABLE IF NOT EXISTS users (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			username TEXT NOT NULL UNIQUE,
			full_name TEXT,
			password_hash TEXT NOT NULL,
			role TEXT NOT NULL CHECK (role IN ('superadmin', 'cashier')),
			is_active INTEGER NOT NULL DEFAULT 1,
			created_at TEXT NOT NULL DEFAULT (datetime('now'))
		);

		CREATE TABLE IF NOT EXISTS sessions (
			token TEXT PRIMARY KEY,
			user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			expires_at INTEGER NOT NULL,
			created_at TEXT NOT NULL DEFAULT (datetime('now'))
		);

		CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
		CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

		CREATE TABLE IF NOT EXISTS categories (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			name TEXT NOT NULL UNIQUE,
			description TEXT,
			created_at TEXT NOT NULL DEFAULT (datetime('now'))
		);

		CREATE TABLE IF NOT EXISTS products (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
			sku TEXT UNIQUE,
			barcode TEXT,
			name TEXT NOT NULL,
			description TEXT,
			cost_price REAL NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
			sale_price REAL NOT NULL DEFAULT 0 CHECK (sale_price >= 0),
			stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
			minimum_stock INTEGER NOT NULL DEFAULT 0 CHECK (minimum_stock >= 0),
			is_active INTEGER NOT NULL DEFAULT 1,
			created_at TEXT NOT NULL DEFAULT (datetime('now')),
			updated_at TEXT NOT NULL DEFAULT (datetime('now'))
		);

		CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
		CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);

		CREATE TABLE IF NOT EXISTS sales (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			cashier_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
			customer_nit TEXT NOT NULL DEFAULT 'CF',
			total_amount REAL NOT NULL CHECK (total_amount >= 0),
			total_cost REAL NOT NULL CHECK (total_cost >= 0),
			paid_amount REAL NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
			change_amount REAL NOT NULL DEFAULT 0 CHECK (change_amount >= 0),
			created_at TEXT NOT NULL DEFAULT (datetime('now'))
		);

		CREATE INDEX IF NOT EXISTS idx_sales_cashier_id ON sales(cashier_id);
		CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);

		CREATE TABLE IF NOT EXISTS sale_items (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
			product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
			quantity INTEGER NOT NULL CHECK (quantity > 0),
			unit_price REAL NOT NULL CHECK (unit_price >= 0),
			unit_cost REAL NOT NULL CHECK (unit_cost >= 0),
			line_total REAL NOT NULL CHECK (line_total >= 0),
			line_cost REAL NOT NULL CHECK (line_cost >= 0)
		);

		CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);
		CREATE INDEX IF NOT EXISTS idx_sale_items_product_id ON sale_items(product_id);

		CREATE TABLE IF NOT EXISTS app_settings (
			key TEXT PRIMARY KEY,
			value TEXT NOT NULL
		);
	`);

	ensureProductBarcodeColumn();
	ensureSalesInvoiceColumns();
	db.exec(`
		CREATE UNIQUE INDEX IF NOT EXISTS idx_products_barcode_unique
			ON products(barcode)
			WHERE barcode IS NOT NULL AND barcode <> '';
	`);

	const superAdminCount = db
		.prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'superadmin'")
		.get().count;

	if (superAdminCount === 0) {
		const adminUsername = process.env.ADMIN_USERNAME?.trim() || 'admin';
		const adminPassword = process.env.ADMIN_PASSWORD?.trim() || 'admin123';
		const adminName = process.env.ADMIN_FULL_NAME?.trim() || 'Super Admin';

		db.prepare(
			`INSERT INTO users (username, full_name, password_hash, role)
			 VALUES (?, ?, ?, 'superadmin')`
		).run(adminUsername, adminName, hashPassword(adminPassword));

		console.warn(
			`[farmacia] Super admin creado automáticamente. Usuario: ${adminUsername} / Password: ${adminPassword}`
		);
	}

	db.prepare("INSERT OR IGNORE INTO app_settings (key, value) VALUES ('theme', 'teal')").run();

	seedDemoProductsIfEmpty();

	globalThis.__farmaciaDbInitialized = true;
}

export { db, DB_PATH };
