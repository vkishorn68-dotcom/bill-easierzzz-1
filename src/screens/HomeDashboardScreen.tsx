import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Camera,
  Carrot,
  IndianRupee,
  Keyboard,
  NotebookPen,
  Pill,
  ShoppingBasket,
  ShoppingCart,
  SlidersHorizontal,
  WifiOff,
} from 'lucide-react';
import heroWorksiteImg from '../assets/images/hero_worksite_banner_1798698167662.jpg';
import { AppShell } from '../components/AppShell';
import { BrandMark } from '../components/BrandMark';
import { LanguageToggle } from '../components/LanguageToggle';
import { useApp } from '../store';
import { calcBillBalance, calcBillPaid, formatINR } from '../utils';

type QaState = 'normal' | 'loading' | 'empty' | 'error' | 'offline';

const COPY = {
  en: {
    navHome: 'Home',
    createTitle: 'Create a new bill',
    createSub: 'Type rows yourself or scan a notebook photo.',
    scanPhoto: 'Scan notebook photo',
    typeManual: 'Enter manually',
    unpaid: 'Unpaid balance',
    needsReview: 'Needs your check',
    actionNeeded: 'Waiting for your check',
    readyReview: 'Ready for review',
    checkNow: 'Check beside photo',
    offlineMsg: 'No internet. You can still type rows; photo AI needs internet.',
    errTitle: "Could not load today's summary",
    errDesc: 'Check your connection and try again. Your saved bills are safe.',
    retry: 'Try again',
    emptyTitle: 'No work records yet',
    emptyDesc: 'Start by taking a photo of your notebook page or typing your first job.',
  },
  ta: {
    navHome: 'முகப்பு',
    createTitle: 'புதிய பில் உருவாக்கவும்',
    createSub: 'நீங்களே தட்டச்சு செய்யலாம் அல்லது நோட்டைப் படம் எடுக்கலாம்.',
    scanPhoto: 'நோட்டுப் படம் எடு',
    typeManual: 'கையால் தட்டச்சு செய்',
    unpaid: 'வரவேண்டிய பாக்கி',
    needsReview: 'சரிபார்க்க வேண்டியவை',
    actionNeeded: 'உங்கள் சரிபார்ப்புக்காகக் காத்திருக்கிறது',
    readyReview: 'சரிபார்க்கத் தயார்',
    checkNow: 'படத்தின் அருகே சரிபார்க்கவும்',
    offlineMsg: 'இணையம் இல்லை. தட்டச்சு செய்யலாம்; படத்தை AI படிக்க இணையம் தேவை.',
    errTitle: 'இன்றைய விவரங்களை ஏற்ற முடியவில்லை',
    errDesc: 'இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.',
    retry: 'மீண்டும் முயலவும்',
    emptyTitle: 'வேலைப் பதிவுகள் இல்லை',
    emptyDesc: 'நோட்டுப் பக்கத்தைப் படம் எடுத்துத் தொடங்கவும்.',
  },
};

