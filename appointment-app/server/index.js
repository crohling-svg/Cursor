import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { openDatabase, getBookingsForDate, createBooking } from "./db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "../client/public")));

const OPEN_HOUR = 9; // 09:00
const CLOSE_HOUR = 17; // 17:00
const SLOT_MINUTES = 30; // 30-Minuten-Slots

function generateSlots() {
  const slots = [];
  for (let hour = OPEN_HOUR; hour < CLOSE_HOUR; hour += 1) {
    for (let minute = 0; minute < 60; minute += SLOT_MINUTES) {
      const hh = String(hour).padStart(2, "0");
      const mm = String(minute).padStart(2, "0");
      slots.push(`${hh}:${mm}`);
    }
  }
  return slots;
}

let dbPromise;

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.get("/api/slots", async (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: "date required" });
  try {
    const db = await dbPromise;
    const bookings = await getBookingsForDate(db, date);
    const bookedTimes = new Set(bookings.map((b) => b.time));
    const allSlots = generateSlots();
    const available = allSlots.filter((t) => !bookedTimes.has(t));
    res.json({ date, available });
  } catch (err) {
    res.status(500).json({ error: "server error" });
  }
});

app.get("/api/bookings", async (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: "date required" });
  try {
    const db = await dbPromise;
    const bookings = await getBookingsForDate(db, date);
    res.json({ date, bookings });
  } catch (err) {
    res.status(500).json({ error: "server error" });
  }
});

app.post("/api/bookings", async (req, res) => {
  const { date, time, name, email } = req.body || {};
  if (!date || !time || !name || !email) {
    return res.status(400).json({ error: "date, time, name, email erforderlich" });
  }
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  const timeRe = /^\d{2}:\d{2}$/;
  if (!dateRe.test(date) || !timeRe.test(time)) {
    return res.status(400).json({ error: "Ungültiges Datum/Uhrzeit" });
  }
  try {
    const db = await dbPromise;
    await createBooking(db, { date, time, name, email });
    res.status(201).json({ ok: true });
  } catch (err) {
    if (String(err.message).includes("UNIQUE")) {
      return res.status(409).json({ error: "Slot bereits gebucht" });
    }
    res.status(500).json({ error: "server error" });
  }
});

const port = process.env.PORT || 3000;

(async () => {
  dbPromise = openDatabase();
  await dbPromise;
  app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
})();

