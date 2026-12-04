/**
 * Probestunde buchen — 7 Schritte + Prüfen (Büro bucht am Telefon für Interessierte).
 * Steps: 1) Instrument → 2) Lehrkraft → 3) Probestundenzeit → 4) Datum → 5) Angaben zum Schüler
 *        → 6) Vorkenntnisse (nur bei „fortgeschritten“) → 7) Erziehungsberechtigte (nur unter 18) → 8) Prüfen & buchen.
 * Reads: lehrkraefte, probestundenzeiten, sperrzeiten, buchungen (Belegung). Writes: buchungen (über den Flow-Hook).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, Field, ChoiceGroup, StepNav, SummaryStep, SuccessStep.
 */
import { useMemo, useRef, useState } from 'react';
import { addDays, addHours, differenceInYears, format, getDay, parseISO } from 'date-fns';
import { IconCalendarEvent, IconCheck } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { ChoiceGroup } from '@/components/blocks/ChoiceGroup';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldLookup, fieldLookups, fieldRef, fieldText, useLiveList } from '@/lib/journey';
import type { StepForm } from '@/lib/journey';
import { useProbestundeBuchenFlow } from '@/lib/journey/flows/ProbestundeBuchen';
import { dateFnsLocale, tx } from '@/i18n';

const WEEKDAY_INDEX: Record<string, number> = {
  montag: 1, dienstag: 2, mittwoch: 3, donnerstag: 4, freitag: 5, samstag: 6,
};

function keyOf(v: unknown): string | null {
  if (typeof v === 'string') return v || null;
  if (v && typeof v === 'object' && 'key' in v) return String((v as { key: unknown }).key) || null;
  return null;
}

function ageOn(birth: unknown, on: Date): number | null {
  if (typeof birth !== 'string' || !birth) return null;
  const d = parseISO(birth.slice(0, 10));
  return Number.isNaN(d.getTime()) ? null : differenceInYears(on, d);
}

function timeOf(startzeit: string): string {
  const m = startzeit.match(/(\d{1,2})[:.](\d{2})/);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '00:00';
}