export function HomeDashboardScreen() {
  const { state, navigate, openNewBillFromPreset, openNewBillForCategory } = useApp();
  const [qaState, setQaState] = useState<QaState>('normal');
  const t = COPY[state.lang];

  const issuedUnpaidBills = state.bills.filter(
    (b) => b.status === 'Part paid' && calcBillBalance(b) > 0
  );
  const totalUnpaid = issuedUnpaidBills.reduce((sum, b) => sum + calcBillBalance(b), 0);
  const unpaidCustomer = issuedUnpaidBills[0]?.customer || '';

  const activeBills = state.bills.filter((b) => b.status !== 'Cancelled');
  const totalBilled = activeBills.reduce((sum, b) => sum + b.total, 0);
  const totalCollected = activeBills.reduce((sum, b) => sum + Math.min(b.total, calcBillPaid(b)), 0);
  const collectionPct = totalBilled > 0 ? Math.min(100, Math.round((totalCollected / totalBilled) * 100)) : 0;

  const reviewRecords = state.records.filter((r) => r.status === 'Needs review');
  const firstReview = reviewRecords[0];

  const stateOptions: { id: QaState; label: string }[] = [
    { id: 'normal', label: 'Normal' },
    { id: 'loading', label: 'Loading' },
    { id: 'empty', label: 'Empty' },
    { id: 'error', label: 'Error' },
    { id: 'offline', label: 'Offline' },
  ];

  return (
    <AppShell current="home">
      <header className="bg-surface border-b border-outline sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 min-h-[64px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden">
              <BrandMark size="sm" />
            </div>
            <div className="min-w-0">
              <p className="font-label text-label-sm font-semibold text-muted truncate">
                {state.business.name || (state.lang === 'ta' ? 'உங்கள் நிறுவனம்' : 'Your business')}
              </p>
              <h1 className="font-headline text-title-lg font-bold text-on-surface">{t.navHome}</h1>
            </div>
          </div>
          <LanguageToggle />
        </div>

        {/* Interactive View State Switcher */}
        <div className="max-w-4xl mx-auto px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto">
          <span className="font-label text-label-sm font-semibold text-muted shrink-0">State:</span>
          {stateOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setQaState(opt.id)}
              className={`min-h-[34px] px-3 rounded-full font-label text-label-sm font-semibold shrink-0 whitespace-nowrap cursor-pointer ${
                qaState === opt.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-muted hover:text-on-surface'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 pt-4 pb-8 flex flex-col gap-4">
        {/* Offline Banner */}
        {qaState === 'offline' && (
          <div className="bg-warning-container border border-warning rounded-md p-3 flex items-center gap-2 text-on-warning-container">
            <WifiOff className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="font-label text-label-md font-semibold">{t.offlineMsg}</span>
          </div>
        )}

        {/* Error State */}
        {qaState === 'error' && (
          <section className="bg-error-container border border-error rounded-md p-6 flex flex-col items-start gap-3">
            <div className="flex items-center gap-2 text-on-error-container">
              <AlertCircle className="w-6 h-6 shrink-0" aria-hidden="true" />
              <h2 className="font-title text-title-lg font-semibold">{t.errTitle}</h2>
            </div>
            <p className="text-body-md text-on-error-container">{t.errDesc}</p>
            <button
              type="button"
              onClick={() => setQaState('normal')}
              className="min-h-[48px] px-5 rounded bg-error text-on-error font-label text-label-lg font-semibold cursor-pointer"
            >
              {t.retry}
            </button>
          </section>
        )}

        {/* Loading State */}
        {qaState === 'loading' && (
          <section className="flex flex-col gap-4" aria-label="Loading">
            <div className="h-28 rounded-md bg-surface-container animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="h-28 rounded-md bg-surface-container animate-pulse" />
              <div className="h-28 rounded-md bg-surface-container animate-pulse" />
            </div>
            <div className="h-36 rounded-md bg-surface-container animate-pulse" />
          </section>
        )}

        {/* Empty State */}
        {qaState === 'empty' && (
          <section className="bg-surface border border-outline rounded-md p-8 flex flex-col items-center text-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
              <NotebookPen className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              {t.emptyTitle}
            </h2>
            <p className="text-body-md text-muted max-w-sm">{t.emptyDesc}</p>
            <button
              type="button"
              onClick={() => navigate('photo-scan')}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded bg-amber text-on-amber font-label text-label-lg font-semibold hover:opacity-95 cursor-pointer"
            >
              <Camera className="w-5 h-5" aria-hidden="true" />
              <span>{t.scanPhoto}</span>
            </button>
          </section>
        )}

        {/* Normal & Offline Content */}
        {(qaState === 'normal' || qaState === 'offline') && (
          <>
            {/* Primary Visual Action Banner */}
            <section className="fade-up relative overflow-hidden bg-primary text-on-primary rounded-lg shadow-sm">
              <img
                src={heroWorksiteImg}
                alt=""
                aria-hidden="true"
                className="hidden sm:block absolute inset-y-0 right-0 w-3/5 h-full object-cover opacity-40"
              />
              <div className="hidden sm:block absolute inset-0 bg-gradient-to-r from-[#12355B] via-[#12355B]/90 to-[#12355B]/35" />
              <div className="relative p-5 sm:p-6 flex flex-col gap-4 max-w-xl">
                <div>
                  <h2 className="font-headline text-headline-md font-bold text-white">
                    {t.createTitle}
                  </h2>
                  <p className="text-body-md text-white/85 mt-0.5">{t.createSub}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('photo-scan')}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-md bg-amber text-on-amber font-label text-label-lg font-semibold hover:brightness-105 cursor-pointer"
                  >
                    <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t.scanPhoto}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openNewBillFromPreset(null)}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-md bg-surface text-primary font-label text-label-lg font-semibold hover:bg-surface-container-low cursor-pointer"
                  >
                    <Keyboard className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t.typeManual}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Marketplace Quick Billing */}
            <section className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h2 className="font-title text-title-md font-semibold text-on-surface">
                    Marketplace bills
                  </h2>
                  <p className="text-label-md text-muted">
                    Supermarket, groceries, vegetables &amp; medical shop billing
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('bill-format')}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm font-semibold hover:bg-surface-container-low cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                  <span>Customize</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => openNewBillForCategory('supermarket')}
                  className="card-lift min-h-[54px] px-3 rounded-md border border-outline bg-surface-container-low text-on-surface font-label text-label-sm font-semibold flex items-center gap-2 hover:border-primary hover:text-primary cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>Supermarket</span>
                </button>
                <button
                  type="button"
                  onClick={() => openNewBillForCategory('grocery')}
                  className="card-lift min-h-[54px] px-3 rounded-md border border-outline bg-surface-container-low text-on-surface font-label text-label-sm font-semibold flex items-center gap-2 hover:border-primary hover:text-primary cursor-pointer"
                >
                  <ShoppingBasket className="w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>Groceries</span>
                </button>
                <button
                  type="button"
                  onClick={() => openNewBillForCategory('vegetables')}
                  className="card-lift min-h-[54px] px-3 rounded-md border border-outline bg-surface-container-low text-on-surface font-label text-label-sm font-semibold flex items-center gap-2 hover:border-primary hover:text-primary cursor-pointer"
                >
                  <Carrot className="w-4 h-4 shrink-0 text-success" aria-hidden="true" />
                  <span>Vegetables</span>
                </button>
                <button
                  type="button"
                  onClick={() => openNewBillForCategory('medical')}
                  className="card-lift min-h-[54px] px-3 rounded-md border border-outline bg-surface-container-low text-on-surface font-label text-label-sm font-semibold flex items-center gap-2 hover:border-primary hover:text-primary cursor-pointer"
                >
                  <Pill className="w-4 h-4 shrink-0 text-error" aria-hidden="true" />
                  <span>Medical</span>
                </button>
              </div>
            </section>

            {/* Live Collection Progress Bar (Real bill totals) */}
            {activeBills.length > 0 && (
              <button
                type="button"
                onClick={() => navigate('bills')}
                className="card-lift text-left bg-surface border border-outline rounded-md p-4 flex flex-col gap-2.5 cursor-pointer hover:border-primary"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-center gap-2 text-label-md">
                    <span className="font-semibold text-on-surface">
                      {state.lang === 'ta' ? 'வசூல் நிலை' : 'Payment collection'}
                    </span>
                    <span className="text-muted">·</span>
                    <span className="text-muted tabular-nums">
                      {activeBills.length} {activeBills.length === 1 ? 'bill' : 'bills'}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-primary tabular-nums text-label-md">
                    {collectionPct}% collected
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
                  <div
                    className="h-full rounded-full bg-success transition-all duration-500"
                    style={{ width: `${collectionPct}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-label-sm text-muted tabular-nums">
                  <span>
                    {state.lang === 'ta' ? 'பெற்றது' : 'Collected'}:{' '}
                    <strong className="text-success font-semibold">{formatINR(totalCollected)}</strong>
                  </span>
                  <span>
                    {state.lang === 'ta' ? 'மொத்த பில்' : 'Total billed'}:{' '}
                    <strong className="text-on-surface font-semibold">{formatINR(totalBilled)}</strong>
                  </span>
                </div>
              </button>
            )}

            {/* Key Metrics */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <article className="card-lift bg-surface border border-outline rounded-md p-4 flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md font-semibold text-muted">
                    {t.unpaid}
                  </span>
                  <IndianRupee className="w-5 h-5 text-primary" aria-hidden="true" />
                </div>
                <p className="font-headline text-headline-lg font-bold text-on-surface tabular-nums">
                  {formatINR(totalUnpaid)}
                </p>
                <p className="text-body-md text-muted">
                  {issuedUnpaidBills.length > 0
                    ? state.lang === 'ta'
                      ? `${unpaidCustomer} • ${issuedUnpaidBills.length} பில்`
                      : `${unpaidCustomer} • ${issuedUnpaidBills.length} issued ${
                          issuedUnpaidBills.length === 1 ? 'bill' : 'bills'
                        }`
                    : state.lang === 'ta'
                      ? 'பாக்கி இல்லை'
                      : 'All issued bills paid'}
                </p>
              </article>

              <article className="card-lift bg-surface border border-outline rounded-md p-4 flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md font-semibold text-muted">
                    {t.needsReview}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm font-semibold tabular-nums">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{reviewRecords.length}</span>
                  </span>
                </div>
                <p className="font-headline text-headline-lg font-bold text-on-surface tabular-nums">
                  {reviewRecords.length} {reviewRecords.length === 1 ? 'photo' : 'photos'}
                </p>
                <p className="text-body-md text-muted">
                  {firstReview
                    ? `${firstReview.project} • ${firstReview.date}`
                    : state.lang === 'ta'
                      ? 'அனைத்தும் சரிபார்க்கப்பட்டன'
                      : 'All pages reviewed'}
                </p>
              </article>
            </section>

            {/* Pending Photo Review Card */}
            <section className="flex flex-col gap-2">
              <h2 className="font-title text-title-md font-semibold text-on-surface">
                {t.actionNeeded}
              </h2>
              {firstReview ? (
                <article className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-title text-title-lg font-semibold text-on-surface">
                        {firstReview.customer}
                      </h3>
                      <p className="text-body-md text-muted">
                        {firstReview.project} • {firstReview.vehicle}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm font-semibold shrink-0 whitespace-nowrap">
                      <AlertCircle className="w-4 h-4" aria-hidden="true" />
                      <span>{t.readyReview}</span>
                    </span>
                  </div>
                  <p className="text-body-md text-muted tabular-nums">
                    {firstReview.date} • AI marked 1 field to check before billing.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('photo-scan')}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 cursor-pointer"
                  >
                    <span>{t.checkNow}</span>
                    <ArrowRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </article>
              ) : (
                <article className="bg-surface border border-outline rounded-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-body-md text-muted">
                    {state.lang === 'ta'
                      ? 'சரிபார்க்க வேண்டிய படங்கள் இல்லை.'
                      : 'No pending notebook photos. Scan a new page anytime.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('photo-scan')}
                    className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface text-primary font-label text-label-md font-semibold whitespace-nowrap cursor-pointer"
                  >
                    {t.scanPhoto}
                  </button>
                </article>
              )}
            </section>
          </>
        )}
      </main>
    </AppShell>
  );
}
