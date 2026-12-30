import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Download, ExternalLink, FileText, Loader2, MapPin, Plus, Printer, SlidersHorizontal } from 'lucide-react';
import { BRAND_LOGO_URL } from '../components/BrandMark';
import { SiteProofSection } from '../components/SiteProofSection';
import { BILL_PRESETS } from '../data/seed';
import { useApp } from '../store';
import {
  calcBillBalance,
  calcBillPaid,
  exportBillToPdf,
  exportBillToXlsx,
  exportProjectSummaryToPdf,
  formatHours,
  formatINR,
} from '../utils';

type DocTab = 'a4' | 'summary' | 'excel';

export function DocumentsScreen() {
  const {
    state,
    activeBillId,
    focusProofPending,
    clearFocusProof,
    navigate,
    showToast,
    updateBillSiteProofs,
  } = useApp();
  const [tab, setTab] = useState<DocTab>('a4');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const proofEditorRef = useRef<HTMLDivElement | null>(null);

  const bill =
    state.bills.find((b) => b.id === activeBillId) ??
    state.bills[0];

  useEffect(() => {
    if (focusProofPending && bill) {
      setTab('a4');
      window.setTimeout(() => {
        proofEditorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      clearFocusProof();
    }
  }, [focusProofPending, bill, clearFocusProof]);

  if (!bill) {
    return (
      <div className="min-h-screen flex flex-col bg-background text-on-background">
        <header className="no-print bg-surface border-b border-outline sticky top-0 z-20">
          <div className="max-w-5xl mx-auto px-4 py-2 min-h-[64px] flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('bills')}
              aria-label="Back to Bills"
              className="inline-flex items-center justify-center w-12 h-12 rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-container-low cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <h1 className="font-headline text-title-lg font-bold text-on-surface">
              Documents &amp; Exports
            </h1>
          </div>
        </header>
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-10 flex items-center justify-center">
          <section className="bg-surface border border-outline rounded-md p-8 max-w-md w-full flex flex-col items-center text-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
              <FileText className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              No bills to preview yet
            </h2>
            <p className="text-body-md text-muted">
              Create your first bill to view the A4 PDF layout, project summary, or Excel export.
            </p>
            <button
              type="button"
              onClick={() => navigate('new-bill')}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 cursor-pointer"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
              <span>Create new bill</span>
            </button>
          </section>
        </main>
      </div>
    );
  }

  const billCategory = bill.category ?? 'work';
  const tpl =
    state.billTemplate.category === billCategory
      ? state.billTemplate
      : {
          ...BILL_PRESETS[billCategory].template,
          headerTheme: state.billTemplate.headerTheme,
          address: state.billTemplate.address,
          gstin: state.billTemplate.gstin,
          paymentDetails: state.billTemplate.paymentDetails,
          showLogo: state.billTemplate.showLogo,
          showSignature: state.billTemplate.showSignature,
          signatureLabel:
            state.billTemplate.signatureLabel || BILL_PRESETS[billCategory].template.signatureLabel,
          customFields: BILL_PRESETS[billCategory].template.customFields.map((f) => ({ ...f })),
        };
  const headerThemeClass =
    tpl.headerTheme === 'navy'
      ? 'bg-primary border-amber'
      : tpl.headerTheme === 'slate'
        ? 'bg-slate-800 border-sky-400'
        : tpl.headerTheme === 'forest'
          ? 'bg-green-900 border-amber'
          : 'bg-black border-primary';

  const paid = calcBillPaid(bill);
  const balance = calcBillBalance(bill);
  const totalHours = bill.items.reduce((sum, i) => sum + i.netHours, 0);
  const subtotal = bill.items.reduce((sum, i) => sum + i.netHours * i.rate, 0);
  const extra = bill.extraExpenses ?? 0;
  const discount = bill.discount ?? 0;
  const taxPct = bill.taxPercent ?? 0;
  const taxAmount = taxPct > 0 ? ((subtotal + extra - discount) * taxPct) / 100 : 0;
  const firstDate = bill.items[0]?.date || bill.date;
  const lastDate = bill.items[bill.items.length - 1]?.date || bill.date;

  const activeCustomFields = (
    bill.customFields && bill.customFields.length > 0 ? bill.customFields : tpl.customFields
  ).filter((f) => f.label.trim());

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      if (tab === 'summary') {
        await exportProjectSummaryToPdf(bill, state.business, tpl);
        showToast('Downloaded Summary PDF');
      } else {
        await exportBillToPdf(bill, state.business, tpl);
        showToast(`Downloaded Bill-${bill.number}.pdf`);
      }
    } catch (err) {
      console.error('PDF generation failed:', err);
      showToast('Could not generate PDF. Try again.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExcelDownload = () => {
    exportBillToXlsx(bill);
    showToast(`Downloaded Bill-${bill.number}.xlsx`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="no-print bg-surface border-b border-outline sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-2 min-h-[64px] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('bills')}
              aria-label="Back to Bills"
              className="inline-flex items-center justify-center w-12 h-12 rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-container-low cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <h1 className="font-headline text-title-lg font-bold text-on-surface">
              Documents &amp; Exports
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['a4', 'A4 Bill PDF'],
                ['summary', 'Project Summary'],
                ['excel', 'Excel (.xlsx)'],
              ] as [DocTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`min-h-[44px] px-3 rounded font-label text-label-md font-semibold whitespace-nowrap cursor-pointer ${
                  tab === id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface border border-outline-strong text-on-surface hover:bg-surface-container-low'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 flex flex-col gap-4">
        {/* Action Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 max-w-3xl mx-auto w-full">
          <p className="text-label-md text-muted tabular-nums">
            Showing Bill #{bill.number} • {bill.customer}
          </p>
          <div className="flex flex-wrap gap-2">
            {(tab === 'a4' || tab === 'summary') && (
              <>
                {tab === 'a4' && (
                  <button
                    type="button"
                    onClick={() =>
                      proofEditorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                    }
                    className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
                    <span>
                      {bill.siteProofs && bill.siteProofs.length > 0
                        ? `Photo & GPS (${bill.siteProofs.length})`
                        : 'Add Photo & GPS'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('bill-format')}
                  className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-md font-semibold hover:bg-surface-container-low cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                  <span>Customize bill</span>
                </button>
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() => void handleDownloadPdf()}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  {downloadingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Download className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>
                    {downloadingPdf
                      ? 'Preparing PDF...'
                      : tab === 'summary'
                        ? 'Download Summary PDF'
                        : 'Download PDF'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low cursor-pointer"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>Print</span>
                </button>
              </>
            )}
            {tab === 'excel' && (
              <button
                type="button"
                onClick={handleExcelDownload}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded bg-success text-on-success font-label text-label-md font-semibold hover:opacity-95 cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download .xlsx</span>
              </button>
            )}
          </div>
        </div>

        {/* A4 BILL PDF */}
        {tab === 'a4' && (
          <section className="print-sheet bg-surface border border-outline rounded-md overflow-hidden flex flex-col max-w-3xl mx-auto w-full">
            <div className={`${headerThemeClass} text-white px-6 py-5 flex flex-col sm:flex-row justify-between gap-4 border-b-4`}>
              <div className="flex items-center gap-4 min-w-0">
                {tpl.showLogo && (
                  <img
                    src={BRAND_LOGO_URL}
                    alt="Bill Easierzz"
                    className="h-14 w-auto object-contain shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-headline text-headline-md font-bold text-white leading-tight truncate">
                    {state.business.name || 'Bill Easierzz'}
                  </p>
                  {state.business.tagline && (
                    <p className="text-label-md text-white/80 truncate">
                      {state.business.tagline}
                    </p>
                  )}
                  {tpl.address && (
                    <p className="text-label-md text-white/80 truncate">{tpl.address}</p>
                  )}
                  {(state.business.phone || state.business.email) && (
                    <p className="text-label-md text-white/80 tabular-nums truncate">
                      {[
                        state.business.phone ? `Ph: ${state.business.phone}` : '',
                        state.business.email || '',
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  )}
                  {tpl.gstin && (
                    <p className="text-label-sm font-semibold text-white/95 tabular-nums">
                      GSTIN: {tpl.gstin}
                    </p>
                  )}
                </div>
              </div>
              <div className="sm:text-right shrink-0">
                <p className="font-title text-title-lg font-semibold text-white uppercase">
                  {tpl.title || 'BILL / ரசீது'}
                </p>
                <p className="text-body-md text-white/85 tabular-nums">No: {bill.number}</p>
                <p className="text-body-md text-white/85 tabular-nums">Date: {bill.date}</p>
              </div>
            </div>

            <div className="p-6 sm:p-8 flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-surface-container-low p-3 rounded">
                <div>
                  <p className="font-label text-label-sm font-semibold text-muted">
                    Bill To / வாடிக்கையாளர்
                  </p>
                  <p className="font-title text-title-md font-semibold text-on-surface">
                    {bill.customer}
                  </p>
                  {tpl.showProject && <p className="text-body-md text-muted">{bill.project}</p>}
                </div>
                {tpl.showVehicleOperator && (
                  <div>
                    <p className="font-label text-label-sm font-semibold text-muted">
                      Vehicle &amp; Operator
                    </p>
                    <p className="font-title text-title-md font-semibold text-on-surface">
                      {bill.vehicle}
                    </p>
                    <p className="text-body-md text-muted tabular-nums">
                      Operator: {bill.operator} • {bill.rateLabel}
                    </p>
                  </div>
                )}
              </div>

              {activeCustomFields.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 border border-outline rounded p-3">
                  {activeCustomFields.map((f) => (
                    <div key={f.id} className="text-label-md">
                      <span className="font-semibold text-muted">{f.label}: </span>
                      <span className="text-on-surface">{f.value || '—'}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="overflow-x-auto border border-outline rounded">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-surface-container border-b border-outline">
                    <tr>
                      {tpl.showDate && (
                        <th className="px-3 py-2 font-label text-label-md font-semibold text-muted">
                          Date
                        </th>
                      )}
                      {tpl.showTimeRange && (
                        <th className="px-3 py-2 font-label text-label-md font-semibold text-muted">
                          {tpl.itemLabel || (bill.category && bill.category !== 'work' ? 'Item Name' : 'Work details')}
                        </th>
                      )}
                      {tpl.showMetaCode && (
                        <th className="px-3 py-2 font-label text-label-md font-semibold text-muted">
                          {tpl.metaCodeLabel || 'Code'}
                        </th>
                      )}
                      {tpl.showBreak && (
                        <th className="px-3 py-2 font-label text-label-md font-semibold text-muted text-right">
                          Break
                        </th>
                      )}
                      <th className="px-3 py-2 font-label text-label-md font-semibold text-muted text-right">
                        {tpl.qtyLabel || 'Net Hrs'}
                      </th>
                      {tpl.showUnit && (
                        <th className="px-3 py-2 font-label text-label-md font-semibold text-muted">
                          {tpl.unitLabel || 'Unit'}
                        </th>
                      )}
                      <th className="px-3 py-2 font-label text-label-md font-semibold text-muted text-right">
                        {tpl.rateLabel || 'Rate'}
                      </th>
                      <th className="px-3 py-2 font-label text-label-md font-semibold text-muted text-right">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {bill.items.map((item) => {
                      const isMarketBill = Boolean((bill.category ?? 'work') !== 'work');
                      return (
                        <tr key={item.id}>
                          {tpl.showDate && (
                            <td className="px-3 py-3 text-body-md tabular-nums whitespace-nowrap">
                              {item.date}
                            </td>
                          )}
                          {tpl.showTimeRange && (
                            <td className="px-3 py-3 text-body-md">
                              {item.description || item.timeRange}
                            </td>
                          )}
                          {tpl.showMetaCode && (
                            <td className="px-3 py-3 text-body-md tabular-nums whitespace-nowrap">
                              {item.metaCode || '—'}
                            </td>
                          )}
                          {tpl.showBreak && (
                            <td className="px-3 py-3 text-body-md text-right tabular-nums whitespace-nowrap">
                              {item.breakHours} h
                            </td>
                          )}
                          <td className="px-3 py-3 text-body-md text-right tabular-nums whitespace-nowrap">
                            {isMarketBill ? Number(item.netHours.toFixed(2)) : formatHours(item.netHours)}
                          </td>
                          {tpl.showUnit && (
                            <td className="px-3 py-3 text-body-md whitespace-nowrap">
                              {item.unitsLabel || 'pcs'}
                            </td>
                          )}
                          <td className="px-3 py-3 text-body-md text-right tabular-nums whitespace-nowrap">
                            {formatINR(item.rate)}
                          </td>
                          <td className="px-3 py-3 font-title text-title-md font-semibold text-right tabular-nums whitespace-nowrap">
                            {formatINR(item.netHours * item.rate)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col sm:flex-row justify-between gap-6 border-t border-outline pt-4">
                <div className="flex-1 flex flex-col gap-3 text-body-md text-muted">
                  {tpl.paymentDetails && (
                    <div>
                      <p className="font-label text-label-md font-semibold text-on-surface">
                        Payment Details
                      </p>
                      <p className="whitespace-pre-line">{tpl.paymentDetails}</p>
                    </div>
                  )}
                  {(bill.notes || tpl.termsText) && (
                    <div>
                      <p className="font-label text-label-md font-semibold text-on-surface">
                        Terms &amp; Notes
                      </p>
                      <p className="whitespace-pre-line">{bill.notes || tpl.termsText}</p>
                    </div>
                  )}
                </div>

                <div className="w-full sm:w-72 flex flex-col gap-1.5">
                  {(extra > 0 || discount > 0 || taxPct > 0) && (
                    <div className="flex justify-between text-body-md">
                      <span className="text-muted">Subtotal</span>
                      <span className="tabular-nums">{formatINR(subtotal)}</span>
                    </div>
                  )}
                  {extra > 0 && (
                    <div className="flex justify-between text-body-md">
                      <span className="text-muted">
                        {bill.extraExpensesLabel || tpl.extraExpensesLabel || 'Extra expenses'}
                      </span>
                      <span className="tabular-nums">+ {formatINR(extra)}</span>
                    </div>
                  )}
                  {discount > 0 && (
                    <div className="flex justify-between text-body-md">
                      <span className="text-muted">Discount</span>
                      <span className="text-success tabular-nums">- {formatINR(discount)}</span>
                    </div>
                  )}
                  {taxPct > 0 && (
                    <div className="flex justify-between text-body-md">
                      <span className="text-muted">GST / Tax ({taxPct}%)</span>
                      <span className="tabular-nums">+ {formatINR(taxAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-body-md">
                    <span className="text-muted">Total (மொத்தம்)</span>
                    <span className="font-title text-title-md font-semibold tabular-nums">
                      {formatINR(bill.total)}
                    </span>
                  </div>
                  {tpl.showAdvance && (
                    <div className="flex justify-between text-body-md">
                      <span className="text-muted">Advance / Paid (முன்பணம்)</span>
                      <span className="text-success tabular-nums">- {formatINR(paid)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-outline pt-2 mt-1">
                    <span className="font-title text-title-lg font-semibold text-primary">
                      Balance Due (மீதி)
                    </span>
                    <span className="font-headline text-headline-md font-bold text-primary tabular-nums">
                      {formatINR(balance)}
                    </span>
                  </div>
                </div>
              </div>

              {bill.siteProofs && bill.siteProofs.length > 0 && (
                <div className="border-t border-outline pt-4 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-primary">
                    <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <p className="font-label text-label-md font-semibold uppercase tracking-wide">
                      Site Work Proof (Photo &amp; GPS)
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {bill.siteProofs.map((proof, idx) => {
                      const hasCoords =
                        typeof proof.latitude === 'number' &&
                        Number.isFinite(proof.latitude) &&
                        typeof proof.longitude === 'number' &&
                        Number.isFinite(proof.longitude);
                      const mapUrl = hasCoords
                        ? `https://maps.google.com/?q=${proof.latitude},${proof.longitude}`
                        : '';
                      return (
                        <div
                          key={proof.id}
                          className="flex gap-3 p-2.5 rounded border border-outline bg-surface-container-low break-inside-avoid"
                        >
                          <img
                            src={proof.imageUrl}
                            alt={`Site proof ${idx + 1}`}
                            className="w-24 h-20 object-cover rounded border border-outline shrink-0 bg-surface"
                          />
                          <div className="min-w-0 flex-1 flex flex-col gap-0.5 text-label-sm">
                            <p className="font-semibold text-on-surface truncate">
                              Photo {idx + 1}
                              {proof.capturedAt ? ` • ${proof.capturedAt}` : ''}
                            </p>
                            {proof.placeName && (
                              <p className="font-semibold text-primary">
                                Place: {proof.placeName}
                              </p>
                            )}
                            {hasCoords ? (
                              <>
                                <p className="text-muted tabular-nums">
                                  Lat: {proof.latitude!.toFixed(6)}
                                </p>
                                <p className="text-muted tabular-nums">
                                  Lng: {proof.longitude!.toFixed(6)}
                                </p>
                                <p className="text-muted tabular-nums">
                                  Alt:{' '}
                                  {typeof proof.altitude === 'number' && Number.isFinite(proof.altitude)
                                    ? `${Math.round(proof.altitude)} m`
                                    : '—'}
                                  {typeof proof.accuracy === 'number' && Number.isFinite(proof.accuracy)
                                    ? ` (±${Math.round(proof.accuracy)} m)`
                                    : ''}
                                </p>
                              </>
                            ) : (
                              <p className="text-muted">No GPS coordinates attached</p>
                            )}
                            {proof.note && (
                              <p className="text-on-surface line-clamp-2">{proof.note}</p>
                            )}
                            {hasCoords && (
                              <a
                                href={mapUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-primary font-semibold hover:underline mt-0.5 w-fit"
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span>View on Google Maps</span>
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tpl.showSignature && (
                <div className="flex justify-end pt-8">
                  <div className="border-t border-outline-strong w-48 text-center pt-1.5 text-label-md text-muted">
                    {tpl.signatureLabel || 'Authorized Signature'}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {tab === 'a4' && (
          <div ref={proofEditorRef} className="no-print max-w-3xl mx-auto w-full">
            <SiteProofSection
              proofs={bill.siteProofs ?? []}
              onChange={(next) => updateBillSiteProofs(bill.id, next)}
              onPlaceDetected={(placeName, latestProofs) => {
                if (!bill.project.trim()) {
                  updateBillSiteProofs(bill.id, latestProofs, placeName);
                }
              }}
            />
          </div>
        )}

        {/* PROJECT SUMMARY PDF */}
        {tab === 'summary' && (
          <section className="print-sheet bg-surface border border-outline rounded-md overflow-hidden flex flex-col max-w-3xl mx-auto w-full">
            <div className="bg-black text-white px-6 py-5 flex flex-col sm:flex-row justify-between gap-4 border-b-4 border-primary">
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={BRAND_LOGO_URL}
                  alt="Bill Easierzz"
                  className="h-14 w-auto object-contain shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-headline text-headline-md font-bold text-white leading-tight truncate">
                    {state.business.name || 'Bill Easierzz'}
                  </p>
                  {(state.business.phone || state.business.email) && (
                    <p className="text-label-md text-white/80 tabular-nums truncate">
                      {[
                        state.business.phone ? `Ph: ${state.business.phone}` : '',
                        state.business.email || '',
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  )}
                </div>
              </div>
              <div className="sm:text-right shrink-0">
                <p className="font-title text-title-lg font-semibold text-white">
                  PROJECT SUMMARY
                </p>
                <p className="text-body-md text-white/85 tabular-nums">Bill #{bill.number}</p>
                <p className="text-body-md text-white/85 tabular-nums">
                  {firstDate} to {lastDate}
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md font-bold text-primary">
                {bill.project || 'Project Summary'}
              </h2>
              <p className="text-body-md text-muted tabular-nums">
                Customer: {bill.customer} • Vehicle: {bill.vehicle}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-surface-container-low p-4 rounded">
                <div>
                  <p className="font-label text-label-sm font-semibold text-muted">Total Hours</p>
                  <p className="font-title text-title-lg font-semibold tabular-nums">
                    {formatHours(totalHours)}
                  </p>
                </div>
                <div>
                  <p className="font-label text-label-sm font-semibold text-muted">Billed</p>
                  <p className="font-title text-title-lg font-semibold tabular-nums">
                    {formatINR(bill.total)}
                  </p>
                </div>
                <div>
                  <p className="font-label text-label-sm font-semibold text-muted">Balance</p>
                  <p className="font-title text-title-lg font-semibold text-primary tabular-nums">
                    {formatINR(balance)}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* EXCEL LAYOUT */}
        {tab === 'excel' && (
          <section className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="font-title text-title-lg font-semibold text-on-surface">
                Excel Export Layout (.xlsx)
              </h2>
              <span className="text-label-md text-muted tabular-nums">
                Sheet: {bill.number} • {bill.items.length} rows
              </span>
            </div>
            <div className="overflow-x-auto border border-outline rounded">
              <table className="w-full text-left border-collapse text-label-md">
                <thead className="bg-success-container text-on-success-container">
                  <tr>
                    <th className="px-3 py-2 border-r border-outline whitespace-nowrap">Date</th>
                    <th className="px-3 py-2 border-r border-outline whitespace-nowrap">Customer</th>
                    <th className="px-3 py-2 border-r border-outline whitespace-nowrap">Project</th>
                    <th className="px-3 py-2 border-r border-outline whitespace-nowrap">Vehicle</th>
                    <th className="px-3 py-2 border-r border-outline whitespace-nowrap">Operator</th>
                    <th className="px-3 py-2 border-r border-outline whitespace-nowrap">Start</th>
                    <th className="px-3 py-2 border-r border-outline whitespace-nowrap">End</th>
                    <th className="px-3 py-2 border-r border-outline whitespace-nowrap">Break</th>
                    <th className="px-3 py-2 border-r border-outline whitespace-nowrap">Net Hrs</th>
                    <th className="px-3 py-2 border-r border-outline whitespace-nowrap">Rate (₹)</th>
                    <th className="px-3 py-2 whitespace-nowrap">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline tabular-nums">
                  {bill.items.map((item) => {
                    const [start = item.timeRange, end = '-'] = item.timeRange
                      .split('–')
                      .map((s) => s.trim());
                    return (
                      <tr key={item.id}>
                        <td className="px-3 py-2 border-r border-outline whitespace-nowrap">
                          {item.date}
                        </td>
                        <td className="px-3 py-2 border-r border-outline whitespace-nowrap">
                          {bill.customer}
                        </td>
                        <td className="px-3 py-2 border-r border-outline whitespace-nowrap">
                          {bill.project}
                        </td>
                        <td className="px-3 py-2 border-r border-outline whitespace-nowrap">
                          {bill.vehicle}
                        </td>
                        <td className="px-3 py-2 border-r border-outline whitespace-nowrap">
                          {bill.operator}
                        </td>
                        <td className="px-3 py-2 border-r border-outline whitespace-nowrap">
                          {start}
                        </td>
                        <td className="px-3 py-2 border-r border-outline whitespace-nowrap">
                          {end}
                        </td>
                        <td className="px-3 py-2 border-r border-outline whitespace-nowrap">
                          {item.breakHours} h
                        </td>
                        <td className="px-3 py-2 border-r border-outline whitespace-nowrap">
                          {item.netHours.toFixed(1)}
                        </td>
                        <td className="px-3 py-2 border-r border-outline whitespace-nowrap">
                          {item.rate}
                        </td>
                        <td className="px-3 py-2 font-title font-semibold whitespace-nowrap">
                          {Math.round(item.netHours * item.rate)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
