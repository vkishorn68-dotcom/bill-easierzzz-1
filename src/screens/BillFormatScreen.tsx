import { useState } from 'react';
import {
  ArrowLeft,
  Carrot,
  Check,
  Pill,
  Plus,
  RotateCcw,
  ShoppingBasket,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Truck,
} from 'lucide-react';
import { BRAND_LOGO_URL } from '../components/BrandMark';
import { BILL_CATEGORY_ORDER, BILL_PRESETS, isMarketplaceCategory } from '../data/seed';
import { useApp } from '../store';
import type { BillCategory, BillHeaderTheme, CustomBillField } from '../types';
import { formatINR } from '../utils';

const THEME_OPTIONS: { id: BillHeaderTheme; label: string; bgClass: string; borderClass: string }[] = [
  { id: 'black', label: 'Black', bgClass: 'bg-black', borderClass: 'border-primary' },
  { id: 'navy', label: 'Navy', bgClass: 'bg-primary', borderClass: 'border-amber' },
  { id: 'slate', label: 'Slate', bgClass: 'bg-slate-800', borderClass: 'border-sky-400' },
  { id: 'forest', label: 'Forest', bgClass: 'bg-green-900', borderClass: 'border-amber' },
];

const CATEGORY_ICONS: Record<BillCategory, typeof Truck> = {
  work: Truck,
  supermarket: ShoppingCart,
  grocery: ShoppingBasket,
  vegetables: Carrot,
  medical: Pill,
  custom: Sparkles,
};

