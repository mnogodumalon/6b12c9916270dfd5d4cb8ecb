import type { Buchungen, Lehrkraefte, Probestundenzeiten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface BuchungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Buchungen;
  /** N:1-Ziel „Lehrkraefte": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  lehrkraefteList: Lehrkraefte[];
  /** Klick auf die Lehrkraefte-Relation → overlay.push auf dessen Detail. */
  onOpenLehrkraefte?: (record: Lehrkraefte) => void;
  /** N:1-Ziel „Probestundenzeiten": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  probestundenzeitenList: Probestundenzeiten[];
  /** Klick auf die Probestundenzeiten-Relation → overlay.push auf dessen Detail. */
  onOpenProbestundenzeiten?: (record: Probestundenzeiten) => void;
}

export function BuchungenDetails({
  record,
  lehrkraefteList,
  onOpenLehrkraefte,
  probestundenzeitenList,
  onOpenProbestundenzeiten,
}: BuchungenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const lehrkraftTarget = lehrkraefteList.find(r => r.record_id === extractRecordId(record.fields.lehrkraft));
  const probestundenzeitTarget = probestundenzeitenList.find(r => r.record_id === extractRecordId(record.fields.probestundenzeit));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('buchungen', 'schueler_vorname')} value={record.fields.schueler_vorname} format="text" />
        <RecordField label={fieldLabel('buchungen', 'schueler_nachname')} value={record.fields.schueler_nachname} format="text" />
        <RecordField label={fieldLabel('buchungen', 'geburtsdatum')} value={record.fields.geburtsdatum} format="date" />
        <RecordField label={fieldLabel('buchungen', 'vorkenntnisse')} value={record.fields.vorkenntnisse} format="pill" />
        <RecordField label={fieldLabel('buchungen', 'bisher_gespielt')} value={record.fields.bisher_gespielt} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('buchungen', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('buchungen', 'telefon')} value={record.fields.telefon} format="text" />
        <RecordField label={fieldLabel('buchungen', 'eb_vorname')} value={record.fields.eb_vorname} format="text" />
        <RecordField label={fieldLabel('buchungen', 'eb_nachname')} value={record.fields.eb_nachname} format="text" />
        <RecordField label={fieldLabel('buchungen', 'einverstaendnis')} value={record.fields.einverstaendnis} format="bool" />
        <RecordField label={fieldLabel('buchungen', 'stattgefunden')} value={record.fields.stattgefunden} format="bool" />
        <RecordField label={fieldLabel('buchungen', 'vertrag_abgeschlossen')} value={record.fields.vertrag_abgeschlossen} format="bool" />
        <RecordField label={fieldLabel('buchungen', 'instrument')} value={record.fields.instrument} format="pill" />
        <RecordField label={fieldLabel('buchungen', 'termin')} value={record.fields.termin} format="datetime" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('buchungen', 'lehrkraft')}
          name={lehrkraftTarget ? (displayNameOf('lehrkraefte', lehrkraftTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[lehrkraftTarget?.fields.email].filter(Boolean).join(' · ') || undefined}
          onClick={lehrkraftTarget && onOpenLehrkraefte ? () => onOpenLehrkraefte!(lehrkraftTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('buchungen', 'probestundenzeit')}
          name={probestundenzeitTarget ? (displayNameOf('probestundenzeiten', probestundenzeitTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={undefined}
          onClick={probestundenzeitTarget && onOpenProbestundenzeiten ? () => onOpenProbestundenzeiten!(probestundenzeitTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.BUCHUNGEN} recordId={record.record_id} readOnly={!perms.canWrite('buchungen')} />
    </>
  );
}
