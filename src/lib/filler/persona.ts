import type { FillerLocale, GeneratedPersona } from '../platform/storage';

interface LocaleDataset {
  firstNames: string[];
  lastNames: string[];
  streets: string[];
  cities: Array<{ city: string; postalCode: string }>;
  companies: string[];
  country: string;
  phonePrefix: string;
}

const DATASETS: Record<FillerLocale, LocaleDataset> = {
  'de-DE': {
    firstNames: ['Lena', 'Maximilian', 'Sophie', 'Jonas', 'Hannah', 'Lukas', 'Mia', 'Felix', 'Clara', 'Paul'],
    lastNames: ['Weber', 'Mueller', 'Schneider', 'Fischer', 'Meyer', 'Wagner', 'Becker', 'Hoffmann', 'Schulz', 'Koch'],
    streets: ['Hauptstrasse', 'Gartenweg', 'Lindenallee', 'Bahnhofstrasse', 'Bergstrasse', 'Schulstrasse', 'Ahornweg', 'Kirchplatz'],
    cities: [
      { city: 'Berlin', postalCode: '10115' },
      { city: 'Muenchen', postalCode: '80331' },
      { city: 'Hamburg', postalCode: '20095' },
      { city: 'Koeln', postalCode: '50667' },
      { city: 'Frankfurt am Main', postalCode: '60311' },
      { city: 'Stuttgart', postalCode: '70173' },
      { city: 'Leipzig', postalCode: '04109' },
    ],
    companies: ['Nordlicht GmbH', 'Alpenwerk AG', 'Rheinblick Digital GmbH', 'Elbe Systems GmbH', 'Werkstatt Cloud UG'],
    country: 'Deutschland',
    phonePrefix: '+49 151',
  },
  'en-US': {
    firstNames: ['Emma', 'Liam', 'Olivia', 'Noah', 'Ava', 'Ethan', 'Sophia', 'Lucas', 'Maya', 'Owen'],
    lastNames: ['Miller', 'Parker', 'Brooks', 'Carter', 'Hayes', 'Bennett', 'Reed', 'Collins', 'Foster', 'Grant'],
    streets: ['Oak Street', 'Maple Avenue', 'Cedar Lane', 'Pinecrest Road', 'Parkview Drive', 'Elm Court', 'Riverbend Way'],
    cities: [
      { city: 'Austin', postalCode: '78701' },
      { city: 'Seattle', postalCode: '98101' },
      { city: 'Denver', postalCode: '80202' },
      { city: 'Boston', postalCode: '02108' },
      { city: 'Portland', postalCode: '97204' },
      { city: 'Chicago', postalCode: '60601' },
    ],
    companies: ['Acme Cloud Inc.', 'Northstar Labs LLC', 'Pinecone Systems Inc.', 'Harborline Tech', 'Summit Works Co.'],
    country: 'United States',
    phonePrefix: '+1 415',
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
  const firstName = pick(dataset.firstNames);
  const lastName = pick(dataset.lastNames);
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
    firstName,
    lastName,
    fullName: `${firstName} ${lastName}`,
    username,
    email,
    password: generateStrongPassword(),
    phone: `${dataset.phonePrefix} ${randomDigits(3)} ${randomDigits(4)}`,
    company: pick(dataset.companies),
    street,
    houseNumber,
    streetAddress: options.locale === 'de-DE' ? `${street} ${houseNumber}` : `${houseNumber} ${street}`,
    postalCode: location.postalCode,
    city: location.city,
    country: dataset.country,
    birthDate: `${birthYear}-${birthMonth}-${birthDay}`,
    website: `https://${slugifyEmailTag(lastName)}.example`,
    locale: options.locale,
    usesPostPugSandbox,
    generatedAt: new Date().toISOString(),
  };
}
