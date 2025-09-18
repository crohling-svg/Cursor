import path from "path";
import { fileURLToPath } from "url";
import { JSONFilePreset } from "lowdb/node";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function openDatabase() {
  const db = await JSONFilePreset(path.join(__dirname, "data.json"), {
    bookings: [],
    nextId: 1,
  });
  return db;
}

export async function getBookingsForDate(db, date) {
  return (db.data.bookings || [])
    .filter((b) => b.date === date)
    .sort((a, b) => a.time.localeCompare(b.time));
}

export async function createBooking(db, { date, time, name, email }) {
  const exists = (db.data.bookings || []).some((b) => b.date === date && b.time === time);
  if (exists) {
    const err = new Error("UNIQUE");
    err.code = "UNIQUE";
    throw err;
  }
  const id = db.data.nextId++;
  const created_at = new Date().toISOString();
  db.data.bookings.push({ id, date, time, name, email, created_at });
  await db.write();
}

