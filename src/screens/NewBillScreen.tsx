import { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Carrot,
  Copy,
  FileText,
  Keyboard,
  Pill,
  Plus,
  ShoppingBasket,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Truck,
} from 'lucide-react';
import { LanguageToggle } from '../components/LanguageToggle';
import { SiteProofSection } from '../components/SiteProofSection';
import { BILL_CATEGORY_ORDER, BILL_PRESETS, isMarketplaceCategory } from '../data/seed';
import { useApp } from '../store';
import type { BillCategory, BillLineItem, CustomBillField, SiteProofPhoto } from '../types';
import { applyRounding, formatINR, todayDDMMYYYY } from '../utils';

const CAT_ICON_MAP: Record<BillCategory, typeof Truck> = {
  work: Truck,
  supermarket: ShoppingCart,
  grocery: ShoppingBasket,
  vegetables: Carrot,
  medical: Pill,
  custom: Sparkles,
};

const COPY = {
  en: {
    pageTitle: 'New bill',
    pageSub: 'Mix typed and scanned rows in one bill',
    modeManual: 'Enter manually',
    modeManualSub: 'Active • Totals update live',
    modeScan: 'Scan notebook photo',
    modeScanSub: 'Add rows from AI photo check',
    billFor: 'Bill details',
    custLabel: 'Customer',
    projLabel: 'Project / Site',
    vehLabel: 'Vehicle',
    opLabel: 'Operator',
    workRows: 'Work rows',
    addRow: 'Add row',
    advanceLabel: 'Advance received (₹)',
    total: 'Total work',
    advance: 'Less advance',
    balance: 'Balance due',
    saveDraft: 'Save draft',
    previewIssue: 'Preview & issue PDF',
  },
  ta: {
    pageTitle: 'புதிய பில்',
    pageSub: 'தட்டச்சு & படம் எடுத்த வரிகளை ஒன்றாக சேர்க்கலாம்',
    modeManual: 'கையால் தட்டச்சு செய்',
    modeManualSub: 'செயலில் • மொத்தம் உடனே மாறும்',
    modeScan: 'நோட்டுப் படம் எடு',
    modeScanSub: 'AI சரிபார்ப்பில் இருந்து சேர்க்கவும்',
    billFor: 'பில் விவரங்கள்',
    custLabel: 'வாடிக்கையாளர்',
    projLabel: 'வேலை இடம்',
    vehLabel: 'வாகனம்',
    opLabel: 'ஓட்டுநர்',
    workRows: 'வேலை வரிகள்',
    addRow: 'வரி சேர்',
    advanceLabel: 'பெற்ற முன்பணம் (₹)',
    total: 'மொத்த வேலை',
    advance: 'முன்பணம் கழிவு',
    balance: 'மீதித் தொகை',
    saveDraft: 'வரைவாக சேமி',
    previewIssue: 'PDF பில் பார் & வெளியிடு',
  },
};

