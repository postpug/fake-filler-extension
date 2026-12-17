import type { CustomFieldRule, GeneratedPersona } from '../platform/storage';

export type FieldKind =
  | 'email'
  | 'password'
  | 'salutation'
  | 'firstName'
  | 'lastName'
  | 'fullName'
  | 'username'
  | 'phone'
  | 'company'
  | 'jobTitle'
  | 'vatId'
  | 'taxId'
  | 'commercialRegister'
  | 'street'
  | 'houseNumber'
  | 'addressLine2'
  | 'postalCode'
  | 'city'
  | 'state'
  | 'country'
  | 'birthDate'
  | 'website'
  | 'iban'
  | 'bic'
  | 'accountHolder'
  | 'number'
  | 'textarea'
  | 'unknown';

export interface FillOptions {
  fillEmptyOnly?: boolean;
  customFieldRules?: CustomFieldRule[];
}

export interface FillSummary {
  filledCount: number;
  emailFilled: boolean;
}

function getAssociatedLabelText(el: HTMLElement, doc: Document): string {
  const parts: string[] = [];

  if (el.id) {
    const label = doc.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (label?.textContent) parts.push(label.textContent);
  }

  const parentLabel = el.closest('label');
  if (parentLabel?.textContent) parts.push(parentLabel.textContent);

  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel) parts.push(ariaLabel);

  return parts.join(' ');
}

function collectSignalParts(
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  doc: Document,
): string[] {
  const placeholder = 'placeholder' in el ? (el.placeholder ?? '') : '';
  return [
    el.getAttribute('autocomplete') ?? '',
    el.name ?? '',
    el.id ?? '',
    placeholder,
    getAssociatedLabelText(el, doc),
  ];
}

function buildFieldSignal(
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  doc: Document,
): string {
  return collectSignalParts(el, doc).join(' ').toLowerCase();
}

function buildClassificationSignal(
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  doc: Document,
): string {
  const raw = collectSignalParts(el, doc).join(' ');
  const normalized = raw
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-./[\]]+/g, ' ')
    .toLowerCase();
  return `${raw.toLowerCase()} ${normalized}`;
}

