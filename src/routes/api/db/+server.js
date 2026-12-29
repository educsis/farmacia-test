import { json } from '@sveltejs/kit';
import { db, DB_PATH } from '#lib/server/db';

export function GET() {
	const row = db.prepare("SELECT datetime('now') AS now").get();

	return json({
		ok: true,
		message: 'Conexión SQLite activa',
		databasePath: DB_PATH,
		sqliteTime: row.now
	});
}
