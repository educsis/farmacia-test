import { db } from '#lib/server/db';

export const DEFAULT_THEME = 'teal';
export const AVAILABLE_THEMES = ['teal', 'blue', 'yellow', 'pink', 'green'];

export function isValidTheme(theme) {
	return AVAILABLE_THEMES.includes(String(theme ?? '').toLowerCase());
}

export function normalizeTheme(theme) {
	const value = String(theme ?? '').trim().toLowerCase();
	return isValidTheme(value) ? value : DEFAULT_THEME;
}

export function getSetting(key, fallback = null) {
	const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key);
	return row?.value ?? fallback;
}

export function setSetting(key, value) {
	db.prepare(
		`INSERT INTO app_settings (key, value)
		 VALUES (?, ?)
		 ON CONFLICT(key) DO UPDATE SET value = excluded.value`
	).run(key, String(value));
}

export function getTheme() {
	return normalizeTheme(getSetting('theme', DEFAULT_THEME));
}

export function setTheme(theme) {
	const nextTheme = normalizeTheme(theme);
	setSetting('theme', nextTheme);
	return nextTheme;
}