export function classifyInputField(el: HTMLInputElement | HTMLTextAreaElement, doc: Document): FieldKind {
  if (el.tagName === 'TEXTAREA') {
    return 'textarea';
  }

  const input = el as HTMLInputElement;
  const type = (input.type || 'text').toLowerCase();
  const autocomplete = (input.getAttribute('autocomplete') || '').toLowerCase();

  if (type === 'email' || autocomplete === 'email') return 'email';
  if (type === 'password' || autocomplete === 'new-password' || autocomplete === 'current-password') return 'password';
  if (type === 'tel' || autocomplete === 'tel') return 'phone';
  if (type === 'url' || autocomplete === 'url') return 'website';
  if (type === 'date' || autocomplete === 'bday') return 'birthDate';

  if (autocomplete === 'honorific-prefix') return 'salutation';
  if (autocomplete === 'given-name') return 'firstName';
  if (autocomplete === 'family-name') return 'lastName';
  if (autocomplete === 'name') return 'fullName';
  if (autocomplete === 'username') return 'username';
  if (autocomplete === 'organization') return 'company';
  if (autocomplete === 'organization-title') return 'jobTitle';
  if (autocomplete === 'street-address' || autocomplete === 'address-line1') return 'street';
  if (autocomplete === 'address-line2') return 'addressLine2';
  if (autocomplete === 'postal-code') return 'postalCode';
  if (autocomplete === 'address-level2') return 'city';
  if (autocomplete === 'address-level1') return 'state';
  if (autocomplete === 'country' || autocomplete === 'country-name') return 'country';

  const signal = buildClassificationSignal(el, doc);

  if (/\b(e-?mail|mailadresse)\b/.test(signal)) return 'email';
  if (/\b(passwort|password|passcode|kennwort|pwd)\b/.test(signal)) return 'password';
  if (/\b(vat(\s+(id|no|num|number|code))?|ust\s*id(\s*nr)?|ustid(nr)?|umsatzsteuer(\s*(id|nr|nummer|identifikationsnummer))?|uid\s*(nr|nummer)|tva(\s*(id|nr|number))?)\b/.test(signal)) {
    return 'vatId';
  }
  if (/\b(steuernummer|steuer\s*(id|nr|nummer|identifikationsnummer)|tax\s*(id|no|num|number)|ein|fein|tin)\b/.test(signal)) {
    return 'taxId';
  }
  if (/\b(handelsregister(nummer|nr)?|hrb|hra|registernummer|company\s*reg(istration)?(\s*(no|num|number))?)\b/.test(signal)) {
    return 'commercialRegister';
  }
  if (/\biban\b/.test(signal)) return 'iban';
  if (/\b(bic|swift(\s*code)?)\b/.test(signal)) return 'bic';
  if (/\b(kontoinhaber|account\s*holder|bank\s*account\s*name)\b/.test(signal)) return 'accountHolder';
  if (/\b(vorname|first[\s_-]?name|given[\s_-]?name|fname)\b/.test(signal)) return 'firstName';
  if (/\b(nachname|familienname|last[\s_-]?name|family[\s_-]?name|surname|lname)\b/.test(signal)) return 'lastName';
  if (/\b(benutzername|username|user[\s_-]?name|login|handle)\b/.test(signal)) return 'username';
  if (/\b(telefon|phone|mobile|handy|rufnummer|tel)\b/.test(signal)) return 'phone';
  if (/\b(job\s*title|position|berufsbezeichnung|funktion|abteilung|department)\b/.test(signal)) return 'jobTitle';
  if (/\b(anrede|salutation|honorific|titel|title)\b/.test(signal)) return 'salutation';
  if (/\b(firma|unternehmen|company|organization|organisation|org)\b/.test(signal)) return 'company';
  if (/\b(adresszusatz|address\s*line\s*2|address\s*2|zusatz|apartment|apt|suite|etage|floor|c\s*o)\b/.test(signal)) {
    return 'addressLine2';
  }
  const hasStreetWord = /\b(stra(?:ss|ß|s)e|street|address|adresse|anschrift)\b/.test(signal);
  const hasHouseNumberWord = /\b(hausnummer|house[\s_-]?number|street[\s_-]?number|hnr)\b/.test(signal);
  if (hasHouseNumberWord && !hasStreetWord) return 'houseNumber';
  if (hasStreetWord) return 'street';
  if (/\b(plz|postleitzahl|zip|postal[\s_-]?code|postcode)\b/.test(signal)) return 'postalCode';
  if (/\b(stadt|ort|wohnort|city|town)\b/.test(signal)) return 'city';
  if (/\b(bundesland|state|province|region|kanton)\b/.test(signal)) return 'state';
  if (/\b(land|country)\b/.test(signal)) return 'country';
  if (/\b(geburtsdatum|birth[\s_-]?date|dob|birthday)\b/.test(signal)) return 'birthDate';
  if (/\b(website|webseite|homepage|url)\b/.test(signal)) return 'website';
  if (/\b(vollst[aä]ndiger name|full[\s_-]?name|name)\b/.test(signal)) return 'fullName';
  if (type === 'number') return 'number';

  return 'unknown';
}

function setNativeValue(
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  value: string,
): void {
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : el instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;

  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor?.set) {
    descriptor.set.call(el, value);
  } else {
    el.value = value;
  }

  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
}

function isFillableElement(el: HTMLElement): boolean {
  if ((el as HTMLInputElement).disabled || (el as HTMLInputElement).readOnly) return false;
  if (el.getAttribute('aria-hidden') === 'true') return false;
  if (el instanceof HTMLInputElement) {
    const ignoredTypes = new Set(['hidden', 'submit', 'button', 'reset', 'image', 'file']);
    if (ignoredTypes.has((el.type || 'text').toLowerCase())) return false;
  }
  return true;
}

function computeNumberValue(el: HTMLInputElement): string {
  const min = el.min !== '' && !Number.isNaN(Number(el.min)) ? Number(el.min) : null;
  const max = el.max !== '' && !Number.isNaN(Number(el.max)) ? Number(el.max) : null;
  const step = el.step !== '' && el.step !== 'any' && !Number.isNaN(Number(el.step)) && Number(el.step) > 0
    ? Number(el.step)
    : 1;

  let value = 5;
  if (min !== null && value < min) value = min;
  if (max !== null && value > max) value = min !== null ? Math.min(max, Math.max(min, Math.floor((min + max) / 2))) : max;

  if (min !== null && step > 0) {
    const steps = Math.round((value - min) / step);
    value = min + steps * step;
    if (max !== null && value > max) {
      value = min + Math.floor((max - min) / step) * step;
    }
  }
  return String(value);
}

