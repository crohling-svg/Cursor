import { useEffect, useMemo, useState } from 'react'
import './App.css'

type Station = { id: number; name: string; address: string }
type Slot = {
  id: number
  stationId: number
  startTime: string
  endTime: string
  capacity: number
  bookedCount: number
  available: number
}

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

function formatTimeRangeISO(startIso: string, endIso: string) {
  const start = new Date(startIso)
  const end = new Date(endIso)
  const pad = (n: number) => String(n).padStart(2, '0')
  const hh = pad(start.getHours())
  const mm = pad(start.getMinutes())
  const hh2 = pad(end.getHours())
  const mm2 = pad(end.getMinutes())
  return `${hh}:${mm}–${hh2}:${mm2}`
}

function App() {
  const [stations, setStations] = useState<Station[]>([])
  const [selectedStationId, setSelectedStationId] = useState<number | null>(null)
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10))
  const [slots, setSlots] = useState<Slot[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [dealershipName, setDealershipName] = useState('Autohaus Beispiel GmbH')
  const [contactName, setContactName] = useState('Max Mustermann')
  const [phone, setPhone] = useState('+49 123 456789')
  const [email, setEmail] = useState('service@autohaus.de')
  const [vehiclePlate, setVehiclePlate] = useState('B-AA 1234')
  const [vehicleVin, setVehicleVin] = useState('WVWZZZ1JZXW000001')

  useEffect(() => {
    fetch(`${API_BASE}/api/stations`)
      .then((r) => r.json())
      .then((data: Station[]) => {
        setStations(data)
        if (data.length && !selectedStationId) setSelectedStationId(data[0].id)
      })
      .catch(() => setError('Fehler beim Laden der Stationen'))
  }, [])

  const canLoadSlots = useMemo(() => !!selectedStationId && !!date, [selectedStationId, date])

  useEffect(() => {
    if (!canLoadSlots) return
    setLoading(true)
    setError(null)
    const params = new URLSearchParams({ stationId: String(selectedStationId), date })
    fetch(`${API_BASE}/api/slots?${params.toString()}`)
      .then((r) => r.json())
      .then((data: Slot[]) => setSlots(data))
      .catch(() => setError('Fehler beim Laden der Termine'))
      .finally(() => setLoading(false))
  }, [canLoadSlots, selectedStationId, date])

  async function createBooking(slot: Slot) {
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stationId: slot.stationId,
          slotId: slot.id,
          dealershipName,
          contactName,
          phone,
          email,
          vehiclePlate,
          vehicleVin,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Buchung fehlgeschlagen')
      }
      await res.json()
      // Reload slots to update availability
      const params = new URLSearchParams({ stationId: String(selectedStationId), date })
      const newSlots = await fetch(`${API_BASE}/api/slots?${params.toString()}`).then((r) => r.json())
      setSlots(newSlots)
      alert('Buchung erfolgreich erstellt!')
    } catch (e: any) {
      setError(e.message)
    }
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: 24 }}>
      <h1>TÜV-Termin buchen</h1>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <label>
          Station
          <select
            value={selectedStationId ?? ''}
            onChange={(e) => setSelectedStationId(Number(e.target.value))}
            style={{ width: '100%', padding: 8, marginTop: 4 }}
          >
            {stations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {s.address}
              </option>
            ))}
          </select>
        </label>
        <label>
          Datum
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{ width: '100%', padding: 8, marginTop: 4 }}
          />
        </label>
      </div>

      <h2 style={{ marginTop: 24 }}>Verfügbare Zeitfenster</h2>
      {loading && <p>Lade…</p>}
      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {!loading && !error && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
          {slots.map((slot) => (
            <div key={slot.id} style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12 }}>
              <div style={{ fontWeight: 600 }}>{formatTimeRangeISO(slot.startTime, slot.endTime)}</div>
              <div style={{ fontSize: 12, color: '#555' }}>Kapazität: {slot.available} frei</div>
              <button
                onClick={() => createBooking(slot)}
                disabled={slot.available <= 0}
                style={{ marginTop: 8, width: '100%' }}
              >
                {slot.available > 0 ? 'Buchen' : 'Ausgebucht'}
              </button>
            </div>
          ))}
        </div>
      )}

      <h2 style={{ marginTop: 24 }}>Buchungsdaten</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <label>
          Autohaus
          <input value={dealershipName} onChange={(e) => setDealershipName(e.target.value)} style={{ width: '100%', padding: 8, marginTop: 4 }} />
        </label>
        <label>
          Ansprechpartner
          <input value={contactName} onChange={(e) => setContactName(e.target.value)} style={{ width: '100%', padding: 8, marginTop: 4 }} />
        </label>
        <label>
          Telefon
          <input value={phone} onChange={(e) => setPhone(e.target.value)} style={{ width: '100%', padding: 8, marginTop: 4 }} />
        </label>
        <label>
          E-Mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: 8, marginTop: 4 }} />
        </label>
        <label>
          Kennzeichen
          <input value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} style={{ width: '100%', padding: 8, marginTop: 4 }} />
        </label>
        <label>
          VIN
          <input value={vehicleVin} onChange={(e) => setVehicleVin(e.target.value)} style={{ width: '100%', padding: 8, marginTop: 4 }} />
        </label>
      </div>
    </div>
  )
}

export default App