export function NewBillScreen() {
  const {
    state,
    draftPreset,
    navigate,
    saveBillFromEditor,
    addCustomer,
    addProject,
    addVehicle,
  } = useApp();
  const t = COPY[state.lang];

  const [category, setCategory] = useState<BillCategory>(
    draftPreset?.category ?? 'work'
  );
  const isMarket = isMarketplaceCategory(category);
  const activePreset = BILL_PRESETS[category];
  const tpl =
    state.billTemplate.category === category
      ? state.billTemplate
      : {
          ...activePreset.template,
          headerTheme: state.billTemplate.headerTheme,
          address: state.billTemplate.address,
          gstin: state.billTemplate.gstin,
          paymentDetails: state.billTemplate.paymentDetails,
          showLogo: state.billTemplate.showLogo,
          showSignature: state.billTemplate.showSignature,
          signatureLabel:
            state.billTemplate.signatureLabel || activePreset.template.signatureLabel,
          customFields: activePreset.template.customFields.map((f) => ({ ...f })),
        };

  const [customer, setCustomer] = useState(
    draftPreset?.customer || (!isMarket ? state.customers[0]?.name || '' : '')
  );
  const [project, setProject] = useState(
    draftPreset?.project || (!isMarket ? state.projects[0]?.name || '' : '')
  );
  const [vehicle, setVehicle] = useState(
    draftPreset?.vehicle || (!isMarket ? state.vehicles[0]?.name || '' : '')
  );
  const [operator, setOperator] = useState(
    draftPreset?.operator || (!isMarket ? state.operators[0]?.name || '' : '')
  );
  const [advance, setAdvance] = useState<number>(draftPreset?.advance ?? 0);

  const [rows, setRows] = useState<BillLineItem[]>(
    draftPreset?.items && draftPreset.items.length > 0
      ? draftPreset.items
      : [
          {
            id: 'row_1',
            date: todayDDMMYYYY(),
            timeRange: '',
            description: '',
            unitsLabel: activePreset.sampleUnit,
            breakHours: 0,
            netHours: isMarket ? 1 : 0,
            rate: isMarket ? 0 : state.vehicles[0]?.rate ?? 0,
            source: 'manual',
          },
        ]
  );

  const [extraExpenses, setExtraExpenses] = useState<number>(draftPreset?.extraExpenses ?? 0);
  const [discount, setDiscount] = useState<number>(draftPreset?.discount ?? 0);
  const [taxPercent, setTaxPercent] = useState<number>(
    draftPreset?.taxPercent ?? (tpl.enableTax ? tpl.defaultTaxPercent : 0)
  );
  const [notes, setNotes] = useState<string>(draftPreset?.notes ?? tpl.termsText ?? '');
  const [customFields, setCustomFields] = useState<CustomBillField[]>(
    draftPreset?.customFields && draftPreset.customFields.length > 0
      ? draftPreset.customFields
      : tpl.customFields.map((f) => ({ ...f }))
  );
  const [siteProofs, setSiteProofs] = useState<SiteProofPhoto[]>(
    draftPreset?.siteProofs && draftPreset.siteProofs.length > 0 ? draftPreset.siteProofs : []
  );

  const [quickAdd, setQuickAdd] = useState<'customer' | 'project' | 'vehicle' | null>(null);
  const [quickName, setQuickName] = useState('');
  const [quickRate, setQuickRate] = useState('');

  const handleSelectCategory = (nextCat: BillCategory) => {
    setCategory(nextCat);
    const nextPreset = BILL_PRESETS[nextCat];
    setTaxPercent(nextPreset.template.enableTax ? nextPreset.template.defaultTaxPercent : 0);
    setNotes(nextPreset.template.termsText || '');
    setCustomFields(nextPreset.template.customFields.map((f) => ({ ...f })));
    if (isMarketplaceCategory(nextCat)) {
      setRows((prev) =>
        prev.map((r) => ({
          ...r,
          unitsLabel: r.unitsLabel && r.unitsLabel !== 'hr' ? r.unitsLabel : nextPreset.sampleUnit,
          netHours: r.netHours > 0 ? r.netHours : 1,
        }))
      );
    }
  };

  const subtotal = rows.reduce((sum, r) => {
    const qty = isMarket ? r.netHours : applyRounding(r.netHours, state.business.hourRounding);
    return sum + qty * r.rate;
  }, 0);
  const afterDiscount = Math.max(
    0,
    subtotal + (tpl.enableExtraExpenses ? extraExpenses : 0) - (tpl.enableDiscount ? discount : 0)
  );
  const taxAmount = tpl.enableTax && taxPercent > 0 ? (afterDiscount * taxPercent) / 100 : 0;
  const total = Math.round(afterDiscount + taxAmount);
  const balance = total - advance;

  const updateRow = (id: string, patch: Partial<BillLineItem>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const addRow = () => {
    const matchedVeh = state.vehicles.find((v) => v.name === vehicle);
    setRows((prev) => [
      ...prev,
      {
        id: `row_${Date.now()}`,
        date: todayDDMMYYYY(),
        timeRange: '',
        description: '',
        unitsLabel: activePreset.sampleUnit,
        breakHours: 0,
        netHours: isMarket ? 1 : 0,
        rate: isMarket ? 0 : matchedVeh?.rate ?? 0,
        source: 'manual',
      },
    ]);
  };

  const copyRow = (row: BillLineItem) => {
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.id === row.id);
      const clone: BillLineItem = { ...row, id: `row_${Date.now()}`, source: 'manual' };
      return [...prev.slice(0, idx + 1), clone, ...prev.slice(idx + 1)];
    });
  };

  const removeRow = (id: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleQuickAddSave = () => {
    if (!quickName.trim()) return;
    if (quickAdd === 'customer') {
      const c = addCustomer(quickName.trim());
      setCustomer(c.name);
    } else if (quickAdd === 'project') {
      const p = addProject(quickName.trim(), customer);
      setProject(p.name);
    } else if (quickAdd === 'vehicle') {
      const v = addVehicle({ name: quickName.trim(), rate: Number(quickRate) || 0, unit: 'Per hour' });
      setVehicle(v.name);
    }
    setQuickName('');
    setQuickAdd(null);
  };

  const handleSave = (issueNow: boolean) => {
    const bill = saveBillFromEditor({
      editingBillId: draftPreset?.editingBillId,
      category,
      customer: customer || (isMarket ? 'Walk-in Customer' : ''),
      project,
      vehicle,
      operator,
      items: rows,
      advance,
      issueNow,
      extraExpenses: tpl.enableExtraExpenses ? extraExpenses : 0,
      extraExpensesLabel: tpl.extraExpensesLabel,
      discount: tpl.enableDiscount ? discount : 0,
      taxPercent: tpl.enableTax ? taxPercent : 0,
      notes,
      customFields,
      siteProofs: siteProofs.length > 0 ? siteProofs : undefined,
    });
    if (issueNow) {
      navigate('documents', { billId: bill.id });
    } else {
      navigate('bills');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="bg-surface border-b border-outline sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 min-h-[64px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('home')}
              aria-label="Back to Home"
              className="inline-flex items-center justify-center w-12 h-12 rounded border border-outline-strong bg-surface text-on-surface shrink-0 hover:bg-surface-container-low cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="font-headline text-title-lg font-bold text-on-surface truncate">
                {t.pageTitle}
              </h1>
              <p className="text-label-md text-muted truncate">{t.pageSub}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('bill-format')}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-primary font-label text-label-md font-semibold hover:bg-surface-container-low cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Bill format</span>
            </button>
            <LanguageToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-4 flex flex-col gap-4 pb-12">
        {/* Optional Site Proof Photo & GPS Coordinates (above Scan photo) */}
        <SiteProofSection
          proofs={siteProofs}
          onChange={setSiteProofs}
          onPlaceDetected={(placeName) => {
            setProject(placeName);
          }}
        />

        {/* Mode Switch (Enter manually / Scan notebook photo underneath) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-primary text-on-primary border border-primary rounded-md p-3 flex items-center gap-3 min-h-[48px]">
            <Keyboard className="w-5 h-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-label text-label-lg font-semibold">{t.modeManual}</p>
              <p className="text-label-sm opacity-90">{t.modeManualSub}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('photo-scan')}
            className="bg-amber-container text-on-amber border border-amber rounded-md p-3 flex items-center gap-3 min-h-[48px] text-left hover:opacity-95 cursor-pointer"
          >
            <Camera className="w-5 h-5 text-on-amber-container shrink-0" aria-hidden="true" />
            <div>
              <p className="font-label text-label-lg font-semibold">{t.modeScan}</p>
              <p className="text-label-sm text-on-amber-container">{t.modeScanSub}</p>
            </div>
          </button>
        </section>

        {/* Bill Type & Marketplace Selector */}
        <section className="bg-surface border border-outline rounded-md p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm font-semibold text-muted uppercase">
              Bill type &amp; marketplace
            </span>
            <button
              type="button"
              onClick={() => navigate('bill-format')}
              className="text-label-sm font-semibold text-primary hover:underline cursor-pointer"
            >
              Customize columns &amp; design
            </button>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {BILL_CATEGORY_ORDER.map((catId) => {
              const preset = BILL_PRESETS[catId];
              const Icon = CAT_ICON_MAP[catId];
              const active = category === catId;
              return (
                <button
                  key={catId}
                  type="button"
                  onClick={() => handleSelectCategory(catId)}
                  className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded border font-label text-label-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface border-outline-strong text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{preset.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Bill Details */}
        <section className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
          <h2 className="font-title text-title-md font-semibold text-on-surface">
            {isMarket ? `${activePreset.shortLabel} bill details` : t.billFor}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                {t.custLabel}
              </span>
              <select
                value={customer}
                onChange={(e) => {
                  if (e.target.value === '__new__') {
                    setQuickAdd('customer');
                  } else {
                    setCustomer(e.target.value);
                  }
                }}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              >
                <option value="">Select customer</option>
                {state.customers.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
                {customer && !state.customers.some((c) => c.name === customer) && (
                  <option value={customer}>{customer}</option>
                )}
                <option value="__new__">+ Add new customer</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                {t.projLabel}
              </span>
              <select
                value={project}
                onChange={(e) => {
                  if (e.target.value === '__new__') {
                    setQuickAdd('project');
                  } else {
                    setProject(e.target.value);
                  }
                }}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              >
                <option value="">Select project</option>
                {state.projects.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
                {project && !state.projects.some((p) => p.name === project) && (
                  <option value={project}>{project}</option>
                )}
                <option value="__new__">+ Add new project</option>
              </select>
            </label>
          </div>

          {isMarket ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Customer name (optional)
                </span>
                <input
                  type="text"
                  value={customer}
                  placeholder="Walk-in Customer / Name"
                  onChange={(e) => setCustomer(e.target.value)}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  {category === 'medical' ? 'Hospital / Patient Ref' : 'Shop / Counter / Ref'}
                </span>
                <input
                  type="text"
                  value={project}
                  placeholder={category === 'medical' ? 'e.g. OP-124' : 'Optional note or order no.'}
                  onChange={(e) => setProject(e.target.value)}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  {t.vehLabel}
                </span>
                <select
                  value={vehicle}
                  onChange={(e) => {
                    if (e.target.value === '__new__') {
                      setQuickAdd('vehicle');
                    } else {
                      setVehicle(e.target.value);
                    }
                  }}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                >
                  <option value="">Select vehicle</option>
                  {state.vehicles.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                  {vehicle && !state.vehicles.some((v) => v.name === vehicle) && (
                    <option value={vehicle}>{vehicle}</option>
                  )}
                  <option value="__new__">+ Add new vehicle</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  {t.opLabel}
                </span>
                <input
                  type="text"
                  value={operator}
                  placeholder="Operator name"
                  onChange={(e) => setOperator(e.target.value)}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                />
              </label>
            </div>
          )}

          {customFields.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-outline">
              {customFields.map((field) => (
                <label key={field.id} className="flex flex-col gap-1">
                  <span className="font-label text-label-md font-semibold text-on-surface">
                    {field.label}
                  </span>
                  <input
                    type="text"
                    value={field.value}
                    placeholder={`Enter ${field.label}`}
                    onChange={(e) =>
                      setCustomFields((prev) =>
                        prev.map((f) =>
                          f.id === field.id ? { ...f, value: e.target.value } : f
                        )
                      )
                    }
                    className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                  />
                </label>
              ))}
            </div>
          )}
        </section>

        {/* Work / Item Rows */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-md font-semibold text-on-surface">
              {isMarket ? `Items (${rows.length})` : `${t.workRows} (${rows.length})`}
            </h2>
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1.5 min-h-[48px] px-4 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg font-semibold hover:bg-surface-container-low cursor-pointer"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
              <span>{isMarket ? 'Add item' : t.addRow}</span>
            </button>
          </div>

          {rows.map((row, idx) => {
            const effHours = isMarket
              ? row.netHours
              : applyRounding(row.netHours, state.business.hourRounding);
            const amt = effHours * row.rate;

            return (
              <article
                key={row.id}
                className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-label text-label-md font-semibold text-primary">
                      Row {idx + 1}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-sm font-semibold ${
                        row.source === 'photo'
                          ? 'bg-primary-container text-on-primary-container'
                          : 'bg-surface-container text-on-surface'
                      }`}
                    >
                      {row.source === 'photo' ? (
                        <>
                          <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>From photo</span>
                        </>
                      ) : (
                        <>
                          <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Typed</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyRow(row)}
                      aria-label={`Copy row ${idx + 1}`}
                      className="inline-flex items-center justify-center w-12 h-12 rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-container-low cursor-pointer"
                    >
                      <Copy className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRow(row.id)}
                      disabled={rows.length <= 1}
                      aria-label={`Remove row ${idx + 1}`}
                      className="inline-flex items-center justify-center w-12 h-12 rounded border border-error bg-error-container text-on-error-container disabled:opacity-40 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {isMarket ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <label className="sm:col-span-8 flex flex-col gap-1">
                        <span className="font-label text-label-md font-semibold text-on-surface">
                          {tpl.itemLabel || 'Item Name'}
                        </span>
                        <input
                          type="text"
                          value={row.description ?? row.timeRange}
                          placeholder={activePreset.sampleItem}
                          onChange={(e) =>
                            updateRow(row.id, {
                              description: e.target.value,
                              timeRange: e.target.value,
                            })
                          }
                          className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                        />
                      </label>
                      {tpl.showMetaCode && (
                        <label className="sm:col-span-4 flex flex-col gap-1">
                          <span className="font-label text-label-md font-semibold text-on-surface">
                            {tpl.metaCodeLabel || 'Code / Batch'}
                          </span>
                          <input
                            type="text"
                            value={row.metaCode ?? ''}
                            placeholder={category === 'medical' ? 'B2401 / 12-27' : 'HSN / Code'}
                            onChange={(e) => updateRow(row.id, { metaCode: e.target.value })}
                            className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                          />
                        </label>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-end">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md font-semibold text-on-surface">
                          {tpl.qtyLabel || 'Qty'}
                        </span>
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          value={row.netHours}
                          onChange={(e) =>
                            updateRow(row.id, { netHours: parseFloat(e.target.value) || 0 })
                          }
                          className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                        />
                      </label>
                      {tpl.showUnit && (
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-md font-semibold text-on-surface">
                            {tpl.unitLabel || 'Unit'}
                          </span>
                          <select
                            value={row.unitsLabel || activePreset.sampleUnit}
                            onChange={(e) => updateRow(row.id, { unitsLabel: e.target.value })}
                            className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                          >
                            {activePreset.units.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md font-semibold text-on-surface">
                          {tpl.rateLabel || 'Rate'} (₹)
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={row.rate}
                          onChange={(e) =>
                            updateRow(row.id, { rate: parseFloat(e.target.value) || 0 })
                          }
                          className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                        />
                      </label>
                      <div className="bg-surface-container-low border border-outline rounded px-3 min-h-[48px] flex items-center justify-between gap-2">
                        <span className="font-label text-label-sm font-semibold text-muted">
                          Amt
                        </span>
                        <span className="font-title text-title-md font-bold text-on-surface tabular-nums">
                          {formatINR(amt)}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md font-semibold text-on-surface">
                          Date
                        </span>
                        <input
                          type="text"
                          value={row.date}
                          placeholder="DD-MM-YYYY"
                          onChange={(e) => updateRow(row.id, { date: e.target.value })}
                          className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md font-semibold text-on-surface">
                          Start – End time
                        </span>
                        <input
                          type="text"
                          value={row.timeRange}
                          placeholder="e.g. 8:00 AM – 5:30 PM"
                          onChange={(e) => updateRow(row.id, { timeRange: e.target.value })}
                          className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md font-semibold text-on-surface">
                          Break (hrs)
                        </span>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          value={row.breakHours}
                          onChange={(e) =>
                            updateRow(row.id, { breakHours: parseFloat(e.target.value) || 0 })
                          }
                          className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 items-end">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md font-semibold text-on-surface">
                          {tpl.qtyLabel || 'Net hours'}
                        </span>
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          value={row.netHours}
                          onChange={(e) =>
                            updateRow(row.id, { netHours: parseFloat(e.target.value) || 0 })
                          }
                          className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-md font-semibold text-on-surface">
                          {tpl.rateLabel || 'Rate'} (₹)
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={row.rate}
                          onChange={(e) =>
                            updateRow(row.id, { rate: parseFloat(e.target.value) || 0 })
                          }
                          className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                        />
                      </label>
                      <div className="col-span-2 sm:col-span-1 bg-surface-container-low border border-outline rounded px-3 min-h-[48px] flex items-center justify-between gap-2">
                        <span className="font-label text-label-md font-semibold text-muted">
                          Amount
                        </span>
                        <span className="font-title text-title-lg font-bold text-on-surface tabular-nums">
                          {formatINR(amt)}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </section>

        {/* Advance, Extra Charges & Totals Summary */}
        <section className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {tpl.enableExtraExpenses && (
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  {tpl.extraExpensesLabel || 'Extra expenses'} (₹)
                </span>
                <input
                  type="number"
                  min="0"
                  value={extraExpenses}
                  onChange={(e) => setExtraExpenses(parseFloat(e.target.value) || 0)}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                />
              </label>
            )}
            {tpl.enableDiscount && (
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Discount (₹)
                </span>
                <input
                  type="number"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                />
              </label>
            )}
            {tpl.enableTax && (
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  GST / Tax (%)
                </span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(parseFloat(e.target.value) || 0)}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                />
              </label>
            )}
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                {t.advanceLabel}
              </span>
              <input
                type="number"
                min="0"
                value={advance}
                onChange={(e) => setAdvance(parseFloat(e.target.value) || 0)}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md font-semibold text-on-surface">
              Bill notes / terms (optional)
            </span>
            <input
              type="text"
              value={notes}
              placeholder="e.g. Payment due in 7 days"
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
            />
          </label>

          <div className="border-t border-outline pt-3 flex flex-col gap-1.5">
            {(extraExpenses > 0 || discount > 0 || taxAmount > 0) && (
              <div className="flex justify-between text-body-md">
                <span className="text-muted">Subtotal</span>
                <span className="tabular-nums">{formatINR(subtotal)}</span>
              </div>
            )}
            {tpl.enableExtraExpenses && extraExpenses > 0 && (
              <div className="flex justify-between text-body-md">
                <span className="text-muted">{tpl.extraExpensesLabel || 'Extras'}</span>
                <span className="tabular-nums">+ {formatINR(extraExpenses)}</span>
              </div>
            )}
            {tpl.enableDiscount && discount > 0 && (
              <div className="flex justify-between text-body-md">
                <span className="text-muted">Discount</span>
                <span className="text-success tabular-nums">- {formatINR(discount)}</span>
              </div>
            )}
            {tpl.enableTax && taxAmount > 0 && (
              <div className="flex justify-between text-body-md">
                <span className="text-muted">GST / Tax ({taxPercent}%)</span>
                <span className="tabular-nums">+ {formatINR(taxAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-body-md">
              <span className="text-muted">{t.total}</span>
              <span className="font-title text-title-md font-semibold text-on-surface tabular-nums">
                {formatINR(total)}
              </span>
            </div>
            <div className="flex justify-between text-body-md">
              <span className="text-muted">{t.advance}</span>
              <span className="text-on-surface tabular-nums">- {formatINR(advance)}</span>
            </div>
            <div className="flex justify-between border-t border-outline pt-2 mt-1">
              <span className="font-title text-title-lg font-semibold text-primary">
                {t.balance}
              </span>
              <span className="font-headline text-headline-md font-bold text-primary tabular-nums">
                {formatINR(balance)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="inline-flex items-center justify-center min-h-[48px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-lg font-semibold hover:bg-surface-container-low cursor-pointer"
            >
              {t.saveDraft}
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 cursor-pointer"
            >
              <FileText className="w-5 h-5" aria-hidden="true" />
              <span>{t.previewIssue}</span>
            </button>
          </div>
        </section>
      </main>

      {/* Quick Add Modal */}
      {quickAdd && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-surface border border-outline rounded-md p-6 w-full max-w-md flex flex-col gap-4">
            <h3 className="font-title text-title-lg font-semibold text-on-surface">
              Add new {quickAdd}
            </h3>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">Name</span>
              <input
                type="text"
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                placeholder={`Enter ${quickAdd} name`}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              />
            </label>
            {quickAdd === 'vehicle' && (
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Default rate (₹ / hr)
                </span>
                <input
                  type="number"
                  value={quickRate}
                  onChange={(e) => setQuickRate(e.target.value)}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                />
              </label>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setQuickAdd(null);
                  setQuickName('');
                }}
                className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleQuickAddSave}
                className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md font-semibold cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