function valueForKind(
  kind: FieldKind,
  persona: GeneratedPersona,
  hasSeparateHouseNumber: boolean,
  el?: HTMLInputElement | HTMLTextAreaElement,
): string | null {
  switch (kind) {
    case 'email':
      return persona.email;
    case 'password':
      return persona.password;
    case 'salutation':
      return persona.salutation ?? null;
    case 'firstName':
      return persona.firstName;
    case 'lastName':
      return persona.lastName;
    case 'fullName':
      return persona.fullName;
    case 'username':
      return persona.username;
    case 'phone':
      return persona.phone;
    case 'company':
      return persona.company;
    case 'jobTitle':
      return persona.jobTitle ?? null;
    case 'vatId':
      return persona.vatId ?? null;
    case 'taxId':
      return persona.taxId ?? null;
    case 'commercialRegister':
      return persona.commercialRegister ?? null;
    case 'street':
      return hasSeparateHouseNumber ? persona.street : persona.streetAddress;
    case 'houseNumber':
      return persona.houseNumber;
    case 'addressLine2':
      return persona.addressLine2 ?? null;
    case 'postalCode':
      return persona.postalCode;
    case 'city':
      return persona.city;
    case 'state':
      return persona.state ?? null;
    case 'country':
      return persona.country;
    case 'birthDate':
      return persona.birthDate;
    case 'website':
      return persona.website;
    case 'iban':
      return persona.iban ?? null;
    case 'bic':
      return persona.bic ?? null;
    case 'accountHolder':
      return persona.accountHolder ?? persona.fullName;
    case 'number':
      return el instanceof HTMLInputElement ? computeNumberValue(el) : '5';
    case 'textarea':
      return persona.locale === 'de-DE'
        ? `Testnachricht erstellt mit PostPug Fake Filler (${persona.fullName}).`
        : `Test message generated with PostPug Fake Filler (${persona.fullName}).`;
    default:
      return null;
  }
}

function matchCustomRuleValue(
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  doc: Document,
  rules: CustomFieldRule[],
): string | null {
  if (!rules.length) return null;
  const signal = buildFieldSignal(el, doc);
  for (const rule of rules) {
    const pattern = rule.pattern.trim();
    if (!pattern) continue;
    try {
      if (new RegExp(pattern, 'i').test(signal)) {
        return rule.value;
      }
    } catch {
      if (signal.includes(pattern.toLowerCase())) {
        return rule.value;
      }
    }
  }
  return null;
}

function findMatchingOption(
  options: HTMLOptionElement[],
  candidates: string[],
): HTMLOptionElement | undefined {
  const normalizedCandidates = candidates
    .map((c) => c.trim().toLowerCase())
    .filter((c) => c.length > 0);

  for (const candidate of normalizedCandidates) {
    const exact = options.find((opt) => {
      const val = opt.value.trim().toLowerCase();
      const text = (opt.textContent ?? '').trim().toLowerCase();
      return val === candidate || text === candidate;
    });
    if (exact) return exact;
  }

  for (const candidate of normalizedCandidates) {
    if (candidate.length < 3) continue;
    const partial = options.find((opt) => {
      const text = (opt.textContent ?? '').trim().toLowerCase();
      return text.includes(candidate);
    });
    if (partial) return partial;
  }

  return undefined;
}

