import { useState } from 'react';
import {
  Building2,
  FileSpreadsheet,
  MapPin,
  Plus,
  Settings,
  Shield,
  Truck,
  UserCheck,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useApp } from '../store';
import type { RateUnit } from '../types';
import { calcBillBalance, calcBillPaid, formatINR } from '../utils';

type AddKind = 'customer' | 'project' | 'vehicle' | 'operator' | null;

export function DirectoryScreen() {
  const { state, navigate, addCustomer, addProject, addVehicle, addOperator, showToast } = useApp();
  const [addKind, setAddKind] = useState<AddKind>(null);
  const [name, setName] = useState('');
  const [extra, setExtra] = useState('');
  const [rate, setRate] = useState('');
  const [unit, setUnit] = useState<RateUnit>('Per hour');

  const issuedBills = state.bills.filter((b) => b.status === 'Part paid' || b.status === 'Paid');
  const totalBilled = issuedBills.reduce((s, b) => s + b.total, 0);
  const totalReceived = issuedBills.reduce((s, b) => s + calcBillPaid(b), 0);
  const totalPending = issuedBills.reduce((s, b) => s + calcBillBalance(b), 0);

  const openModal = (kind: AddKind) => {
    setAddKind(kind);
    setName('');
    setExtra(kind === 'project' ? state.customers[0]?.name || '' : '');
    setRate('');
    setUnit('Per hour');
  };

  const handleSave = () => {
    if (!name.trim()) return;
    if (addKind === 'customer') {
      addCustomer(name.trim(), extra.trim());
      showToast('Customer added');
    } else if (addKind === 'project') {
      addProject(name.trim(), extra.trim() || state.customers[0]?.name || 'General');
      showToast('Project added');
    } else if (addKind === 'vehicle') {
      addVehicle({ name: name.trim(), rate: Number(rate) || 0, unit });
      showToast('Vehicle added');
    } else if (addKind === 'operator') {
      addOperator(name.trim(), extra.trim() || state.vehicles[0]?.name || 'General');
      showToast('Operator added');
    }
    setAddKind(null);
  };

  const customerSummary = (custName: string) => {
    const unpaid = state.bills
      .filter((b) => b.customer === custName && b.status === 'Part paid')
      .reduce((s, b) => s + calcBillBalance(b), 0);
    if (unpaid > 0) return { label: `Balance ${formatINR(unpaid)}`, className: 'text-primary' };
    const draft = state.bills
      .filter((b) => b.customer === custName && b.status === 'Draft')
      .reduce((s, b) => s + b.total, 0);
    if (draft > 0) return { label: `Draft ${formatINR(draft)}`, className: 'text-muted' };
    return { label: 'Settled', className: 'text-success' };
  };

  return (
    <AppShell current="directory">
      <header className="bg-surface border-b border-outline sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 min-h-[64px] flex items-center justify-between gap-2">
          <h1 className="font-headline text-title-lg font-bold text-on-surface truncate">
            Directory, Payments &amp; Reports
          </h1>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('settings')}
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low whitespace-nowrap cursor-pointer"
            >
              <Settings className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low whitespace-nowrap cursor-pointer"
            >
              <Shield className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>Admin</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-4 flex flex-col gap-6 pb-8">
        {/* 4 Directory Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Customers */}
          <article className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg font-semibold text-on-surface flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" aria-hidden="true" />
                <span>Customers</span>
              </h2>
              <div className="flex items-center gap-2">
                <span className="font-label text-label-md font-semibold text-muted tabular-nums">
                  {state.customers.length}
                </span>
                <button
                  type="button"
                  onClick={() => openModal('customer')}
                  aria-label="Add customer"
                  className="inline-flex items-center justify-center w-9 h-9 rounded border border-outline-strong text-primary hover:bg-surface-container-low cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="border-t border-outline pt-2 flex flex-col gap-2">
              {state.customers.length === 0 ? (
                <p className="text-body-md text-muted py-2">No customers added yet.</p>
              ) : (
                state.customers.map((c) => {
                  const info = customerSummary(c.name);
                  return (
                    <div key={c.id} className="flex justify-between gap-2 text-body-md">
                      <span className="font-title font-semibold text-on-surface">{c.name}</span>
                      <span className={`tabular-nums shrink-0 ${info.className}`}>{info.label}</span>
                    </div>
                  );
                })
              )}
            </div>
          </article>

          {/* Projects */}
          <article className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg font-semibold text-on-surface flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" aria-hidden="true" />
                <span>Projects</span>
              </h2>
              <div className="flex items-center gap-2">
                <span className="font-label text-label-md font-semibold text-muted tabular-nums">
                  {state.projects.length}
                </span>
                <button
                  type="button"
                  onClick={() => openModal('project')}
                  aria-label="Add project"
                  className="inline-flex items-center justify-center w-9 h-9 rounded border border-outline-strong text-primary hover:bg-surface-container-low cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="border-t border-outline pt-2 flex flex-col gap-2">
              {state.projects.length === 0 ? (
                <p className="text-body-md text-muted py-2">No projects added yet.</p>
              ) : (
                state.projects.map((p) => (
                  <div key={p.id} className="flex justify-between gap-2 text-body-md">
                    <span className="font-title font-semibold text-on-surface">{p.name}</span>
                    <span className="text-muted text-right">{p.customerName}</span>
                  </div>
                ))
              )}
            </div>
          </article>

          {/* Vehicles & Rates */}
          <article className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg font-semibold text-on-surface flex items-center gap-2">
                <Truck className="w-5 h-5 text-primary" aria-hidden="true" />
                <span>Vehicles &amp; Rates</span>
              </h2>
              <div className="flex items-center gap-2">
                <span className="font-label text-label-md font-semibold text-muted tabular-nums">
                  {state.vehicles.length}
                </span>
                <button
                  type="button"
                  onClick={() => openModal('vehicle')}
                  aria-label="Add vehicle"
                  className="inline-flex items-center justify-center w-9 h-9 rounded border border-outline-strong text-primary hover:bg-surface-container-low cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="border-t border-outline pt-2 flex flex-col gap-2">
              {state.vehicles.length === 0 ? (
                <p className="text-body-md text-muted py-2">No vehicles added yet.</p>
              ) : (
                state.vehicles.map((v) => {
                  const u =
                    v.unit === 'Per trip' ? 'trip' : v.unit === 'Per day' ? 'day' : v.unit === 'Fixed' ? 'fixed' : 'hr';
                  return (
                    <div key={v.id} className="flex justify-between gap-2 text-body-md">
                      <span className="font-title font-semibold text-on-surface">{v.name}</span>
                      <span className="text-muted tabular-nums shrink-0">
                        {formatINR(v.rate)} / {u}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </article>

          {/* Operators */}
          <article className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg font-semibold text-on-surface flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-primary" aria-hidden="true" />
                <span>Operators</span>
              </h2>
              <div className="flex items-center gap-2">
                <span className="font-label text-label-md font-semibold text-muted tabular-nums">
                  {state.operators.length}
                </span>
                <button
                  type="button"
                  onClick={() => openModal('operator')}
                  aria-label="Add operator"
                  className="inline-flex items-center justify-center w-9 h-9 rounded border border-outline-strong text-primary hover:bg-surface-container-low cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="border-t border-outline pt-2 flex flex-col gap-2">
              {state.operators.length === 0 ? (
                <p className="text-body-md text-muted py-2">No operators added yet.</p>
              ) : (
                state.operators.map((o) => (
                  <div key={o.id} className="flex justify-between gap-2 text-body-md">
                    <span className="font-title font-semibold text-on-surface">{o.name}</span>
                    <span className="text-muted">{o.vehicleLabel}</span>
                  </div>
                ))
              )}
            </div>
          </article>
        </section>

        {/* Payments, Advances & Reports */}
        <section className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              Payments, Advances &amp; Reports
            </h2>
            <button
              type="button"
              onClick={() => navigate('documents')}
              className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
              <span>Open PDF &amp; Excel reports</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-surface-container-low rounded p-4">
              <p className="font-label text-label-md font-semibold text-muted">
                Total billed (Issued)
              </p>
              <p className="font-headline text-headline-md font-bold text-on-surface tabular-nums">
                {formatINR(totalBilled)}
              </p>
            </div>
            <div className="bg-surface-container-low rounded p-4">
              <p className="font-label text-label-md font-semibold text-muted">
                Advances &amp; payments
              </p>
              <p className="font-headline text-headline-md font-bold text-success tabular-nums">
                {formatINR(totalReceived)}
              </p>
            </div>
            <div className="bg-surface-container-low rounded p-4">
              <p className="font-label text-label-md font-semibold text-muted">Pending balance</p>
              <p className="font-headline text-headline-md font-bold text-primary tabular-nums">
                {formatINR(totalPending)}
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Add Entity Modal */}
      {addKind && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-surface border border-outline rounded-md p-6 w-full max-w-md flex flex-col gap-4">
            <h3 className="font-title text-title-lg font-semibold text-on-surface capitalize">
              Add {addKind}
            </h3>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={`Enter ${addKind} name`}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              />
            </label>

            {addKind === 'customer' && (
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Phone (optional)
                </span>
                <input
                  type="tel"
                  value={extra}
                  onChange={(e) => setExtra(e.target.value)}
                  placeholder="Phone number"
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                />
              </label>
            )}

            {addKind === 'project' && (
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Customer
                </span>
                <select
                  value={extra}
                  onChange={(e) => setExtra(e.target.value)}
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                >
                  {state.customers.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {addKind === 'vehicle' && (
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md font-semibold text-on-surface">
                    Rate (₹)
                  </span>
                  <input
                    type="number"
                    value={rate}
                    onChange={(e) => setRate(e.target.value)}
                    className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md font-semibold text-on-surface">
                    Unit
                  </span>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as RateUnit)}
                    className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                  >
                    <option value="Per hour">Per hour</option>
                    <option value="Per day">Per day</option>
                    <option value="Per trip">Per trip</option>
                    <option value="Fixed">Fixed</option>
                  </select>
                </label>
              </div>
            )}

            {addKind === 'operator' && (
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md font-semibold text-on-surface">
                  Assigned vehicle
                </span>
                <input
                  type="text"
                  value={extra}
                  onChange={(e) => setExtra(e.target.value)}
                  placeholder="Vehicle name"
                  className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                />
              </label>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddKind(null)}
                className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md font-semibold cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
