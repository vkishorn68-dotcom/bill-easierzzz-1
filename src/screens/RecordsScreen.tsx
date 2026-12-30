import { useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Eye, Search } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { LanguageToggle } from '../components/LanguageToggle';
import { useApp } from '../store';
import type { RecordStatus } from '../types';
import { formatHoursShort, formatINR } from '../utils';

type FilterStatus = 'all' | RecordStatus;

export function RecordsScreen() {
  const { state, navigate, addRecordToBill } = useApp();
  const ta = state.lang === 'ta';
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterStatus>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.records.filter((rec) => {
      const okStatus = filter === 'all' || rec.status === filter;
      const hay = `${rec.customer} ${rec.project} ${rec.vehicle} ${rec.operator} ${rec.date}`.toLowerCase();
      const okQuery = !q || hay.includes(q);
      return okStatus && okQuery;
    });
  }, [state.records, filter, query]);

  const filterButtons: { id: FilterStatus; label: string }[] = [
    { id: 'all', label: `${ta ? 'அனைத்தும்' : 'All'} (${state.records.length})` },
    { id: 'Needs review', label: ta ? 'சரிபார்க்க' : 'Needs review' },
    { id: 'Confirmed', label: ta ? 'உறுதி' : 'Confirmed' },
    { id: 'Billed', label: ta ? 'பில் போடப்பட்டது' : 'Billed' },
  ];

  return (
    <AppShell current="records">
      <header className="bg-surface border-b border-outline sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 min-h-[64px] flex items-center justify-between gap-2">
          <h1 className="font-headline text-title-lg font-bold text-on-surface">
            {ta ? 'பதிவுகள்' : 'Records'}
          </h1>
          <LanguageToggle />
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-4 flex flex-col gap-4">
        {/* Search + Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-2">
          <label className="flex-1 relative flex items-center">
            <span className="sr-only">Search records</span>
            <Search
              className="w-5 h-5 text-muted absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                ta
                  ? 'வாடிக்கையாளர், வாகனம் அல்லது தேதி தேடு...'
                  : 'Search customer, vehicle, or date...'
              }
              className="w-full min-h-[48px] pl-10 pr-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
            />
          </label>
          <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {filterButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                className={`min-h-[48px] px-4 rounded font-label text-label-md font-semibold shrink-0 whitespace-nowrap cursor-pointer ${
                  filter === btn.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface border border-outline-strong text-on-surface hover:bg-surface-container-low'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Records List */}
        {filtered.length === 0 ? (
          <div className="bg-surface border border-outline rounded-md p-8 text-center text-body-md text-muted">
            {ta ? 'பொருந்தும் பதிவுகள் இல்லை.' : 'No matching work records found.'}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map((rec) => (
              <article
                key={rec.id}
                className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-title text-title-lg font-semibold text-on-surface">
                      {rec.customer}
                    </h2>
                    <p className="text-body-md text-muted">
                      {rec.project} • {rec.vehicle} • {rec.operator}
                    </p>
                  </div>

                  {rec.status === 'Needs review' && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm font-semibold shrink-0 whitespace-nowrap">
                      <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                      <span>Needs review</span>
                    </span>
                  )}
                  {rec.status === 'Confirmed' && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm font-semibold shrink-0 whitespace-nowrap">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Confirmed</span>
                    </span>
                  )}
                  {rec.status === 'Billed' && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm font-semibold shrink-0 whitespace-nowrap">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Billed</span>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline pt-2.5">
                  <span className="text-body-md text-muted tabular-nums">
                    {rec.date} • {rec.timeRange}
                    {rec.breakHours > 0
                      ? ` (${formatHoursShort(rec.breakHours)} break)`
                      : ` (${formatHoursShort(rec.netHours)})`}
                  </span>
                  <span
                    className={`font-title text-title-md font-semibold tabular-nums ${
                      rec.status === 'Needs review' ? 'text-muted' : 'text-on-surface'
                    }`}
                  >
                    {rec.status === 'Needs review' ? `Est. ${formatINR(rec.amount)}` : formatINR(rec.amount)}
                  </span>
                </div>

                {rec.status === 'Needs review' && (
                  <>
                    <p className="text-label-md font-medium text-on-warning-container">
                      {rec.note || 'AI photo read — does not count in bills until confirmed.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('photo-scan')}
                      className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded bg-amber text-on-amber font-label text-label-lg font-semibold hover:opacity-95 cursor-pointer"
                    >
                      <Eye className="w-5 h-5" aria-hidden="true" />
                      <span>Check photo &amp; confirm</span>
                    </button>
                  </>
                )}

                {rec.status === 'Confirmed' && (
                  <button
                    type="button"
                    onClick={() => addRecordToBill(rec)}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg font-semibold hover:bg-surface-container-low cursor-pointer"
                  >
                    <span>Add to bill</span>
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </main>
    </AppShell>
  );
}
