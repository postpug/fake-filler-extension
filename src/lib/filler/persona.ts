import type { FillerLocale, GeneratedPersona } from '../platform/storage';

interface LocaleDataset {
  salutations: string[];
  firstNames: string[];
  lastNames: string[];
  streets: string[];
  addressLine2s: string[];
  cities: Array<{ city: string; postalCode: string; state: string; stateCode: string }>;
  companies: string[];
  jobTitles: string[];
  country: string;
  countryCode: string;
  phonePrefix: string;
  bic: string;
}

const DATASETS: Record<FillerLocale, LocaleDataset> = {
  'de-DE': {
    salutations: ['Herr', 'Frau'],
    firstNames: ['Lena', 'Maximilian', 'Sophie', 'Jonas', 'Hannah', 'Lukas', 'Mia', 'Felix', 'Clara', 'Paul'],
    lastNames: ['Weber', 'Mueller', 'Schneider', 'Fischer', 'Meyer', 'Wagner', 'Becker', 'Hoffmann', 'Schulz', 'Koch'],
    streets: ['Hauptstrasse', 'Gartenweg', 'Lindenallee', 'Bahnhofstrasse', 'Bergstrasse', 'Schulstrasse', 'Ahornweg', 'Kirchplatz'],
    addressLine2s: ['2. OG', '3. OG', 'Aufgang B', 'Etage 4', 'Hinterhaus'],
    cities: [
      { city: 'Berlin', postalCode: '10115', state: 'Berlin', stateCode: 'BE' },
      { city: 'Muenchen', postalCode: '80331', state: 'Bayern', stateCode: 'BY' },
      { city: 'Hamburg', postalCode: '20095', state: 'Hamburg', stateCode: 'HH' },
      { city: 'Koeln', postalCode: '50667', state: 'Nordrhein-Westfalen', stateCode: 'NW' },
      { city: 'Frankfurt am Main', postalCode: '60311', state: 'Hessen', stateCode: 'HE' },
      { city: 'Stuttgart', postalCode: '70173', state: 'Baden-Wuerttemberg', stateCode: 'BW' },
      { city: 'Leipzig', postalCode: '04109', state: 'Sachsen', stateCode: 'SN' },
    ],
    companies: ['Nordlicht GmbH', 'Alpenwerk AG', 'Rheinblick Digital GmbH', 'Elbe Systems GmbH', 'Werkstatt Cloud UG'],
    jobTitles: ['Geschaeftsfuehrer', 'Technischer Leiter', 'Produktmanager', 'Softwareentwickler', 'Teamleiter Einkauf'],
    country: 'Deutschland',
    countryCode: 'DE',
    phonePrefix: '+49 151',
    bic: 'COBADEFFXXX',
  },
  'en-US': {
    salutations: ['Mr.', 'Ms.'],
    firstNames: ['Emma', 'Liam', 'Olivia', 'Noah', 'Ava', 'Ethan', 'Sophia', 'Lucas', 'Maya', 'Owen'],
    lastNames: ['Miller', 'Parker', 'Brooks', 'Carter', 'Hayes', 'Bennett', 'Reed', 'Collins', 'Foster', 'Grant'],
    streets: ['Oak Street', 'Maple Avenue', 'Cedar Lane', 'Pinecrest Road', 'Parkview Drive', 'Elm Court', 'Riverbend Way'],
    addressLine2s: ['Suite 200', 'Apt 4B', 'Floor 3', 'Unit 12', 'Building B'],
    cities: [
      { city: 'Austin', postalCode: '78701', state: 'Texas', stateCode: 'TX' },
      { city: 'Seattle', postalCode: '98101', state: 'Washington', stateCode: 'WA' },
      { city: 'Denver', postalCode: '80202', state: 'Colorado', stateCode: 'CO' },
      { city: 'Boston', postalCode: '02108', state: 'Massachusetts', stateCode: 'MA' },
      { city: 'Portland', postalCode: '97204', state: 'Oregon', stateCode: 'OR' },
      { city: 'Chicago', postalCode: '60601', state: 'Illinois', stateCode: 'IL' },
    ],
    companies: ['Acme Cloud Inc.', 'Northstar Labs LLC', 'Pinecone Systems Inc.', 'Harborline Tech', 'Summit Works Co.'],
    jobTitles: ['Engineering Manager', 'Product Manager', 'Senior Software Engineer', 'Operations Lead', 'Head of QA'],
    country: 'United States',
    countryCode: 'US',
    phonePrefix: '+1 415',
    bic: 'CHASUS33XXX',
  },
};

function randomInt(maxExclusive: number): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function pick<T>(items: T[]): T {
  return items[randomInt(items.length)];
}

function randomDigits(length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += String(randomInt(10));
  }
  return out;
}

function mod97(numericString: string): number {
  let remainder = 0;
  for (let i = 0; i < numericString.length; i++) {
    remainder = (remainder * 10 + Number(numericString[i])) % 97;
  }
  return remainder;
}

/**
 * Generates a syntactically valid German SEPA test IBAN with a correct ISO 7064 Mod-97-10 checksum.
 */