export default function ProbestundeBuchenPage() {
  const [step, setStep] = useState(1);
  const formRef = useRef<StepForm<'buchungen'> | null>(null);

  const flow = useProbestundeBuchenFlow({
    steps: {
      instrument: 1, lehrkraft: 2, probestundenzeit: 3, termin: 4,
      schueler_vorname: 5, schueler_nachname: 5, geburtsdatum: 5, vorkenntnisse: 5, email: 5, telefon: 5,
      bisher_gespielt: 6, eb_vorname: 7, eb_nachname: 7, einverstaendnis: 7,
    },
    items: {
      lehrkraft: r => ({
        id: r.id,
        title: `${fieldText(r, 'vorname')} ${fieldText(r, 'nachname')}`.trim(),
        subtitle: fieldLookups(r, 'instrumente').map(i => i.label).join(', '),
      }),
      probestundenzeit: r => ({
        id: r.id,
        title: tx`${fieldLookup(r, 'wochentag')?.label ?? ''}, ${fieldText(r, 'startzeit')} Uhr`,
        subtitle: fieldLookup(r, 'instrument')?.label,
      }),
    },
    where: {
      lehrkraft: r => {
        const inst = keyOf(formRef.current?.get('instrument'));
        if (!inst) return true;
        return r.fields.aktiv === true && fieldLookups(r, 'instrumente').some(i => i.key === inst);
      },
      probestundenzeit: r => {
        const inst = keyOf(formRef.current?.get('instrument'));
        const lk = formRef.current?.get('lehrkraft');
        if (!inst || typeof lk !== 'string') return true;
        return fieldRef(r, 'lehrkraft') === lk && fieldLookup(r, 'instrument')?.key === inst;
      },
    },
    check: async ({ port }) => {
      const f = formRef.current;
      if (!f) return null;
      const terminRaw = String(f.get('termin') ?? '');
      const inst = keyOf(f.get('instrument'));
      const termin = parseISO(terminRaw);
      const now = new Date();
      if (Number.isNaN(termin.getTime()) || termin < addHours(now, 48) || termin > addDays(now, 42)) {
        return tx('Buchen ist frühestens 48 Stunden vorher und höchstens 6 Wochen im Voraus möglich.');
      }
      const age = ageOn(f.get('geburtsdatum'), now);
      const minAge = inst === 'schlagzeug' ? 8 : 5;
      if (age !== null && age < minAge) {
        return tx('Schlagzeug ist erst ab 8 Jahren möglich, alle anderen Instrumente ab 5 Jahren.');
      }
      const all = await port.list('buchungen');
      if (all.some(b => String(b.fields.termin ?? '').slice(0, 16) === terminRaw.slice(0, 16))) {
        return tx('Dieser Termin ist leider schon vergeben.');
      }
      const vn = String(f.get('schueler_vorname') ?? '').trim().toLowerCase();
      const nn = String(f.get('schueler_nachname') ?? '').trim().toLowerCase();
      const gb = String(f.get('geburtsdatum') ?? '').slice(0, 10);
      const dup = all.some(b =>
        fieldText(b, 'schueler_vorname').trim().toLowerCase() === vn &&
        fieldText(b, 'schueler_nachname').trim().toLowerCase() === nn &&
        String(b.fields.geburtsdatum ?? '').slice(0, 10) === gb &&
        fieldLookup(b, 'instrument')?.key === inst);
      if (dup) return tx('Dieses Kind hatte für dieses Instrument schon eine kostenlose Probestunde.');
      return null;
    },
  });
  const f = flow.forms.buchungen;
  formRef.current = f;

  const sperr = useLiveList(flow.port, 'sperrzeiten', { intervalMs: 0 });
  const gebucht = useLiveList(flow.port, 'buchungen', { intervalMs: 0 });

  const instrumentKey = keyOf(f.get('instrument'));
  const lehrkraftId = typeof f.get('lehrkraft') === 'string' ? (f.get('lehrkraft') as string) : null;
  const zeitId = typeof f.get('probestundenzeit') === 'string' ? (f.get('probestundenzeit') as string) : null;
  const zeit = zeitId ? flow.picks.probestundenzeit.recordOf(zeitId) : undefined;
  const termin = f.input<string>('termin');

  const fortgeschritten = keyOf(f.get('vorkenntnisse')) === 'fortgeschritten';
  const age = ageOn(f.get('geburtsdatum'), new Date());
  const minderjaehrig = age !== null && age < 18;

  const dates = useMemo(() => {
    if (!zeit) return [];
    const wd = WEEKDAY_INDEX[fieldLookup(zeit, 'wochentag')?.key ?? ''];
    if (!wd) return [];
    const hhmm = timeOf(fieldText(zeit, 'startzeit'));
    const now = new Date();
    const earliest = addHours(now, 48);
    const latest = addDays(now, 42);
    const taken = new Set(gebucht.records.map(b => String(b.fields.termin ?? '').slice(0, 16)));
    const out: { iso: string; day: Date }[] = [];
    for (let i = 0; i <= 43; i++) {
      const day = addDays(now, i);
      if (getDay(day) !== wd) continue;
      const dayKey = format(day, 'yyyy-MM-dd');
      const iso = `${dayKey}T${hhmm}`;
      const at = parseISO(iso);
      if (at < earliest || at > latest) continue;
      const blocked = sperr.records.some(s => {
        const from = String(s.fields.startdatum ?? '').slice(0, 10);
        const to = String(s.fields.enddatum ?? '').slice(0, 10) || from;
        return from !== '' && dayKey >= from && dayKey <= to;
      });
      if (blocked || taken.has(iso)) continue;
      out.push({ iso, day });
    }
    return out;
  }, [zeit, sperr.records, gebucht.records]);

  const locale = dateFnsLocale();
  const instrumentProps = f.choice('instrument');
  const lehrkraftPick = flow.pick('lehrkraft');
  const zeitPick = flow.pick('probestundenzeit');

  const clearFrom = (level: 'lehrkraft' | 'zeit' | 'termin') => {
    if (level === 'lehrkraft') {
      if (lehrkraftId) f.set('lehrkraft', '', '');
    }
    if (level === 'lehrkraft' || level === 'zeit') {
      if (zeitId) f.set('probestundenzeit', '', '');
    }
    if (f.get('termin')) f.date('termin').onChange(null);
  };

  return (
    <IntentWizardShell
      title={tx('Probestunde buchen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Für eine interessierte Person eine kostenlose Probestunde im Büro buchen.'),
        needs: [tx('Gewünschtes Instrument'), tx('Name und Geburtsdatum des Schülers'), tx('E-Mail und Telefon')],
      }}
    >
      <WizardStep label={tx('Instrument')} description={tx('Welches Instrument möchte die Person ausprobieren?')}>
        <div className="space-y-4">
          <Field form={f} name="instrument">
            <ChoiceGroup
              {...instrumentProps}
              onChange={k => {
                if (k !== instrumentKey) clearFrom('lehrkraft');
                instrumentProps.onChange(k);
              }}
            />
          </Field>
          <StepNav hideBack onNext={() => flow.validateStep(1)} nextStepLabel={tx('Lehrkraft')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Lehrkraft')} description={tx('Wer unterrichtet dieses Instrument? Nur aktive Lehrkräfte werden angezeigt.')} needs={['instrument']}>
        <EntitySelectStep
          {...flow.picks.lehrkraft.select}
          {...lehrkraftPick}
          avatar="initials"
          searchPlaceholder={tx('Name der Lehrkraft …')}
          emptyText={tx('Für dieses Instrument ist keine aktive Lehrkraft eingetragen.')}
          onSelect={id => {
            if (id !== lehrkraftId) clearFrom('zeit');
            lehrkraftPick.onSelect(id);
          }}
        />
      </WizardStep>

      <WizardStep label={tx('Zeit')} description={tx('Welche Probestundenzeit der Lehrkraft passt?')} needs={['lehrkraft']}>
        <EntitySelectStep
          {...flow.picks.probestundenzeit.select}
          {...zeitPick}
          avatar="none"
          emptyText={tx('Diese Lehrkraft hat für das Instrument keine freie Probestundenzeit.')}
          onSelect={id => {
            if (id !== zeitId) clearFrom('termin');
            zeitPick.onSelect(id);
          }}
        />
      </WizardStep>

      <WizardStep label={tx('Datum')} description={tx('Welcher Termin? Frühestens in 48 Stunden, höchstens in 6 Wochen — Sperrzeiten und vergebene Termine fehlen.')} needs={['probestundenzeit']}>
        <div className="space-y-4">
          <Field form={f} name="termin">
            {!zeit ? (
              <p className="text-sm text-muted-foreground">{tx('Termine werden geladen …')}</p>
            ) : dates.length === 0 ? (
              <p className="rounded-xl border border-border bg-muted p-4 text-sm text-muted-foreground">
                {tx('In den nächsten 6 Wochen ist an diesem Wochentag kein Termin frei. Bitte eine andere Zeit wählen.')}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {dates.map(d => {
                  const active = termin.value === d.iso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => termin.choose(d.iso, format(d.day, 'dd.MM.yyyy'))}
                      aria-pressed={active}
                      className={`flex min-w-0 items-center gap-3 overflow-hidden rounded-xl border p-3 text-left transition-colors ${
                        active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted'
                      }`}
                    >
                      {active ? <IconCheck size={18} className="shrink-0" /> : <IconCalendarEvent size={18} className="shrink-0 text-muted-foreground" />}
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{format(d.day, 'EEEE, dd. MMMM yyyy', { locale })}</span>
                        <span className="block text-xs opacity-80">{tx`${d.iso.slice(11, 16)} Uhr`}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </Field>
          <StepNav onNext={() => flow.validateStep(4)} nextStepLabel={tx('Angaben zum Schüler')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Schüler')} description={tx('Name, Geburtsdatum und Kontaktdaten des Schülers.')}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Bound form={f} name="schueler_vorname" />
            <Bound form={f} name="schueler_nachname" />
          </div>
          <Bound form={f} name="geburtsdatum" />
          <Bound form={f} name="vorkenntnisse" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Bound form={f} name="email" />
            <Bound form={f} name="telefon" />
          </div>
          <StepNav
            onNext={() => {
              const ok = flow.validateStep(5);
              if (!ok) return ok;
              const a = ageOn(f.get('geburtsdatum'), new Date());
              const minAge = instrumentKey === 'schlagzeug' ? 8 : 5;
              if (a !== null && a < minAge) {
                return tx('Schlagzeug ist erst ab 8 Jahren möglich, alle anderen Instrumente ab 5 Jahren.');
              }
              return true;
            }}
            nextStepLabel={fortgeschritten ? tx('Vorkenntnisse') : minderjaehrig ? tx('Erziehungsberechtigte') : tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Vorkenntnisse')} description={tx('Was hat die Person bisher gespielt?')} enabledIf={fortgeschritten}>
        <div className="space-y-4">
          <Bound form={f} name="bisher_gespielt" rows={4} />
          <StepNav
            onNext={() => {
              if (!String(f.get('bisher_gespielt') ?? '').trim()) return tx('Bitte kurz eintragen, was bisher gespielt wurde.');
              return flow.validateStep(6);
            }}
            nextStepLabel={minderjaehrig ? tx('Erziehungsberechtigte') : tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Erziehungsberechtigte')} description={tx('Der Schüler ist unter 18 — wer ist erziehungsberechtigt?')} enabledIf={minderjaehrig}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Bound form={f} name="eb_vorname" />
            <Bound form={f} name="eb_nachname" />
          </div>
          <Bound form={f} name="einverstaendnis" />
          <StepNav
            onNext={() => {
              if (!String(f.get('eb_vorname') ?? '').trim() || !String(f.get('eb_nachname') ?? '').trim()) {
                return tx('Bitte Vor- und Nachname des Erziehungsberechtigten eintragen.');
              }
              if (f.get('einverstaendnis') !== true) {
                return tx('Das Einverständnis des Erziehungsberechtigten muss bestätigt sein.');
              }
              return flow.validateStep(7);
            }}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            confirmLabel={tx('Probestunde buchen')}
            whatHappensNext={tx('Die Probestunde wird gebucht und der Termin ist für andere nicht mehr frei.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          title={tx('Probestunde gebucht')}
          whatHappensNext={tx('Bitte dem Schüler Termin, Lehrkraft und Instrument bestätigen.')}
          next={[{ label: tx('Zum Dashboard'), href: '#/' }]}
        />
      )}
    </IntentWizardShell>
  );
}
