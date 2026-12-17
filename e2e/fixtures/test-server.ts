import http from 'node:http';
import type { AddressInfo } from 'node:net';

export interface LocalTestServer {
  baseUrl: string;
  close: () => Promise<void>;
}

const REGISTRATION_HTML = `<!doctype html>
<html lang="de">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Acme Cloud — Konto erstellen (E2E Testformular)</title>
    <style>
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #faf8f5;
        color: #1c1714;
        margin: 0;
        padding: 32px 16px;
      }
      .card {
        max-width: 560px;
        margin: 0 auto;
        background: #fff;
        border: 1px solid #e5ddd3;
        border-radius: 16px;
        padding: 28px;
        box-shadow: 0 2px 10px rgba(28, 23, 20, 0.05);
      }
      h1 { margin: 0 0 6px; font-size: 22px; }
      p.sub { margin: 0 0 20px; color: #6c6158; font-size: 14px; }
      .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
      .full { grid-column: span 2; }
      label { display: block; font-size: 12px; font-weight: 600; margin-bottom: 5px; color: #433b35; }
      input[type="text"], input[type="email"], input[type="password"], select {
        width: 100%;
        box-sizing: border-box;
        padding: 9px 11px;
        border: 1px solid #d6ccc0;
        border-radius: 10px;
        font-size: 14px;
        background: #faf8f5;
      }
      .checkbox-row { display: flex; align-items: center; gap: 8px; font-size: 13px; margin-top: 4px; }
      button {
        width: 100%;
        margin-top: 16px;
        padding: 11px 16px;
        border: none;
        border-radius: 10px;
        background: #b8732a;
        color: #fff;
        font-size: 15px;
        font-weight: 600;
        cursor: pointer;
      }
      #confirmation {
        display: none;
        margin-top: 16px;
        padding: 12px 14px;
        border-radius: 10px;
        background: #ecfdf5;
        border: 1px solid #a7f3d0;
        color: #065f46;
        font-size: 13px;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Acme Cloud — Konto erstellen</h1>
      <p class="sub">Lokales E2E-Testformular für PostPug Fake Filler</p>
      <form id="register-form">
        <div class="grid">
          <div>
            <label for="f_vorname">Vorname</label>
            <input id="f_vorname" name="first_name" type="text" required />
          </div>
          <div>
            <label for="f_nachname">Nachname</label>
            <input id="f_nachname" name="last_name" type="text" required />
          </div>
          <div class="full">
            <label for="f_email">E-Mail-Adresse</label>
            <input id="f_email" name="email" type="email" required />
          </div>
          <div>
            <label for="f_pwd">Passwort</label>
            <input id="f_pwd" name="password" type="password" required />
          </div>
          <div>
            <label for="f_pwd2">Passwort wiederholen</label>
            <input id="f_pwd2" name="password_confirm" type="password" required />
          </div>
          <div>
            <label for="f_company">Firma</label>
            <input id="f_company" name="firma" type="text" />
          </div>
          <div>
            <label for="f_vat">Umsatzsteuer-ID (USt-IdNr.)</label>
            <input id="f_vat" name="vat_id" type="text" />
          </div>
          <div class="full">
            <label for="f_street">Straße &amp; Hausnummer</label>
            <input id="f_street" name="strasse" type="text" />
          </div>
          <div>
            <label for="f_zip">PLZ</label>
            <input id="f_zip" name="plz" type="text" />
          </div>
          <div>
            <label for="f_city">Stadt</label>
            <input id="f_city" name="stadt" type="text" />
          </div>
          <div>
            <label for="f_country">Land</label>
            <select id="f_country" name="country">
              <option value="">Bitte wählen</option>
              <option value="AT">Österreich</option>
              <option value="CH">Schweiz</option>
              <option value="DE">Deutschland</option>
              <option value="US">United States</option>
            </select>
          </div>
          <div>
            <label for="f_iban">IBAN (SEPA)</label>
            <input id="f_iban" name="iban" type="text" />
          </div>
          <div class="full checkbox-row">
            <input id="f_terms" name="agb" type="checkbox" required />
            <label for="f_terms" style="margin:0; font-weight:400;">Ich akzeptiere die AGB &amp; Datenschutzbestimmungen</label>
          </div>
        </div>
        <button type="submit" id="submit-btn">Jetzt registrieren</button>
      </form>
      <div id="confirmation"></div>
    </div>
    <script>
      document.getElementById('register-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('f_email').value;
        const box = document.getElementById('confirmation');
        box.style.display = 'block';
        box.textContent = 'Registrierung erfolgreich! Bestätigungs-E-Mail wurde an ' + email + ' gesendet.';
      });
    </script>
  </body>
</html>`;

export async function startLocalTestServer(): Promise<LocalTestServer> {
  const server = http.createServer((req, res) => {
    if (req.url === '/register' || req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(REGISTRATION_HTML);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  });

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const addr = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}