function pickSelectOption(
  select: HTMLSelectElement,
  doc: Document,
  persona: GeneratedPersona,
  customValue: string | null,
): HTMLOptionElement | undefined {
  const validOptions = Array.from(select.options).filter(
    (opt) => !opt.disabled && opt.value.trim().length > 0,
  );
  if (!validOptions.length) return undefined;

  if (customValue !== null) {
    const customMatch = findMatchingOption(validOptions, [customValue]);
    if (customMatch) return customMatch;
  }

  const autocomplete = (select.getAttribute('autocomplete') || '').toLowerCase();
  const signal = buildClassificationSignal(select, doc);

  if (
    autocomplete === 'country' ||
    autocomplete === 'country-name' ||
    /\b(land|country)\b/.test(signal)
  ) {
    const countryCandidates =
      persona.countryCode === 'DE'
        ? ['DE', 'DEU', persona.country, 'Deutschland', 'Germany']
        : ['US', 'USA', persona.country, 'United States', 'United States of America'];
    const match = findMatchingOption(validOptions, countryCandidates);
    if (match) return match;
  }

  if (
    autocomplete === 'address-level1' ||
    /\b(bundesland|state|province|region|kanton)\b/.test(signal)
  ) {
    const match = findMatchingOption(validOptions, [persona.stateCode ?? '', persona.state ?? '']);
    if (match) return match;
  }

  if (
    autocomplete === 'honorific-prefix' ||
    /\b(anrede|salutation|honorific|titel|title)\b/.test(signal)
  ) {
    const sal = persona.salutation ?? '';
    const salCandidates = [sal, sal.replace(/\.$/, '')];
    const match = findMatchingOption(validOptions, salCandidates);
    if (match) return match;
  }

  return validOptions[0];
}

export function fillDocumentForms(
  doc: Document,
  persona: GeneratedPersona,
  options: FillOptions = {},
): FillSummary {
  const fillEmptyOnly = Boolean(options.fillEmptyOnly);
  const customFieldRules = options.customFieldRules ?? [];
  const inputs = Array.from(doc.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')).filter(
    isFillableElement,
  );

  const classified = inputs.map((el) => ({
    el,
    kind: classifyInputField(el, doc),
  }));

  const hasSeparateHouseNumber = classified.some((item) => item.kind === 'houseNumber');

  let filledCount = 0;
  let emailFilled = false;
  const handledRadioGroups = new Set<string>();

  for (const { el, kind } of classified) {
    if (el instanceof HTMLInputElement && el.type === 'checkbox') {
      if (!el.checked && (el.required || /\b(agb|terms|privacy|datenschutz|accept|consent)\b/.test(buildFieldSignal(el, doc)))) {
        el.checked = true;
        el.dispatchEvent(new Event('change', { bubbles: true }));
        filledCount++;
      }
      continue;
    }

    if (el instanceof HTMLInputElement && el.type === 'radio') {
      const groupName = el.name || el.id;
      if (groupName && !handledRadioGroups.has(groupName)) {
        handledRadioGroups.add(groupName);
        if (!el.checked) {
          el.checked = true;
          el.dispatchEvent(new Event('change', { bubbles: true }));
          filledCount++;
        }
      }
      continue;
    }

    if (fillEmptyOnly && el.value.trim().length > 0) {
      continue;
    }

    const customValue = matchCustomRuleValue(el, doc, customFieldRules);
    const nextValue = customValue !== null ? customValue : valueForKind(kind, persona, hasSeparateHouseNumber, el);
    if (nextValue === null) continue;

    setNativeValue(el, nextValue);
    filledCount++;
    if (kind === 'email') {
      emailFilled = true;
    }
  }

  // Handle <select> elements with persona-aware matching
  const selects = Array.from(doc.querySelectorAll<HTMLSelectElement>('select')).filter(isFillableElement);
  for (const select of selects) {
    if (fillEmptyOnly && select.value.trim().length > 0) continue;
    const customValue = matchCustomRuleValue(select, doc, customFieldRules);
    const matchedOption = pickSelectOption(select, doc, persona, customValue);
    if (matchedOption) {
      setNativeValue(select, matchedOption.value);
      filledCount++;
    }
  }

  return { filledCount, emailFilled };
}

export function fillEmailOnly(doc: Document, email: string): boolean {
  const active = doc.activeElement;
  if (active instanceof HTMLInputElement && isFillableElement(active)) {
    setNativeValue(active, email);
    return true;
  }

  const inputs = Array.from(doc.querySelectorAll<HTMLInputElement>('input')).filter(isFillableElement);
  const emailInput = inputs.find((input) => classifyInputField(input, doc) === 'email');
  if (emailInput) {
    setNativeValue(emailInput, email);
    return true;
  }

  return false;
}
