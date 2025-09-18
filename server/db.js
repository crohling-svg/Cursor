import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

let dbInstance = null;

export function getDb() {
	if (dbInstance) return dbInstance;
	const dataDir = path.join(process.cwd(), 'data');
	if (!fs.existsSync(dataDir)) {
		fs.mkdirSync(dataDir, { recursive: true });
	}
	const dbPath = path.join(dataDir, 'app.db');
	const db = new Database(dbPath);
	// Pragmas for better defaults in a single-connection app
	db.pragma('journal_mode = WAL');
	db.pragma('foreign_keys = ON');

	// Ensure schema exists (idempotent)
	db.prepare(`
		CREATE TABLE IF NOT EXISTS stations (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			name TEXT NOT NULL,
			address TEXT NOT NULL
		);
	`).run();

	db.prepare(`
		CREATE TABLE IF NOT EXISTS slots (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			station_id INTEGER NOT NULL,
			start_time TEXT NOT NULL,
			end_time TEXT NOT NULL,
			capacity INTEGER NOT NULL DEFAULT 2,
			FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE CASCADE
		);
	`).run();

	db.prepare(`
		CREATE TABLE IF NOT EXISTS bookings (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			station_id INTEGER NOT NULL,
			slot_id INTEGER NOT NULL,
			dealership_name TEXT NOT NULL,
			contact_name TEXT NOT NULL,
			phone TEXT NOT NULL,
			email TEXT NOT NULL,
			vehicle_plate TEXT NOT NULL,
			vehicle_vin TEXT NOT NULL,
			created_at TEXT NOT NULL,
			FOREIGN KEY (station_id) REFERENCES stations(id) ON DELETE CASCADE,
			FOREIGN KEY (slot_id) REFERENCES slots(id) ON DELETE CASCADE
		);
	`).run();

	dbInstance = db;
	return dbInstance;
}

