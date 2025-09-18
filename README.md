# TÜV-Terminbuchung – Autohaus

Einfaches Full‑Stack‑Projekt, mit dem ein Autohaus TÜV‑Termine bei TÜV‑Stationen buchen kann.

## Stack
- Backend: Node.js, Express, better-sqlite3 (SQLite), Zod
- Frontend: React + Vite (TypeScript)

## Schnellstart

1) Backend installieren, seed ausführen und starten

```bash
cd /workspace/server
npm i
npm run seed
npm run dev
```

- API läuft unter `http://localhost:3000`
- Healthcheck: `GET /health`

2) Frontend installieren und starten

```bash
cd /workspace/web
npm i
npm run dev
```

- UI unter `http://localhost:5173`
- `VITE_API_URL` ist in `web/.env` auf `http://localhost:3000` gesetzt

## API Endpunkte (Auszug)

- `GET /api/stations` – Liste der TÜV‑Stationen
- `GET /api/slots?stationId=1&date=YYYY-MM-DD` – Slots eines Tages
- `POST /api/bookings` – Buchung anlegen

Payload Beispiel:

```json
{
  "stationId": 1,
  "slotId": 9,
  "dealershipName": "Autohaus Beispiel GmbH",
  "contactName": "Max Mustermann",
  "phone": "+49 123 456789",
  "email": "service@autohaus.de",
  "vehiclePlate": "B-AA 1234",
  "vehicleVin": "WVWZZZ1JZXW000001"
}
```

## Hinweise
- Zeiten sind in ISO‑8601 (UTC) gespeichert. Die UI zeigt lokale Uhrzeit an.
- Slots werden für 30 Werktage generiert (Mo–Fr, 08:00–12:00, 13:00–16:00, 30‑minütig, Kapazität 3).

## Skripte
- Backend: `npm run dev`, `npm start`, `npm run seed`
- Frontend: `npm run dev`, `npm start`