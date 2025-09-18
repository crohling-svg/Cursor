import { getDb } from './db.js';

function addDays(baseDate, days) {
	const d = new Date(baseDate);
	d.setUTCDate(d.getUTCDate() + days);
	return d;
}

function formatIso(date) {
	return new Date(date).toISOString();
}

function* businessSlotsForDate(utcDate) {
	// Working hours: 08:00-12:00, 13:00-16:00 UTC; slot length 30 mins; capacity 3
	const blocks = [
		{ startHour: 8, endHour: 12 },
		{ startHour: 13, endHour: 16 },
	];
	for (const block of blocks) {
		for (let h = block.startHour; h < block.endHour; h++) {
			for (let m of [0, 30]) {
				const start = new Date(Date.UTC(utcDate.getUTCFullYear(), utcDate.getUTCMonth(), utcDate.getUTCDate(), h, m, 0));
				const end = new Date(start.getTime() + 30 * 60 * 1000);
				yield { startTime: formatIso(start), endTime: formatIso(end), capacity: 3 };
			}
		}
	}
}

function seedStations(db) {
	const existing = db.prepare('SELECT COUNT(1) AS c FROM stations').get();
	if (existing.c > 0) return;
	const stations = [
		{ name: 'TÜV Nord – Zentrum', address: 'Musterstraße 1, 10115 Berlin' },
		{ name: 'TÜV Süd – West', address: 'Beispielweg 22, 80331 München' },
		{ name: 'TÜV Rheinland – Ost', address: 'Demostraße 5, 50667 Köln' },
	];
	const insert = db.prepare('INSERT INTO stations (name, address) VALUES (?, ?)');
	const tx = db.transaction((rows) => {
		for (const s of rows) insert.run(s.name, s.address);
	});
	tx(stations);
}

function seedSlots(db) {
	const stations = db.prepare('SELECT id FROM stations').all();
	const today = new Date();
	const daysToSeed = 30;
	const insert = db.prepare('INSERT INTO slots (station_id, start_time, end_time, capacity) VALUES (?, ?, ?, ?)');
	const existsStmt = db.prepare('SELECT id FROM slots WHERE station_id = ? AND start_time = ?');
	const tx = db.transaction(() => {
		for (const s of stations) {
			for (let d = 0; d < daysToSeed; d++) {
				const date = addDays(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())), d);
				// Skip weekends
				const day = date.getUTCDay();
				if (day === 0 || day === 6) continue;
				for (const slot of businessSlotsForDate(date)) {
					const existing = existsStmt.get(s.id, slot.startTime);
					if (!existing) insert.run(s.id, slot.startTime, slot.endTime, slot.capacity);
				}
			}
		}
	});
	tx();
}

function main() {
	const db = getDb();
	seedStations(db);
	seedSlots(db);
	console.log('Seed complete');
}

main();