export function BillFormatScreen() {
  const { state, navigate, updateBillTemplate, applyBillPreset, resetBillTemplate, showToast } = useApp();
  const tpl = state.billTemplate;
  const biz = state.business;
  const activePreset = BILL_PRESETS[tpl.category ?? 'work'];
  const isMarket = isMarketplaceCategory(tpl.category);

  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldValue, setNewFieldValue] = useState('');

  const activeTheme =
    THEME_OPTIONS.find((opt) => opt.id === tpl.headerTheme) ?? THEME_OPTIONS[0];

  const handleAddCustomField = () => {
    const label = newFieldLabel.trim();
    if (!label) return;
    const item: CustomBillField = {
      id: `cf_${Date.now()}`,
      label,
      value: newFieldValue.trim(),
    };
    updateBillTemplate({ customFields: [...tpl.customFields, item] });
    setNewFieldLabel('');
    setNewFieldValue('');
  };

  const handleUpdateCustomField = (id: string, patch: Partial<CustomBillField>) => {
    updateBillTemplate({
      customFields: tpl.customFields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const handleRemoveCustomField = (id: string) => {
    updateBillTemplate({
      customFields: tpl.customFields.filter((f) => f.id !== id),
    });
  };

  const handleSave = () => {
    showToast(
      state.lang === 'ta'
        ? 'உங்கள் பில் வடிவம் சேமிக்கப்பட்டது'
        : 'Custom bill format saved'
    );
    navigate('new-bill');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="bg-surface border-b border-outline sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-2 min-h-[64px] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('new-bill')}
              aria-label="Back"
              className="inline-flex items-center justify-center w-12 h-12 rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-container-low shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="font-headline text-title-lg font-bold text-on-surface truncate flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                <span>Custom bill setup</span>
              </h1>
              <p className="text-label-md text-muted truncate">
                Design your own bill layout, fields, charges, and footer
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetBillTemplate}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Save format</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pb-12">
        {/* LEFT: Format Controls */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* 0. Bill Type & Marketplace Presets */}
          <section className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
            <div>
              <h2 className="font-title text-title-md font-semibold text-on-surface">
                Choose bill type (customize anything below)
              </h2>
              <p className="text-label-md text-muted">
                Pick a ready preset for vehicles or marketplace shops, then edit every field to match your business.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BILL_CATEGORY_ORDER.map((catId) => {
                const preset = BILL_PRESETS[catId];
                const Icon = CATEGORY_ICONS[catId];
                const isSelected = (tpl.category ?? 'work') === catId;
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => {
                      applyBillPreset(catId, true);
                      showToast(`Loaded ${preset.label} preset — customize as needed`);
                    }}
                    className={`min-h-[60px] p-2.5 rounded border text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-primary-container border-primary text-on-primary-container'
                        : 'bg-surface border-outline-strong text-on-surface hover:bg-surface-container-low'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-label text-label-sm font-semibold truncate">
                        {preset.shortLabel}
                      </p>
                      <p className="text-label-sm opacity-75 truncate">
                        {isSelected ? 'Selected' : 'Use preset'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 1. Header & Branding */}
          <section className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
            <h2 className="font-title text-title-md font-semibold text-on-surface">
              1. Header &amp; branding
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Bill title
                </span>
                <input
                  type="text"
                  value={tpl.title}
                  placeholder="WORK BILL / TAX INVOICE"
                  onChange={(e) => updateBillTemplate({ title: e.target.value })}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Bill number prefix
                </span>
                <input
                  type="text"
                  value={tpl.numberPrefix}
                  placeholder="BE-2026-"
                  onChange={(e) => updateBillTemplate({ numberPrefix: e.target.value })}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                />
              </label>
            </div>

            <div>
              <span className="font-label text-label-md font-semibold text-on-surface block mb-1.5">
                Header color
              </span>
              <div className="grid grid-cols-4 gap-2">
                {THEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateBillTemplate({ headerTheme: opt.id })}
                    className={`min-h-[44px] rounded border-2 flex items-center justify-center gap-1.5 font-label text-label-sm font-semibold text-white cursor-pointer ${opt.bgClass} ${
                      tpl.headerTheme === opt.id
                        ? 'border-amber ring-2 ring-primary/30'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    {tpl.headerTheme === opt.id && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={tpl.showLogo}
                onChange={(e) => updateBillTemplate({ showLogo: e.target.checked })}
                className="w-5 h-5 accent-primary"
              />
              <span className="font-label text-label-md font-semibold text-on-surface">
                Show Bill Easierzz logo in header
              </span>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                Business address (shown on bill)
              </span>
              <input
                type="text"
                value={tpl.address}
                placeholder="Street, town, district, PIN"
                onChange={(e) => updateBillTemplate({ address: e.target.value })}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                GSTIN / Tax ID (optional)
              </span>
              <input
                type="text"
                value={tpl.gstin}
                placeholder="Enter GSTIN if registered"
                onChange={(e) => updateBillTemplate({ gstin: e.target.value })}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
              />
            </label>
          </section>

          {/* 2. Columns & Visible Sections */}
          <section className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
            <h2 className="font-title text-title-md font-semibold text-on-surface">
              2. Columns &amp; visible fields
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {(
                [
                  ['showDate', 'Show Date column'],
                  ['showTimeRange', 'Show Time / Work details'],
                  ['showBreak', 'Show Break column'],
                  ['showUnit', 'Show Unit column (kg, pcs, strip)'],
                  ['showMetaCode', 'Show Code / HSN / Batch column'],
                  ['showProject', 'Show Project / Site'],
                  ['showVehicleOperator', 'Show Vehicle & Operator'],
                  ['showAdvance', 'Show Advance / Paid line'],
                ] as [keyof typeof tpl, string][]
              ).map(([key, label]) => (
                <label
                  key={String(key)}
                  className="inline-flex items-center gap-2.5 min-h-[44px] px-2 rounded hover:bg-surface-container-low cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(tpl[key])}
                    onChange={(e) => updateBillTemplate({ [key]: e.target.checked })}
                    className="w-5 h-5 accent-primary"
                  />
                  <span className="text-body-md text-on-surface">{label}</span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Item / Work column label
                </span>
                <input
                  type="text"
                  value={tpl.itemLabel}
                  placeholder="Item Name / Medicine / Work Details"
                  onChange={(e) => updateBillTemplate({ itemLabel: e.target.value })}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Quantity / Hours label
                </span>
                <input
                  type="text"
                  value={tpl.qtyLabel}
                  placeholder="Qty / Weight / Net Hrs"
                  onChange={(e) => updateBillTemplate({ qtyLabel: e.target.value })}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                />
              </label>
              {tpl.showUnit && (
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md font-semibold text-on-surface">
                    Unit column label
                  </span>
                  <input
                    type="text"
                    value={tpl.unitLabel}
                    placeholder="Unit / Pack"
                    onChange={(e) => updateBillTemplate({ unitLabel: e.target.value })}
                    className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                  />
                </label>
              )}
              {tpl.showMetaCode && (
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md font-semibold text-on-surface">
                    Code / Batch / HSN label
                  </span>
                  <input
                    type="text"
                    value={tpl.metaCodeLabel}
                    placeholder="HSN / Batch & Exp"
                    onChange={(e) => updateBillTemplate({ metaCodeLabel: e.target.value })}
                    className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                  />
                </label>
              )}
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Rate column label
                </span>
                <input
                  type="text"
                  value={tpl.rateLabel}
                  placeholder="Rate / MRP / Price"
                  onChange={(e) => updateBillTemplate({ rateLabel: e.target.value })}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                />
              </label>
            </div>
          </section>

          {/* 3. Charges, Tax & Discount */}
          <section className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
            <h2 className="font-title text-title-md font-semibold text-on-surface">
              3. Extra charges, discount &amp; tax
            </h2>
            <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={tpl.enableExtraExpenses}
                onChange={(e) => updateBillTemplate({ enableExtraExpenses: e.target.checked })}
                className="w-5 h-5 accent-primary"
              />
              <span className="font-label text-label-md font-semibold text-on-surface">
                Include extra expenses field (e.g. diesel, bata, transport)
              </span>
            </label>
            {tpl.enableExtraExpenses && (
              <label className="flex flex-col gap-1 pl-7">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Extra expenses label
                </span>
                <input
                  type="text"
                  value={tpl.extraExpensesLabel}
                  placeholder="Diesel / Bata / Extras"
                  onChange={(e) => updateBillTemplate({ extraExpensesLabel: e.target.value })}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                />
              </label>
            )}

            <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={tpl.enableDiscount}
                onChange={(e) => updateBillTemplate({ enableDiscount: e.target.checked })}
                className="w-5 h-5 accent-primary"
              />
              <span className="font-label text-label-md font-semibold text-on-surface">
                Include discount field
              </span>
            </label>

            <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={tpl.enableTax}
                onChange={(e) => updateBillTemplate({ enableTax: e.target.checked })}
                className="w-5 h-5 accent-primary"
              />
              <span className="font-label text-label-md font-semibold text-on-surface">
                Include GST / Tax percentage
              </span>
            </label>
            {tpl.enableTax && (
              <label className="flex flex-col gap-1 pl-7 max-w-[200px]">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Default tax (%)
                </span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={tpl.defaultTaxPercent}
                  onChange={(e) =>
                    updateBillTemplate({ defaultTaxPercent: parseFloat(e.target.value) || 0 })
                  }
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                />
              </label>
            )}
          </section>

          {/* 4. Custom Fields */}
          <section className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
            <h2 className="font-title text-title-md font-semibold text-on-surface">
              4. Your custom bill fields
            </h2>
            <p className="text-label-md text-muted">
              Add any extra details you need (e.g. PO Number, Reading Start/End, Supervisor, Driver Bata).
            </p>

            {tpl.customFields.length > 0 && (
              <div className="flex flex-col gap-2">
                {tpl.customFields.map((field) => (
                  <div key={field.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={field.label}
                      placeholder="Field label"
                      onChange={(e) =>
                        handleUpdateCustomField(field.id, { label: e.target.value })
                      }
                      className="col-span-5 min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                    />
                    <input
                      type="text"
                      value={field.value}
                      placeholder="Default value (optional)"
                      onChange={(e) =>
                        handleUpdateCustomField(field.id, { value: e.target.value })
                      }
                      className="col-span-5 min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomField(field.id)}
                      aria-label={`Remove ${field.label}`}
                      className="col-span-2 inline-flex items-center justify-center min-h-[44px] rounded border border-error bg-error-container text-on-error-container cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
              <input
                type="text"
                value={newFieldLabel}
                placeholder="New field name"
                onChange={(e) => setNewFieldLabel(e.target.value)}
                className="sm:col-span-5 min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              />
              <input
                type="text"
                value={newFieldValue}
                placeholder="Default value"
                onChange={(e) => setNewFieldValue(e.target.value)}
                className="sm:col-span-4 min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              />
              <button
                type="button"
                onClick={handleAddCustomField}
                className="sm:col-span-3 inline-flex items-center justify-center gap-1 min-h-[48px] px-3 rounded bg-primary text-on-primary font-label text-label-md font-semibold cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
          </section>

          {/* 5. Payment Details, Terms & Signature */}
          <section className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
            <h2 className="font-title text-title-md font-semibold text-on-surface">
              5. Payment details, terms &amp; signature
            </h2>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                Bank / UPI payment details
              </span>
              <textarea
                rows={2}
                value={tpl.paymentDetails}
                placeholder="e.g. GPay / PhonePe: 98400 00000 • UPI: business@okaxis"
                onChange={(e) => updateBillTemplate({ paymentDetails: e.target.value })}
                className="p-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                Default terms &amp; notes
              </span>
              <textarea
                rows={2}
                value={tpl.termsText}
                placeholder="e.g. Payment due within 7 days. Thank you for your business."
                onChange={(e) => updateBillTemplate({ termsText: e.target.value })}
                className="p-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              />
            </label>
            <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={tpl.showSignature}
                onChange={(e) => updateBillTemplate({ showSignature: e.target.checked })}
                className="w-5 h-5 accent-primary"
              />
              <span className="font-label text-label-md font-semibold text-on-surface">
                Show signature line on bill PDF
              </span>
            </label>
            {tpl.showSignature && (
              <label className="flex flex-col gap-1 pl-7">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Signature label
                </span>
                <input
                  type="text"
                  value={tpl.signatureLabel}
                  placeholder="Authorized Signature"
                  onChange={(e) => updateBillTemplate({ signatureLabel: e.target.value })}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                />
              </label>
            )}
          </section>
        </div>

        {/* RIGHT: Live Bill Preview */}
        <section className="lg:col-span-6 lg:sticky lg:top-24 flex flex-col gap-2">
          <p className="font-label text-label-md font-semibold text-muted">
            Live bill preview (updates as you edit)
          </p>
          <div className="bg-surface border border-outline rounded-md overflow-hidden shadow-sm">
            {/* Header Band */}
            <div
              className={`${activeTheme.bgClass} text-white px-5 py-4 flex items-center justify-between gap-3 border-b-4 ${activeTheme.borderClass}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {tpl.showLogo && (
                  <img
                    src={BRAND_LOGO_URL}
                    alt="Bill Easierzz"
                    className="h-12 w-auto object-contain shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-headline text-title-lg font-bold text-white leading-tight truncate">
                    {biz.name || 'Your Business Name'}
                  </p>
                  {tpl.address && (
                    <p className="text-label-sm text-white/80 truncate">{tpl.address}</p>
                  )}
                  {(biz.phone || biz.email) && (
                    <p className="text-label-sm text-white/80 tabular-nums truncate">
                      {[biz.phone ? `Ph: ${biz.phone}` : '', biz.email].filter(Boolean).join(' • ')}
                    </p>
                  )}
                  {tpl.gstin && (
                    <p className="text-label-sm font-semibold text-white/95 tabular-nums">
                      GSTIN: {tpl.gstin}
                    </p>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="font-title text-title-md font-bold text-white uppercase">
                  {tpl.title || 'WORK BILL'}
                </p>
                <p className="text-label-sm text-white/85 tabular-nums">
                  No: {tpl.numberPrefix || 'BE-'}001
                </p>
              </div>
            </div>

            <div className="p-5 flex flex-col gap-4 text-label-md">
              {/* Meta */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-surface-container-low p-3 rounded border border-outline">
                <div>
                  <p className="text-label-sm font-semibold text-muted">BILL TO</p>
                  <p className="font-semibold text-on-surface">Customer Name</p>
                  {tpl.showProject && <p className="text-muted">Project / Site Name</p>}
                </div>
                {tpl.showVehicleOperator && (
                  <div>
                    <p className="text-label-sm font-semibold text-muted">VEHICLE &amp; OPERATOR</p>
                    <p className="font-semibold text-on-surface">Vehicle Name &amp; No.</p>
                    <p className="text-muted">Operator Name</p>
                  </div>
                )}
              </div>

              {/* Custom Fields */}
              {tpl.customFields.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 border border-outline rounded p-2.5">
                  {tpl.customFields.map((f) => (
                    <div key={f.id} className="text-label-sm">
                      <span className="font-semibold text-muted">{f.label}: </span>
                      <span className="text-on-surface">{f.value || '—'}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Table */}
              <div className="overflow-x-auto border border-outline rounded">
                <table className="w-full text-left border-collapse text-label-sm">
                  <thead className={`${activeTheme.bgClass} text-white`}>
                    <tr>
                      <th className="px-2 py-2">#</th>
                      {tpl.showDate && <th className="px-2 py-2">Date</th>}
                      {tpl.showTimeRange && <th className="px-2 py-2">{tpl.itemLabel || 'Item'}</th>}
                      {tpl.showMetaCode && <th className="px-2 py-2">{tpl.metaCodeLabel || 'Code'}</th>}
                      {tpl.showBreak && <th className="px-2 py-2 text-right">Break</th>}
                      <th className="px-2 py-2 text-right">{tpl.qtyLabel || 'Qty'}</th>
                      {tpl.showUnit && <th className="px-2 py-2">{tpl.unitLabel || 'Unit'}</th>}
                      <th className="px-2 py-2 text-right">{tpl.rateLabel || 'Rate'}</th>
                      <th className="px-2 py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-outline tabular-nums text-muted">
                      <td className="px-2 py-2.5">1</td>
                      {tpl.showDate && <td className="px-2 py-2.5">DD-MM-YYYY</td>}
                      {tpl.showTimeRange && <td className="px-2 py-2.5">{activePreset.sampleItem}</td>}
                      {tpl.showMetaCode && (
                        <td className="px-2 py-2.5">
                          {tpl.category === 'medical' ? 'B2401 / 12-27' : '1006'}
                        </td>
                      )}
                      {tpl.showBreak && <td className="px-2 py-2.5 text-right">0 h</td>}
                      <td className="px-2 py-2.5 text-right">{isMarket ? '2' : '8 h'}</td>
                      {tpl.showUnit && <td className="px-2 py-2.5">{activePreset.sampleUnit}</td>}
                      <td className="px-2 py-2.5 text-right">{formatINR(isMarket ? 60 : 1200)}</td>
                      <td className="px-2 py-2.5 text-right font-semibold text-on-surface">
                        {formatINR(isMarket ? 120 : 9600)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Totals Preview */}
              <div className="flex flex-col sm:flex-row justify-between gap-4 pt-1">
                <div className="flex-1 flex flex-col gap-2 text-label-sm text-muted">
                  {tpl.paymentDetails && (
                    <div>
                      <p className="font-semibold text-on-surface">Payment Details</p>
                      <p className="whitespace-pre-line">{tpl.paymentDetails}</p>
                    </div>
                  )}
                  {tpl.termsText && (
                    <div>
                      <p className="font-semibold text-on-surface">Terms &amp; Notes</p>
                      <p className="whitespace-pre-line">{tpl.termsText}</p>
                    </div>
                  )}
                </div>
                <div className="sm:w-56 bg-surface-container-low border border-outline rounded p-3 flex flex-col gap-1 text-label-sm tabular-nums">
                  {tpl.enableExtraExpenses && (
                    <div className="flex justify-between">
                      <span className="text-muted">{tpl.extraExpensesLabel || 'Extras'}</span>
                      <span>+ {formatINR(0)}</span>
                    </div>
                  )}
                  {tpl.enableDiscount && (
                    <div className="flex justify-between">
                      <span className="text-muted">Discount</span>
                      <span>- {formatINR(0)}</span>
                    </div>
                  )}
                  {tpl.enableTax && (
                    <div className="flex justify-between">
                      <span className="text-muted">GST ({tpl.defaultTaxPercent}%)</span>
                      <span>+ {formatINR(0)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-semibold text-on-surface">
                    <span>Total</span>
                    <span>{formatINR(0)}</span>
                  </div>
                  {tpl.showAdvance && (
                    <div className="flex justify-between text-success">
                      <span>Advance / Paid</span>
                      <span>- {formatINR(0)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-outline pt-1.5 mt-1 font-bold text-primary">
                    <span>Balance Due</span>
                    <span>{formatINR(0)}</span>
                  </div>
                </div>
              </div>

              {tpl.showSignature && (
                <div className="flex justify-end pt-6">
                  <div className="border-t border-outline-strong w-44 text-center pt-1 text-label-sm text-muted">
                    {tpl.signatureLabel || 'Authorized Signature'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
