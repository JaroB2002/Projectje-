// =========================================================
// Exporteren naar Google Drive — gebruikt Google Identity Services (GIS)
// voor een losse, kleine autorisatie (enkel het `drive.file`-scope, dat
// ENKEL toegang geeft tot bestanden die deze app zelf aanmaakt — nooit tot
// de rest van iemands Drive). Dit loopt volledig los van Supabase's eigen
// Google-login: het is een aparte, incrementele toestemming, met dezelfde
// OAuth Client ID.
//
// Waarom dit een apart bestand is: het raakt enkel deze ene feature, en wie
// GOOGLE_OAUTH_CLIENT_ID leeg laat in config.js, laadt dit nooit in.
// =========================================================
import { GOOGLE_OAUTH_CLIENT_ID } from "./config.js";

let gisLoaded = false;
function loadGis() {
  if (gisLoaded || (window.google && window.google.accounts && window.google.accounts.oauth2)) {
    gisLoaded = true;
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => { gisLoaded = true; resolve(); };
    script.onerror = () => reject(new Error("Kon Google's inlog-script niet laden."));
    document.head.appendChild(script);
  });
}

function getDriveAccessToken() {
  return new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_OAUTH_CLIENT_ID,
      scope: "https://www.googleapis.com/auth/drive.file",
      callback: (response) => {
        if (response.error) reject(new Error(response.error));
        else resolve(response.access_token);
      },
      error_callback: (err) => reject(new Error(err.message || "Google-autorisatie is mislukt of geannuleerd.")),
    });
    client.requestAccessToken();
  });
}

async function uploadCsvToDrive(filename, csvContent, accessToken) {
  const boundary = "-------aanwezigbe" + Date.now();
  const metadata = { name: filename, mimeType: "text/csv" };
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: text/csv\r\n\r\n` +
    `${csvContent}\r\n` +
    `--${boundary}--`;

  const res = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );
  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new Error(errBody?.error?.message || "Uploaden naar Google Drive is mislukt.");
  }
  return res.json();
}

// Enige functie die de rest van de app aanroept: regelt script laden,
// toestemming vragen, en uploaden, in 1 beweging. Geeft de webViewLink
// terug zodat de gebruiker meteen naar het bestand in Drive kan springen.
export async function exportCsvToGoogleDrive(filename, csvContent) {
  if (!GOOGLE_OAUTH_CLIENT_ID) {
    throw new Error("Google Drive-export is niet ingesteld voor deze app (ontbrekende configuratie).");
  }
  await loadGis();
  const accessToken = await getDriveAccessToken();
  const file = await uploadCsvToDrive(filename, csvContent, accessToken);
  return file;
}
