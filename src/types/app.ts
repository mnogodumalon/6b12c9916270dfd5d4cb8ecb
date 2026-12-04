import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Lehrkraefte {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    email?: string;
    instrumente?: LookupValue[];
    aktiv?: boolean;
  };
}

export interface Probestundenzeiten {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    lehrkraft?: RecordUrl; // applookup -> URL zu 'Lehrkraefte' Record
    instrument?: LookupValue;
    wochentag?: LookupValue;
    startzeit?: string;
  };
}

export interface Sperrzeiten {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    bezeichnung?: string;
    startdatum?: string; // Format: YYYY-MM-DD oder ISO String
    enddatum?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface Buchungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    schueler_vorname?: string;
    schueler_nachname?: string;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    vorkenntnisse?: LookupValue;
    bisher_gespielt?: string;
    email?: string;
    telefon?: string;
    eb_vorname?: string;
    eb_nachname?: string;
    einverstaendnis?: boolean;
    stattgefunden?: boolean;
    vertrag_abgeschlossen?: boolean;
    instrument?: LookupValue;
    lehrkraft?: RecordUrl; // applookup -> URL zu 'Lehrkraefte' Record
    probestundenzeit?: RecordUrl; // applookup -> URL zu 'Probestundenzeiten' Record
    termin?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export const APP_IDS = {
  LEHRKRAEFTE: '6b12c97a2cd78030db5de831',
  PROBESTUNDENZEITEN: '6b12c97de33046789ab7b84b',
  SPERRZEITEN: '6b12c97ee624c5baa117b8c3',
  BUCHUNGEN: '6b12c97ebbcaa6e7b3454b21',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'lehrkraefte': {
    instrumente: [{ key: "klavier", get label() { return lookupLabel('lehrkraefte', 'instrumente', "klavier") ?? "Klavier"; } }, { key: "gitarre", get label() { return lookupLabel('lehrkraefte', 'instrumente', "gitarre") ?? "Gitarre"; } }, { key: "geige", get label() { return lookupLabel('lehrkraefte', 'instrumente', "geige") ?? "Geige"; } }, { key: "schlagzeug", get label() { return lookupLabel('lehrkraefte', 'instrumente', "schlagzeug") ?? "Schlagzeug"; } }, { key: "gesang", get label() { return lookupLabel('lehrkraefte', 'instrumente', "gesang") ?? "Gesang"; } }],
  },
  'probestundenzeiten': {
    instrument: [{ key: "klavier", get label() { return lookupLabel('probestundenzeiten', 'instrument', "klavier") ?? "Klavier"; } }, { key: "gitarre", get label() { return lookupLabel('probestundenzeiten', 'instrument', "gitarre") ?? "Gitarre"; } }, { key: "geige", get label() { return lookupLabel('probestundenzeiten', 'instrument', "geige") ?? "Geige"; } }, { key: "schlagzeug", get label() { return lookupLabel('probestundenzeiten', 'instrument', "schlagzeug") ?? "Schlagzeug"; } }, { key: "gesang", get label() { return lookupLabel('probestundenzeiten', 'instrument', "gesang") ?? "Gesang"; } }],
    wochentag: [{ key: "montag", get label() { return lookupLabel('probestundenzeiten', 'wochentag', "montag") ?? "Montag"; } }, { key: "dienstag", get label() { return lookupLabel('probestundenzeiten', 'wochentag', "dienstag") ?? "Dienstag"; } }, { key: "mittwoch", get label() { return lookupLabel('probestundenzeiten', 'wochentag', "mittwoch") ?? "Mittwoch"; } }, { key: "donnerstag", get label() { return lookupLabel('probestundenzeiten', 'wochentag', "donnerstag") ?? "Donnerstag"; } }, { key: "freitag", get label() { return lookupLabel('probestundenzeiten', 'wochentag', "freitag") ?? "Freitag"; } }, { key: "samstag", get label() { return lookupLabel('probestundenzeiten', 'wochentag', "samstag") ?? "Samstag"; } }],
  },
  'buchungen': {
    vorkenntnisse: [{ key: "keine", get label() { return lookupLabel('buchungen', 'vorkenntnisse', "keine") ?? "Keine"; } }, { key: "etwas", get label() { return lookupLabel('buchungen', 'vorkenntnisse', "etwas") ?? "Etwas"; } }, { key: "fortgeschritten", get label() { return lookupLabel('buchungen', 'vorkenntnisse', "fortgeschritten") ?? "Fortgeschritten"; } }],
    instrument: [{ key: "klavier", get label() { return lookupLabel('buchungen', 'instrument', "klavier") ?? "Klavier"; } }, { key: "gitarre", get label() { return lookupLabel('buchungen', 'instrument', "gitarre") ?? "Gitarre"; } }, { key: "geige", get label() { return lookupLabel('buchungen', 'instrument', "geige") ?? "Geige"; } }, { key: "schlagzeug", get label() { return lookupLabel('buchungen', 'instrument', "schlagzeug") ?? "Schlagzeug"; } }, { key: "gesang", get label() { return lookupLabel('buchungen', 'instrument', "gesang") ?? "Gesang"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'lehrkraefte': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'instrumente': 'multiplelookup/checkbox',
    'aktiv': 'bool',
  },
  'probestundenzeiten': {
    'lehrkraft': 'applookup/select',
    'instrument': 'lookup/select',
    'wochentag': 'lookup/select',
    'startzeit': 'string/text',
  },
  'sperrzeiten': {
    'bezeichnung': 'string/text',
    'startdatum': 'date/date',
    'enddatum': 'date/date',
  },
  'buchungen': {
    'schueler_vorname': 'string/text',
    'schueler_nachname': 'string/text',
    'geburtsdatum': 'date/date',
    'vorkenntnisse': 'lookup/radio',
    'bisher_gespielt': 'string/textarea',
    'email': 'string/email',
    'telefon': 'string/tel',
    'eb_vorname': 'string/text',
    'eb_nachname': 'string/text',
    'einverstaendnis': 'bool',
    'stattgefunden': 'bool',
    'vertrag_abgeschlossen': 'bool',
    'instrument': 'lookup/radio',
    'lehrkraft': 'applookup/select',
    'probestundenzeit': 'applookup/select',
    'termin': 'date/datetimeminute',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateLehrkraefte = StripLookup<Lehrkraefte['fields']>;
export type CreateProbestundenzeiten = StripLookup<Probestundenzeiten['fields']>;
export type CreateSperrzeiten = StripLookup<Sperrzeiten['fields']>;
export type CreateBuchungen = StripLookup<Buchungen['fields']>;