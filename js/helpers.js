// =========================================================
// Kleine, herbruikbare hulpfuncties
// =========================================================

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

export function genCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let s = "";
  for (let i = 0; i < 11; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export function slugify(s) {
  return (
    String(s || "evenement")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "evenement"
  );
}

export function fmtDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d)) return null;
  return d.toLocaleDateString("nl-BE", { day: "numeric", month: "long", year: "numeric" });
}

export function fmtTime(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d)) return null;
  return d.toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit" });
}

export function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); } catch (e) { /* noop */ }
  document.body.removeChild(ta);
}

export function shareUrl(code) {
  return location.origin + "/uitnodiging/" + code;
}

const COMMON_PASSWORDS = [
  "12345678", "123456789", "1234567890", "password", "wachtwoord", "welkom01",
  "welkom123", "qwerty123", "azerty123", "letmein1", "11111111", "00000000",
  "abc12345", "iloveyou", "password1", "wachtwoord1", "paswoord", "paswoord1",
];

// Geeft null terug als het wachtwoord oké is, anders een uitleg waarom niet.
export function passwordIssue(pw) {
  if (!pw || pw.length < 8) return "Je wachtwoord moet minstens 8 tekens lang zijn.";
  if (/^(\d)\1+$/.test(pw)) return "Kies een wachtwoord dat niet uit één herhaald cijfer bestaat.";
  const sequences = ["12345678", "87654321", "23456789", "98765432"];
  if (sequences.some((seq) => pw.includes(seq))) return "Kies een minder voorspelbaar wachtwoord.";
  if (COMMON_PASSWORDS.includes(pw.toLowerCase())) return "Dat wachtwoord komt te vaak voor — kies iets unieks.";
  return null;
}

export function statusLabel(status) {
  if (status === "aanwezig") return "Aanwezig";
  if (status === "kan_niet") return "Kan niet";
  return "In afwachting";
}

export function mapsUrl(place) {
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(place);
}

// Geen API-sleutel nodig voor deze embed-vorm van Google Maps.
export function mapsEmbedUrl(place) {
  return "https://www.google.com/maps?q=" + encodeURIComponent(place) + "&output=embed";
}

// Bouwt een .ics-bestand (agenda-uitnodiging) en start de download meteen.
export function downloadIcs({ title, description, place, startIso, durationHours }) {
  if (!startIso) return;
  const start = new Date(startIso);
  const end = new Date(start.getTime() + (durationHours || 2) * 3600 * 1000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const escIcs = (s) => String(s || "").replace(/[\n,;]/g, (c) => ({ "\n": "\\n", ",": "\\,", ";": "\\;" }[c]));

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//aanwezig.be//NL",
    "BEGIN:VEVENT",
    "UID:" + Date.now() + "@aanwezig.be",
    "DTSTAMP:" + fmt(new Date()),
    "DTSTART:" + fmt(start),
    "DTEND:" + fmt(end),
    "SUMMARY:" + escIcs(title),
    description ? "DESCRIPTION:" + escIcs(description) : "",
    place ? "LOCATION:" + escIcs(place) : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = slugify(title) + ".ics";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Zet een lijst van aanwezigen om naar een CSV-bestand en start de download.
// Bouwt de CSV-tekst zelf op — apart van downloadAttendeesCsv hieronder zodat
// de Google Drive-export dezelfde opbouw kan hergebruiken zonder een
// browser-download te moeten triggeren.
export function buildAttendeesCsv(attendees) {
  const header = ["Naam", "Status", "Aantal personen", "E-mailadres", "Opmerking", "Bevestigd op", "Gewijzigd op", "Was eerst"];
  const rows = attendees.map((a) => [
    a.name,
    statusLabel(a.status),
    a.guest_count || 1,
    a.email || "",
    a.opmerking || "",
    a.created_at ? new Date(a.created_at).toLocaleString("nl-BE") : "",
    a.updated_at ? new Date(a.updated_at).toLocaleString("nl-BE") : "",
    a.previous_status ? statusLabel(a.previous_status) : "",
  ]);
  // Voorkomt CSV-formule-injectie: een cel die begint met =, +, -, @ (of een
  // tab/CR) wordt door Excel/Google Sheets als een FORMULE uitgevoerd zodra
  // je het bestand opent. Iemand zou dus bv. een naam kunnen invullen als
  // `=HYPERLINK("http://kwaadaardig.be")` en die zou dan actief worden in
  // jouw spreadsheet. Door zo'n cel te laten beginnen met een aanhalingsteken
  // blijft de tekst gewoon zichtbaar, maar wordt ze nooit als formule gelezen.
  const neutralizeFormula = (v) => {
    const s = String(v ?? "");
    return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
  };
  const escCsv = (v) => `"${neutralizeFormula(v).replace(/"/g, '""')}"`;
  return [header, ...rows].map((r) => r.map(escCsv).join(";")).join("\r\n");
}

export function downloadAttendeesCsv(eventTitle, attendees) {
  const csv = buildAttendeesCsv(attendees);
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = slugify(eventTitle) + "-aanwezigen.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Simpele, lichte spam-afweer voor formulieren zonder login (contact,
// feedback): een honeypot-veld (bots vullen typisch elk zichtbaar veld in,
// mensen zien het nooit omdat het visueel verborgen is) + een korte
// afkoelperiode per browser via localStorage. Dit stopt casual spam-bots en
// per-ongeluk-dubbel-klikken, maar geen doelgerichte aanval — daarvoor zou
// je server-side rate limiting of een captcha (bv. Turnstile) nodig hebben.
export function isLikelySpam(honeypotValue) {
  return !!honeypotValue;
}

export function checkCooldown(key, seconds) {
  const last = Number(localStorage.getItem("cooldown_" + key) || 0);
  const now = Date.now();
  if (now - last < seconds * 1000) {
    const wait = Math.ceil((seconds * 1000 - (now - last)) / 1000);
    return { blocked: true, wait };
  }
  return { blocked: false };
}

export function setCooldown(key) {
  try { localStorage.setItem("cooldown_" + key, String(Date.now())); } catch (err) { /* privénavigatie o.i.d. */ }
}

export function toast(msg, kind) {
  const existing = document.querySelectorAll("[data-toast]");
  const offset = 24 + existing.length * 56;

  const wrap = document.createElement("div");
  wrap.setAttribute("data-toast", "1");
  wrap.style.bottom = offset + "px";
  wrap.className =
    "fixed left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl shadow-lg text-white text-sm font-medium max-w-[90vw] text-center " +
    (kind === "error" ? "bg-coral" : "bg-teal");
  wrap.textContent = msg;
  document.body.appendChild(wrap);

  const duration = kind === "error" ? 5000 : 3800;
  setTimeout(() => {
    wrap.style.transition = "opacity .3s";
    wrap.style.opacity = "0";
    setTimeout(() => wrap.remove(), 300);
  }, duration);
}
