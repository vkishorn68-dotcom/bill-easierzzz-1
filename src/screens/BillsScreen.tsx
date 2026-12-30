import { useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  FileEdit,
  FileText,
  IndianRupee,
  MapPin,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { BILL_CATEGORY_ORDER, BILL_PRESETS } from '../data/seed';
import { useApp } from '../store';
import type { Bill, BillCategory } from '../types';
import { calcBillBalance, calcBillPaid, formatINR } from '../utils';

export function BillsScreen() {
  const {
    state,
    navigate,
    openNewBillFromPreset,
    openNewBillForCategory,
    openEditBill,
    addPayment,
    cancelBill,
  } = useApp();
  const [filterCat, setFilterCat] = useState<'all' | BillCategory>('all');
  const [payingBill, setPayingBill] = useState<Bill | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Cash');
  const [cancellingBill, setCancellingBill] = useState<Bill | null>(null);

  const filteredBills =
    filterCat === 'all'
      ? state.bills
      : state.bills.filter((b) => (b.category ?? 'work') === filterCat);

  const openPayModal = (bill: Bill) => {
    setPayingBill(bill);
    setPayAmount(String(calcBillBalance(bill)));
    setPayMethod('UPI / GPay');
  };

  const confirmPayment = () => {
    if (!payingBill) return;
    const amt = parseFloat(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    addPayment(payingBill.id, amt, payMethod);
    setPayingBill(null);
  };

  const confirmCancel = () => {
    if (!cancellingBill) return;
    cancelBill(cancellingBill.id);
    setCancellingBill(null);
  };

  return (
    <AppShell current="bills">
      <header className="bg-surface border-b border-outline sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 min-h-[64px] flex items-center justify-between gap-2">
          <h1 className="font-headline text-title-lg font-bold text-on-surface">Bills</h1>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('bill-format')}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-primary font-label text-label-md font-semibold hover:bg-surface-container-low whitespace-nowrap cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Customize</span>
            </button>
            <button
              type="button"
              onClick={() => openNewBillFromPreset(null)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md font-semibold hover:opacity-95 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New bill</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-4 flex flex-col gap-3 pb-8">
        {/* Marketplace Quick Start & Filter Bar */}
        <section className="bg-surface border border-outline rounded-md p-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-label text-label-sm font-semibold text-muted uppercase">
              Marketplace bills (Supermarket, Groceries, Vegetables, Medical)
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {BILL_CATEGORY_ORDER.filter((c) => c !== 'work').map((catId) => (
              <button
                key={catId}
                type="button"
                onClick={() => openNewBillForCategory(catId)}
                className="inline-flex items-center gap-1 min-h-[38px] px-3 rounded border border-outline-strong bg-surface-container-low text-on-surface font-label text-label-sm font-semibold hover:border-primary hover:text-primary whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{BILL_PRESETS[catId].shortLabel}</span>
              </button>
            ))}
          </div>
          {state.bills.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-outline">
              <button
                type="button"
                onClick={() => setFilterCat('all')}
                className={`min-h-[34px] px-3 rounded-full font-label text-label-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  filterCat === 'all'
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-muted hover:text-on-surface'
                }`}
              >
                All ({state.bills.length})
              </button>
              {BILL_CATEGORY_ORDER.map((catId) => {
                const count = state.bills.filter((b) => (b.category ?? 'work') === catId).length;
                if (count === 0) return null;
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => setFilterCat(catId)}
                    className={`min-h-[34px] px-3 rounded-full font-label text-label-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      filterCat === catId
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-muted hover:text-on-surface'
                    }`}
                  >
                    {BILL_PRESETS[catId].shortLabel} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {filteredBills.length === 0 ? (
          <section className="bg-surface border border-outline rounded-md p-8 flex flex-col items-center text-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
              <FileText className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              {state.bills.length === 0 ? 'No bills yet' : 'No bills in this category'}
            </h2>
            <p className="text-body-md text-muted max-w-sm">
              Create a work, supermarket, grocery, vegetable, medical, or custom bill in seconds.
            </p>
            <button
              type="button"
              onClick={() => openNewBillFromPreset(null)}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 cursor-pointer"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
              <span>Create bill</span>
            </button>
          </section>
        ) : (
        filteredBills.map((bill) => {
          const paid = calcBillPaid(bill);
          const balance = calcBillBalance(bill);

          if (bill.status === 'Part paid') {
            return (
              <article
                key={bill.id}
                className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-label text-label-md font-semibold text-muted tabular-nums">
                      Bill #{bill.number} • {bill.date}
                    </p>
                    <h2 className="font-title text-title-lg font-semibold text-on-surface">
                      {bill.customer}
                    </h2>
                    <p className="text-body-md text-muted">
                      {bill.project || bill.vehicle
                        ? [bill.project, bill.vehicle].filter(Boolean).join(' • ')
                        : `${BILL_PRESETS[bill.category ?? 'work'].shortLabel} • ${bill.items.length} ${bill.items.length === 1 ? 'item' : 'items'}`}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm font-semibold shrink-0 whitespace-nowrap">
                    <Clock className="w-4 h-4" aria-hidden="true" />
                    <span>Part paid</span>
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-surface-container-low rounded p-3 text-center">
                  <div>
                    <p className="font-label text-label-sm font-semibold text-muted">Total</p>
                    <p className="font-title text-title-md font-semibold text-on-surface tabular-nums">
                      {formatINR(bill.total)}
                    </p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm font-semibold text-muted">
                      {bill.payments.length > 0 ? 'Paid' : 'Advance'}
                    </p>
                    <p className="font-title text-title-md font-semibold text-success tabular-nums">
                      {formatINR(paid)}
                    </p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm font-semibold text-muted">Balance</p>
                    <p className="font-title text-title-md font-semibold text-primary tabular-nums">
                      {formatINR(balance)}
                    </p>
                  </div>
                </div>

                {bill.payments.length > 0 && (
                  <p className="text-label-sm text-muted tabular-nums">
                    Latest payment: {formatINR(bill.payments[bill.payments.length - 1].amount)} via{' '}
                    {bill.payments[bill.payments.length - 1].method} (
                    {bill.payments[bill.payments.length - 1].date})
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('documents', { billId: bill.id })}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[48px] px-4 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-95 whitespace-nowrap cursor-pointer"
                  >
                    <FileText className="w-5 h-5" aria-hidden="true" />
                    <span>View / share PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openPayModal(bill)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-lg font-semibold hover:bg-surface-container-low whitespace-nowrap cursor-pointer"
                  >
                    <IndianRupee className="w-5 h-5" aria-hidden="true" />
                    <span>Add payment</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('documents', { billId: bill.id, focusProof: true })}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-3.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-md font-semibold hover:bg-surface-container-low whitespace-nowrap cursor-pointer"
                  >
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {bill.siteProofs && bill.siteProofs.length > 0
                        ? `Photo (${bill.siteProofs.length})`
                        : 'Photo & GPS'}
                    </span>
                  </button>
                </div>
              </article>
            );
          }

          if (bill.status === 'Draft') {
            return (
              <article
                key={bill.id}
                className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-label text-label-md font-semibold text-muted tabular-nums">
                      Draft • {bill.date}
                    </p>
                    <h2 className="font-title text-title-lg font-semibold text-on-surface">
                      {bill.customer}
                    </h2>
                    <p className="text-body-md text-muted">
                      {bill.project || bill.vehicle
                        ? [bill.project, bill.vehicle].filter(Boolean).join(' • ')
                        : `${BILL_PRESETS[bill.category ?? 'work'].shortLabel} • ${bill.items.length} ${bill.items.length === 1 ? 'item' : 'items'}`}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container text-on-surface font-label text-label-sm font-semibold shrink-0 whitespace-nowrap">
                    <FileEdit className="w-4 h-4" aria-hidden="true" />
                    <span>Draft</span>
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-outline pt-2.5">
                  <span className="text-body-md text-muted">
                    {bill.summaryNote || `${bill.items.length} work ${bill.items.length === 1 ? 'row' : 'rows'}`}
                  </span>
                  <span className="font-title text-title-md font-semibold text-on-surface tabular-nums">
                    {formatINR(bill.total)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openEditBill(bill)}
                    className="flex-1 inline-flex items-center justify-center min-h-[48px] px-4 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg font-semibold hover:bg-surface-container-low cursor-pointer"
                  >
                    Edit &amp; issue
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('documents', { billId: bill.id, focusProof: true })}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-3.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-md font-semibold hover:bg-surface-container-low whitespace-nowrap cursor-pointer"
                  >
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {bill.siteProofs && bill.siteProofs.length > 0
                        ? `Photo (${bill.siteProofs.length})`
                        : 'Photo & GPS'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancellingBill(bill)}
                    className="inline-flex items-center justify-center min-h-[48px] px-4 rounded border border-error bg-error-container text-on-error-container font-label text-label-lg font-semibold hover:opacity-95 cursor-pointer"
                  >
                    Cancel bill
                  </button>
                </div>
              </article>
            );
          }

          if (bill.status === 'Paid') {
            return (
              <article
                key={bill.id}
                className="bg-surface border border-outline rounded-md p-4 flex items-center justify-between gap-2"
              >
                <div>
                  <h2 className="font-title text-title-md font-semibold text-on-surface">
                    Bill #{bill.number} • {bill.customer}
                  </h2>
                  <p className="text-body-md text-muted tabular-nums">
                    {bill.date} • {formatINR(bill.total)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate('documents', { billId: bill.id, focusProof: true })}
                    className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-sm font-semibold hover:bg-surface-container-low whitespace-nowrap cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {bill.siteProofs && bill.siteProofs.length > 0
                        ? `Photo (${bill.siteProofs.length})`
                        : 'Photo & GPS'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('documents', { billId: bill.id })}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm font-semibold shrink-0 whitespace-nowrap cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Paid</span>
                  </button>
                </div>
              </article>
            );
          }

          return (
            <article
              key={bill.id}
              className="bg-surface-container-low border border-outline rounded-md p-4 flex items-center justify-between gap-2"
            >
              <div>
                <h2 className="font-title text-title-md font-semibold text-on-surface">
                  Bill #{bill.number} • {bill.customer}
                </h2>
                <p className="text-body-md text-muted tabular-nums">
                  {bill.date} • {formatINR(bill.total)}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-error-container text-on-error-container font-label text-label-sm font-semibold shrink-0 whitespace-nowrap">
                <Ban className="w-4 h-4" aria-hidden="true" />
                <span>Cancelled</span>
              </span>
            </article>
          );
        })
        )}
      </main>

      {/* Record Payment Modal */}
      {payingBill && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-surface border border-outline rounded-md p-6 w-full max-w-md flex flex-col gap-4">
            <div>
              <h3 className="font-title text-title-lg font-semibold text-on-surface">
                Add payment
              </h3>
              <p className="text-body-md text-muted">
                Bill #{payingBill.number} • Balance {formatINR(calcBillBalance(payingBill))}
              </p>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                Amount received (₹)
              </span>
              <input
                type="number"
                min="1"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">Method</span>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              >
                <option value="UPI / GPay">UPI / GPay</option>
                <option value="Cash">Cash</option>
                <option value="Bank transfer">Bank transfer</option>
                <option value="Cheque">Cheque</option>
              </select>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayingBill(null)}
                className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmPayment}
                className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md font-semibold cursor-pointer"
              >
                Save payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Bill Modal */}
      {cancellingBill && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-surface border border-outline rounded-md p-6 w-full max-w-md flex flex-col gap-4">
            <h3 className="font-title text-title-lg font-semibold text-on-surface">
              Cancel this bill?
            </h3>
            <p className="text-body-md text-muted">
              {cancellingBill.customer} • {formatINR(cancellingBill.total)} will be marked as
              cancelled.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancellingBill(null)}
                className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold cursor-pointer"
              >
                Keep bill
              </button>
              <button
                type="button"
                onClick={confirmCancel}
                className="min-h-[44px] px-4 rounded bg-error text-on-error font-label text-label-md font-semibold cursor-pointer"
              >
                Cancel bill
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
