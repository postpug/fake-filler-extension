import { describe, expect, it } from 'vitest';
import { fillDocumentForms, fillEmailOnly } from './dom-filler';
import { generatePersona } from './persona';

describe('DOM form filler engine', () => {
  it('fills a German registration form with consistent persona and matching passwords', () => {
    document.body.innerHTML = `
      <form>
        <label for="f_vorname">Vorname</label>
        <input id="f_vorname" name="first_name" type="text" />
        <label for="f_nachname">Nachname</label>
        <input id="f_nachname" name="last_name" type="text" />
        <input id="f_email" name="email" type="email" />
        <input id="f_pwd" name="password" type="password" />
        <input id="f_pwd2" name="password_confirm" type="password" />
        <label for="f_street">Straße &amp; Hausnummer</label>
        <input id="f_street" name="strasse" type="text" />
        <input id="f_zip" name="plz" type="text" />
        <input id="f_city" name="stadt" type="text" />
        <input id="f_terms" name="agb" type="checkbox" required />
      </form>
    `;

    const persona = generatePersona({
      locale: 'de-DE',
      sandboxEmail: 'qa-1234@sandbox.postpug.io',
    });

    const summary = fillDocumentForms(document, persona);
    expect(summary.emailFilled).toBe(true);
    expect(summary.filledCount).toBe(9);

    expect((document.getElementById('f_vorname') as HTMLInputElement).value).toBe(persona.firstName);
    expect((document.getElementById('f_nachname') as HTMLInputElement).value).toBe(persona.lastName);
    expect((document.getElementById('f_email') as HTMLInputElement).value).toBe(persona.email);

    const pwd1 = (document.getElementById('f_pwd') as HTMLInputElement).value;
    const pwd2 = (document.getElementById('f_pwd2') as HTMLInputElement).value;
    expect(pwd1).toBe(persona.password);
    expect(pwd2).toBe(pwd1);

    expect((document.getElementById('f_street') as HTMLInputElement).value).toBe(persona.streetAddress);
    expect((document.getElementById('f_zip') as HTMLInputElement).value).toBe(persona.postalCode);
    expect((document.getElementById('f_city') as HTMLInputElement).value).toBe(persona.city);
    expect((document.getElementById('f_terms') as HTMLInputElement).checked).toBe(true);
  });

  it('respects fillEmptyOnly without overwriting pre-filled fields', () => {
    document.body.innerHTML = `
      <form>
        <input id="f_email" type="email" value="keep@acme.example" />
        <input id="f_city" name="city" type="text" value="" />
      </form>
    `;

    const persona = generatePersona({ locale: 'en-US' });
    const summary = fillDocumentForms(document, persona, { fillEmptyOnly: true });

    expect(summary.filledCount).toBe(1);
    expect((document.getElementById('f_email') as HTMLInputElement).value).toBe('keep@acme.example');
    expect((document.getElementById('f_city') as HTMLInputElement).value).toBe(persona.city);
  });

  it('fills only the email input with fillEmailOnly', () => {
    document.body.innerHTML = `
      <form>
        <input id="f_name" name="name" type="text" />
        <input id="f_email" name="email" type="email" />
      </form>
    `;

    const ok = fillEmailOnly(document, 'staging-a1b2+test@sandbox.postpug.io');
    expect(ok).toBe(true);
    expect((document.getElementById('f_email') as HTMLInputElement).value).toBe('staging-a1b2+test@sandbox.postpug.io');
    expect((document.getElementById('f_name') as HTMLInputElement).value).toBe('');
  });
});
