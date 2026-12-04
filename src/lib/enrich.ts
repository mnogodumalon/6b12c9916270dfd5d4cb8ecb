import type { EnrichedBuchungen, EnrichedProbestundenzeiten } from '@/types/enriched';
import type { Buchungen, Lehrkraefte, Probestundenzeiten } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface ProbestundenzeitenMaps {
  lehrkraefteMap: Map<string, Lehrkraefte>;
}

export function enrichProbestundenzeiten(
  probestundenzeiten: Probestundenzeiten[],
  maps: ProbestundenzeitenMaps
): EnrichedProbestundenzeiten[] {
  return probestundenzeiten.map(r => ({
    ...r,
    lehrkraftName: resolveDisplay(r.fields.lehrkraft, maps.lehrkraefteMap, 'vorname', 'nachname'),
  }));
}

interface BuchungenMaps {
  lehrkraefteMap: Map<string, Lehrkraefte>;
  probestundenzeitenMap: Map<string, Probestundenzeiten>;
}

export function enrichBuchungen(
  buchungen: Buchungen[],
  maps: BuchungenMaps
): EnrichedBuchungen[] {
  return buchungen.map(r => ({
    ...r,
    lehrkraftName: resolveDisplay(r.fields.lehrkraft, maps.lehrkraefteMap, 'vorname', 'nachname'),
    probestundenzeitName: resolveDisplay(r.fields.probestundenzeit, maps.probestundenzeitenMap, 'startzeit'),
  }));
}
