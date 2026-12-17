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

  it('fills B2B, VAT ID / USt-IdNr., Tax ID, HRB, address details, SEPA bank fields, and number inputs', () => {
    document.body.innerHTML = `
      <form>
        <select id="f_salutation" name="anrede">
          <option value="">Bitte wählen</option>
          <option value="Herr">Herr</option>
          <option value="Frau">Frau</option>
        </select>
        <input id="f_company" name="company" type="text" />
        <input id="f_job" name="jobTitle" type="text" />
        <label for="f_vat">Umsatzsteuer-ID (USt-IdNr.)</label>
        <input id="f_vat" name="billing_vat_id" type="text" />
        <label for="f_vat_en">VAT Number</label>
        <input id="f_vat_en" name="vatNumber" type="text" />
        <label for="f_tax">Steuernummer</label>
        <input id="f_tax" name="tax_id" type="text" />
        <label for="f_hrb">Handelsregisternummer</label>
        <input id="f_hrb" name="hrb_number" type="text" />
        <input id="f_addr2" name="address_line_2" type="text" />
        <input id="f_state" name="bundesland" type="text" />
        <select id="f_country" name="country">
          <option value="">Select country</option>
          <option value="AT">Austria</option>
          <option value="CH">Switzerland</option>
          <option value="DE">Germany</option>
          <option value="US">United States</option>
        </select>
        <input id="f_iban" name="company_iban" type="text" />
        <input id="f_bic" name="swift_bic" type="text" />
        <input id="f_holder" name="kontoinhaber" type="text" />
        <input id="f_seats" name="seats" type="number" min="10" max="50" step="5" />
      </form>
    `;

    const persona = generatePersona({ locale: 'de-DE' });
    const summary = fillDocumentForms(document, persona);

    expect(summary.filledCount).toBe(14);
    expect((document.getElementById('f_salutation') as HTMLSelectElement).value).toBe(persona.salutation);
    expect((document.getElementById('f_company') as HTMLInputElement).value).toBe(persona.company);
    expect((document.getElementById('f_job') as HTMLInputElement).value).toBe(persona.jobTitle);
    expect((document.getElementById('f_vat') as HTMLInputElement).value).toBe(persona.vatId);
    expect((document.getElementById('f_vat_en') as HTMLInputElement).value).toBe(persona.vatId);
    expect((document.getElementById('f_tax') as HTMLInputElement).value).toBe(persona.taxId);
    expect((document.getElementById('f_hrb') as HTMLInputElement).value).toBe(persona.commercialRegister);
    expect((document.getElementById('f_addr2') as HTMLInputElement).value).toBe(persona.addressLine2);
    expect((document.getElementById('f_state') as HTMLInputElement).value).toBe(persona.state);
    expect((document.getElementById('f_country') as HTMLSelectElement).value).toBe('DE');
    expect((document.getElementById('f_iban') as HTMLInputElement).value).toBe(persona.iban);
    expect((document.getElementById('f_bic') as HTMLInputElement).value).toBe(persona.bic);
    expect((document.getElementById('f_holder') as HTMLInputElement).value).toBe(persona.accountHolder);
    expect((document.getElementById('f_seats') as HTMLInputElement).value).toBe('10');
  });

  it('does not misclassify words containing "vat" (like private) as vatId', () => {
    document.body.innerHTML = `
      <form>
        <input id="f_private_note" name="private_note" type="text" />
      </form>
    `;

    const persona = generatePersona({ locale: 'de-DE' });
    const summary = fillDocumentForms(document, persona);

    expect(summary.filledCount).toBe(0);
    expect((document.getElementById('f_private_note') as HTMLInputElement).value).toBe('');
  });
});