export function generateGermanTestIban(accountDigits = randomDigits(10)): string {
  const bankCode = '37040044';
  const normalizedAccount = accountDigits.replace(/\D/g, '').padStart(10, '0').slice(0, 10);
  // 'DE' -> D=13, E=14, plus '00' for check digit calculation
  const rearranged = `${bankCode}${normalizedAccount}131400`;
  const checkDigits = String(98 - mod97(rearranged)).padStart(2, '0');
  return `DE${checkDigits}${bankCode}${normalizedAccount}`;
}

export function generateVatId(locale: FillerLocale): string {
  const firstDigit = String(1 + randomInt(9));
  const rest = randomDigits(8);
  return locale === 'de-DE' ? `DE${firstDigit}${rest}` : `US${firstDigit}${rest}`;
}

export function generateTaxId(locale: FillerLocale): string {
  if (locale === 'de-DE') {
    return `${1 + randomInt(9)}${randomDigits(2)}/${randomDigits(3)}/${randomDigits(5)}`;
  }
  return `${10 + randomInt(89)}-${randomDigits(7)}`;
}

export function generateCommercialRegister(locale: FillerLocale): string {
  if (locale === 'de-DE') {
    return `HRB ${10000 + randomInt(89999)} B`;
  }
  return `C${1000000 + randomInt(8999999)}`;
}

export function slugifyEmailTag(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Builds a unique email address using PostPug plus-addressing when a sandbox
 * email is configured (e.g. `staging-a1b2+lena-weber-4821@sandbox.postpug.io`),
 * or falls back to an RFC 2606 `@example.org` address when unauthenticated.
 */
export function buildTestEmail(
  sandboxEmail: string,
  firstName: string,
  lastName: string,
  suffix = randomDigits(4),
): { email: string; usesPostPugSandbox: boolean } {
  const tag = `${slugifyEmailTag(firstName)}-${slugifyEmailTag(lastName)}-${suffix}`;
  const trimmed = sandboxEmail.trim();
  const atIndex = trimmed.indexOf('@');

  if (atIndex > 0 && atIndex < trimmed.length - 1) {
    const rawLocal = trimmed.slice(0, atIndex);
    const domain = trimmed.slice(atIndex + 1);
    // Strip any existing +tag so we never produce double plus tags
    const baseLocal = rawLocal.split('+')[0];
    return {
      email: `${baseLocal}+${tag}@${domain}`,
      usesPostPugSandbox: true,
    };
  }

  return {
    email: `${tag}@example.org`,
    usesPostPugSandbox: false,
  };
}

export function generateStrongPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*';
  const all = upper + lower + digits + symbols;

  const chars = [
    upper[randomInt(upper.length)],
    upper[randomInt(upper.length)],
    lower[randomInt(lower.length)],
    lower[randomInt(lower.length)],
    digits[randomInt(digits.length)],
    digits[randomInt(digits.length)],
    symbols[randomInt(symbols.length)],
  ];
  while (chars.length < 14) {
    chars.push(all[randomInt(all.length)]);
  }
  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function generatePersona(options: {
  locale: FillerLocale;
  sandboxEmail?: string;
}): GeneratedPersona {
  const dataset = DATASETS[options.locale] ?? DATASETS['de-DE'];
  const salutation = pick(dataset.salutations);
  const firstName = pick(dataset.firstNames);
  const lastName = pick(dataset.lastNames);
  const fullName = `${firstName} ${lastName}`;
  const suffix = randomDigits(4);
  const { email, usesPostPugSandbox } = buildTestEmail(
    options.sandboxEmail ?? '',
    firstName,
    lastName,
    suffix,
  );
  const street = pick(dataset.streets);
  const houseNumber = String(1 + randomInt(148));
  const location = pick(dataset.cities);
  const birthYear = 1978 + randomInt(25);
  const birthMonth = String(1 + randomInt(12)).padStart(2, '0');
  const birthDay = String(1 + randomInt(28)).padStart(2, '0');
  const username = `${slugifyEmailTag(firstName)}.${slugifyEmailTag(lastName)}${suffix.slice(0, 2)}`;

  return {
    salutation,
    firstName,
    lastName,
    fullName,
    username,
    email,
    password: generateStrongPassword(),
    phone: `${dataset.phonePrefix} ${randomDigits(3)} ${randomDigits(4)}`,
    company: pick(dataset.companies),
    jobTitle: pick(dataset.jobTitles),
    vatId: generateVatId(options.locale),
    taxId: generateTaxId(options.locale),
    commercialRegister: generateCommercialRegister(options.locale),
    street,
    houseNumber,
    streetAddress: options.locale === 'de-DE' ? `${street} ${houseNumber}` : `${houseNumber} ${street}`,
    addressLine2: pick(dataset.addressLine2s),
    postalCode: location.postalCode,
    city: location.city,
    state: location.state,
    stateCode: location.stateCode,
    country: dataset.country,
    countryCode: dataset.countryCode,
    birthDate: `${birthYear}-${birthMonth}-${birthDay}`,
    website: `https://${slugifyEmailTag(lastName)}.example`,
    iban: generateGermanTestIban(),
    bic: dataset.bic,
    accountHolder: fullName,
    locale: options.locale,
    usesPostPugSandbox,
    generatedAt: new Date().toISOString(),
  };
}
