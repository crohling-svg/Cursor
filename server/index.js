import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import { getDb } from './db.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'], credentials: false }));
app.use(express.json({ limit: '1mb' }));

app.get('/health', (req, res) => {
	return res.json({ ok: true, service: 'tuv-booking-api' });
});

// Stations list
app.get('/api/stations', (req, res) => {
	const db = getDb();
	const stations = db.prepare('SELECT id, name, address FROM stations ORDER BY name').all();
	return res.json(stations);
});

// Slots for a station and date
// Query: stationId (required), date (YYYY-MM-DD, optional -> today)
app.get('/api/slots', (req, res) => {
	const querySchema = z.object({
		stationId: z.string().transform((v) => Number(v)).refine((n) => Number.isInteger(n) && n > 0, 'stationId must be a positive integer'),
		date: z.string().optional(),
	});

	const parse = querySchema.safeParse(req.query);
	if (!parse.success) {
		return res.status(400).json({ error: 'Invalid query', details: parse.error.format() });
	}

	const { stationId, date } = parse.data;
	const dateOnly = date ? new Date(date) : new Date();
	if (Number.isNaN(dateOnly.getTime())) {
		return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
	}
	const yyyy = dateOnly.getFullYear();
	const mm = String(dateOnly.getMonth() + 1).padStart(2, '0');
	const dd = String(dateOnly.getDate()).padStart(2, '0');
	const startOfDayIso = `${yyyy}-${mm}-${dd}T00:00:00.000Z`;
	const endOfDayIso = `${yyyy}-${mm}-${dd}T23:59:59.999Z`;

	const db = getDb();
	const slots = db
		.prepare(
			`SELECT s.id, s.station_id AS stationId, s.start_time AS startTime, s.end_time AS endTime, s.capacity,
				(SELECT COUNT(1) FROM bookings b WHERE b.slot_id = s.id) AS bookedCount
			FROM slots s
			WHERE s.station_id = ? AND s.start_time BETWEEN ? AND ?
			ORDER BY s.start_time`
		)
		.all(stationId, startOfDayIso, endOfDayIso)
		.map((row) => ({ ...row, available: Math.max(0, row.capacity - row.bookedCount) }));

	return res.json(slots);
});

// Create a booking
app.post('/api/bookings', (req, res) => {
	const schema = z.object({
		stationId: z.number().int().positive(),
		slotId: z.number().int().positive(),
		dealershipName: z.string().min(2).max(120),
		contactName: z.string().min(2).max(120),
		phone: z.string().min(5).max(40),
		email: z.string().email().max(180),
		vehiclePlate: z.string().min(2).max(20),
		vehicleVin: z.string().min(5).max(32),
	});

	const parsed = schema.safeParse(req.body);
	if (!parsed.success) {
		return res.status(400).json({ error: 'Invalid payload', details: parsed.error.format() });
	}

	const payload = parsed.data;
	const db = getDb();

	// Verify slot belongs to station and has capacity
	const slot = db
		.prepare(
			`SELECT s.id, s.station_id AS stationId, s.capacity,
				(SELECT COUNT(1) FROM bookings b WHERE b.slot_id = s.id) AS bookedCount
			FROM slots s WHERE s.id = ?`
		)
		.get(payload.slotId);

	if (!slot || slot.stationId !== payload.stationId) {
		return res.status(400).json({ error: 'Slot not found for station' });
	}

	if (slot.bookedCount >= slot.capacity) {
		return res.status(409).json({ error: 'Slot is fully booked' });
	}

	const insert = db.prepare(
		`INSERT INTO bookings (
			station_id, slot_id, dealership_name, contact_name, phone, email, vehicle_plate, vehicle_vin, created_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
	);

	const createdAt = new Date().toISOString();
	const info = insert.run(
		payload.stationId,
		payload.slotId,
		payload.dealershipName,
		payload.contactName,
		payload.phone,
		payload.email,
		payload.vehiclePlate,
		payload.vehicleVin,
		createdAt
	);

	return res.status(201).json({ id: info.lastInsertRowid, createdAt });
});

// List bookings (optional filters)
app.get('/api/bookings', (req, res) => {
	const querySchema = z.object({
		stationId: z.string().optional(),
	});
	const parsed = querySchema.safeParse(req.query);
	if (!parsed.success) {
		return res.status(400).json({ error: 'Invalid query', details: parsed.error.format() });
	}
	const db = getDb();
	let rows;
	if (parsed.data.stationId) {
		rows = db
			.prepare(
				`SELECT b.id, b.station_id AS stationId, b.slot_id AS slotId, b.dealership_name AS dealershipName,
					b.contact_name AS contactName, b.phone, b.email, b.vehicle_plate AS vehiclePlate, b.vehicle_vin AS vehicleVin,
					s.start_time AS startTime, s.end_time AS endTime, b.created_at AS createdAt
				FROM bookings b
				JOIN slots s ON s.id = b.slot_id
				WHERE b.station_id = ?
				ORDER BY s.start_time DESC`
			)
			.all(Number(parsed.data.stationId));
	} else {
		rows = db
			.prepare(
				`SELECT b.id, b.station_id AS stationId, b.slot_id AS slotId, b.dealership_name AS dealershipName,
					b.contact_name AS contactName, b.phone, b.email, b.vehicle_plate AS vehiclePlate, b.vehicle_vin AS vehicleVin,
					s.start_time AS startTime, s.end_time AS endTime, b.created_at AS createdAt
				FROM bookings b
				JOIN slots s ON s.id = b.slot_id
				ORDER BY s.start_time DESC`
			)
			.all();
	}
	return res.json(rows);
});

app.listen(PORT, () => {
	console.log(`API listening on http://localhost:${PORT}`);
});

