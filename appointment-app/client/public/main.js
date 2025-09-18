const form = document.getElementById("booking-form");
const message = document.getElementById("message");
const dateEl = document.getElementById("date");
const timeHidden = document.getElementById("time");
const slotsEl = document.getElementById("slots");
const reloadBtn = document.getElementById("reload-slots");

function renderSlots(available) {
  slotsEl.innerHTML = "";
  available.forEach((t) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = t;
    btn.className = "slot";
    btn.addEventListener("click", () => {
      timeHidden.value = t;
      document.querySelectorAll(".slot").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
    });
    slotsEl.appendChild(btn);
  });
}

async function loadSlots() {
  const date = dateEl.value;
  if (!date) return;
  slotsEl.innerHTML = "Lade Slots...";
  try {
    const res = await fetch(`/api/slots?date=${encodeURIComponent(date)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Fehler");
    renderSlots(data.available);
  } catch (err) {
    slotsEl.innerHTML = "Fehler beim Laden der Slots";
  }
}

dateEl.addEventListener("change", loadSlots);
reloadBtn.addEventListener("click", loadSlots);
window.addEventListener("DOMContentLoaded", loadSlots);

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  message.textContent = "";
  const date = dateEl.value;
  const time = timeHidden.value;
  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  if (!time) {
    message.textContent = "Bitte Zeitfenster auswählen.";
    return;
  }
  try {
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, time, name, email }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Fehler");
    message.textContent = "Erfolg: Termin gebucht!";
    timeHidden.value = "";
    document.querySelectorAll(".slot").forEach((b) => b.classList.remove("selected"));
    await loadSlots();
  } catch (err) {
    message.textContent = "Fehler: " + err.message;
  }
});

