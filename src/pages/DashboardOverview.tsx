import { useMemo, useState } from 'react';
import { addMinutes, format, parseISO, startOfWeek, addDays } from 'date-fns';
import { IconCalendarPlus, IconClockCheck, IconFileOff, IconUsers, IconBan, IconPlus } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { EnrichedBuchungen } from '@/types/enriched';
import { extractRecordId } from '@/services/livingAppsService';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { useClock, gruss, namen } from '@/lib/polish';
import { countOf } from '@/config/plan';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { CalendarWidget, type CalendarEvent, type CalendarTone } from '@/components/widgets/CalendarWidget';
import { Button } from '@/components/ui/button';

type Filter = 'all' | 'offen';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { lehrkraefte, sperrzeiten } = data;
  const crud = useEntityCrud(data);
  const buchungen: EnrichedBuchungen[] = crud.enriched.buchungen;

  const clock = useClock();
  const nowKey = format(clock, "yyyy-MM-dd'T'HH:mm");
  const [teacher, setTeacher] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [range, setRange] = useState<{ from: number; to: number }>(() => {
    const s = startOfWeek(new Date(), { weekStartsOn: 1 });
    return { from: s.getTime(), to: addDays(s, 7).getTime() };
  });

  const timeFmt = (iso?: string) =>
    iso ? format(parseISO(iso), 'EEE d.M. HH:mm', { locale: dateFnsLocale() }) : '';
  const studentName = (b: EnrichedBuchungen) =>
    `${b.fields.schueler_vorname ?? ''} ${b.fields.schueler_nachname ?? ''}`.trim();
  const teacherId = (b: EnrichedBuchungen) => extractRecordId(b.fields.lehrkraft) ?? '';

  const sorted = useMemo(
    () => buchungen.filter(b => !!b.fields.termin).sort((a, b) => (a.fields.termin! < b.fields.termin! ? -1 : 1)),
    [buchungen],
  );
  const teacherCounts = useMemo(() => {
    const m = new Map<string, number>();
    sorted.forEach(b => m.set(teacherId(b), (m.get(teacherId(b)) ?? 0) + 1));
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sorted]);

  const isOverdue = (b: EnrichedBuchungen) => !b.fields.stattgefunden && b.fields.termin! < nowKey;
  const toCapture = sorted.filter(isOverdue);
  const unmarked = sorted.filter(b => !b.fields.stattgefunden);
  const noContract = sorted.filter(b => b.fields.stattgefunden && !b.fields.vertrag_abgeschlossen);
  const held = sorted.filter(b => b.fields.stattgefunden);
  const contracts = held.filter(b => b.fields.vertrag_abgeschlossen);
  const weekCount = sorted.filter(b => {
    const t = parseISO(b.fields.termin!).getTime();
    return t >= range.from && t <= range.to;
  }).length;

  const visible = sorted.filter(b => {
    if (teacher && teacherId(b) !== teacher) return false;
    if (filter === 'offen' && !isOverdue(b)) return false;
    return true;
  });

  const toneOf = (b: EnrichedBuchungen): CalendarTone => {
    if (b.fields.stattgefunden) return b.fields.vertrag_abgeschlossen ? 'success' : 'warning';
    return isOverdue(b) ? 'destructive' : 'primary';
  };

  const events: CalendarEvent[] = [
    ...visible.map(b => ({
      id: `buchung:${b.record_id}`,
      start: b.fields.termin!,
      end: format(addMinutes(parseISO(b.fields.termin!), 30), "yyyy-MM-dd'T'HH:mm"),
      title: studentName(b),
      subtitle: `${b.fields.instrument?.label ?? ''} · ${b.lehrkraftName}`,
      tone: toneOf(b),
    })),
    ...sperrzeiten
      .filter(s => !!s.fields.startdatum)
      .map(s => ({
        id: `sperre:${s.record_id}`,
        start: s.fields.startdatum!,
        end: s.fields.enddatum ?? s.fields.startdatum!,
        allDay: true,
        title: s.fields.bezeichnung ?? tx('Sperrzeit'),
        tone: 'default' as CalendarTone,
      })),
  ];

  const onEventClick = (ev: CalendarEvent) => {
    const [kind, id] = ev.id.split(':');
    if (kind === 'buchung') {
      const r = buchungen.find(b => b.record_id === id);
      if (r) crud.buchungen.openDetail(r);
    } else {
      const r = sperrzeiten.find(s => s.record_id === id);
      if (r) crud.sperrzeiten.openDetail(r);
    }
  };

  const openBuchung = (id: string) => {
    const r = buchungen.find(b => b.record_id === id);
    if (r) crud.buchungen.openDetail(r);
  };
  const capture = (id: string) => {
    const r = buchungen.find(b => b.record_id === id);
    if (r) crud.buchungen.openEdit(r);
  };

  // grouped by teacher for the visible range, sorted by Termin
  const groups = useMemo(() => {
    const inRange = sorted.filter(b => {
      const t = parseISO(b.fields.termin!).getTime();
      return t >= range.from && t <= range.to && (!teacher || teacherId(b) === teacher);
    });
    const m = new Map<string, { name: string; items: EnrichedBuchungen[] }>();
    inRange.forEach(b => {
      const g = m.get(teacherId(b)) ?? { name: b.lehrkraftName, items: [] };
      g.items.push(b);
      m.set(teacherId(b), g);
    });
    return [...m.values()].sort((a, b) => String(a.name ?? '').localeCompare(String(b.name ?? '')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sorted, range, teacher]);

  const next = unmarked.filter(b => b.fields.termin! >= nowKey).slice(0, 3);
  const context =
    next.length > 0
      ? tx`Als Nächstes: ${namen(next.map(b => b.fields.schueler_vorname ?? ''))} — ${timeFmt(next[0].fields.termin)} bei ${next[0].lehrkraftName}.`
      : toCapture.length > 0
        ? tx`${namen(toCapture.map(b => b.fields.schueler_vorname ?? ''))}: Ergebnis der Probestunde noch offen.`
        : tx`Keine Probestunden anstehend — alles erfasst.`;

  const rangeLabel = `${format(new Date(range.from), 'd.M.', { locale: dateFnsLocale() })} – ${format(new Date(range.to - 1), 'd.M.', { locale: dateFnsLocale() })}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="#/intents/probestunde-buchen"
            className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <IconCalendarPlus size={16} className="shrink-0" />
            {tx('Probestunde buchen')}
          </a>
          {crud.probestundenzeiten.canWrite && (
            <Button variant="outline" size="sm" onClick={() => crud.probestundenzeiten.openCreate({})}>
              <IconPlus size={16} className="shrink-0" />
              {tx('Probestundenzeit')}
            </Button>
          )}
          {crud.sperrzeiten.canWrite && (
            <Button variant="outline" size="sm" onClick={() => crud.sperrzeiten.openCreate({})}>
              <IconBan size={16} className="shrink-0" />
              {tx('Sperrzeit')}
            </Button>
          )}
          {crud.lehrkraefte.canWrite && (
            <Button variant="outline" size="sm" onClick={() => crud.lehrkraefte.openCreate({})}>
              <IconUsers size={16} className="shrink-0" />
              {tx('Lehrkraft')}
            </Button>
          )}
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Im Zeitraum')}
              value={weekCount}
              icon={<IconCalendarPlus size={16} />}
              onClick={() => setFilter('all')}
              active={filter === 'all'}
            />
            <StatStripItem
              title={tx('Ergebnis offen')}
              value={toCapture.length}
              icon={<IconClockCheck size={16} />}
              tone={toCapture.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter(f => (f === 'offen' ? 'all' : 'offen'))}
              active={filter === 'offen'}
            />
            <StatStripItem
              title={tx('Verträge')}
              value={`${contracts.length}/${held.length}`}
              icon={<IconFileOff size={16} />}
              tone={contracts.length > 0 ? 'success' : 'default'}
            />
          </StatStrip>
        }
        primary={
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTeacher(null)}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${teacher === null ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border'}`}
              >
                {tx('Alle Lehrkräfte')}
              </button>
              {lehrkraefte.map(l => (
                <button
                  key={l.record_id}
                  type="button"
                  onClick={() => setTeacher(t => (t === l.record_id ? null : l.record_id))}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${teacher === l.record_id ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border'}`}
                >
                  {`${l.fields.vorname ?? ''} ${l.fields.nachname ?? ''}`.trim()} · {teacherCounts.get(l.record_id) ?? 0}
                </button>
              ))}
            </div>
            <CalendarWidget
              events={events}
              defaultView="week"
              weekDays={7}
              dayStartHour={8}
              dayEndHour={20}
              locale={dateFnsLocale()}
              onRangeChange={(from, to) =>
                setRange(r => (r.from === from.getTime() && r.to === to.getTime() ? r : { from: from.getTime(), to: to.getTime() }))
              }
              onEventClick={onEventClick}
            />
          </div>
        }
        aside={
          <>
            <section className="rounded-[27px] bg-card p-5 shadow-lg overflow-hidden">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {tx('Je Lehrkraft')} · {rangeLabel}
              </h2>
              {groups.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">{tx('Keine Probestunden in diesem Zeitraum.')}</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {groups.map(g => (
                    <div key={g.name}>
                      <div className="flex items-baseline justify-between text-sm font-medium">
                        <span className="truncate">{g.name}</span>
                        <span className="text-xs text-muted-foreground">{countOf('buchungen', g.items.length, appLabel('buchungen'))}</span>
                      </div>
                      <ul className="mt-1 space-y-0.5">
                        {g.items.map(b => (
                          <li key={b.record_id}>
                            <button
                              type="button"
                              onClick={() => openBuchung(b.record_id)}
                              className="flex w-full min-w-0 items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-muted"
                            >
                              <span className="truncate">{studentName(b)}</span>
                              <span className="shrink-0 text-xs text-muted-foreground">{timeFmt(b.fields.termin)}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <WorkList
              title={tx('Noch nicht als stattgefunden markiert')}
              icon={<IconClockCheck size={14} />}
              items={unmarked.map(b => ({
                id: b.record_id,
                title: studentName(b),
                secondLine: (
                  <>
                    <span className={isOverdue(b) ? 'font-medium text-destructive' : 'font-medium text-primary'}>
                      {isOverdue(b) ? tx('Ergebnis offen') : tx('Anstehend')}
                    </span>
                    <span className="text-muted-foreground"> · {timeFmt(b.fields.termin)} · {b.lehrkraftName}</span>
                  </>
                ),
                action: { label: tx('Erfassen'), onClick: () => capture(b.record_id) },
              }))}
              onItemClick={openBuchung}
              empty={{ text: tx('Alle Probestunden sind erfasst.') }}
            />
            <WorkList
              title={tx('Stattgefunden, ohne Vertrag')}
              icon={<IconFileOff size={14} />}
              items={noContract.map(b => ({
                id: b.record_id,
                title: studentName(b),
                secondLine: (
                  <>
                    <span className="font-medium text-amber-600">{tx('Kein Vertrag')}</span>
                    <span className="text-muted-foreground"> · {timeFmt(b.fields.termin)} · {b.lehrkraftName}</span>
                  </>
                ),
                action: { label: tx('Erfassen'), onClick: () => capture(b.record_id) },
              }))}
              onItemClick={openBuchung}
              empty={{ text: tx('Keine offenen Nachfassungen.') }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
