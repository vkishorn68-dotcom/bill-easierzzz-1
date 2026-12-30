import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Download, LogOut, SlidersHorizontal, Trash2 } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { useApp } from '../store';
import type { BillLangPref, HourRounding } from '../types';
import { exportDataAsJson } from '../utils';

export function SettingsScreen() {
  const {
    state,
    authenticatedEmail,
    authProvider,
    signOutUser,
    saveBusinessProfileToCloud,
    navigate,
    updateBusiness,
    showToast,
    resetAllData,
  } = useApp();
  const [phoneInput, setPhoneInput] = useState(state.business.whatsappNumber || state.business.phone);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleLinkToggle = () => {
    if (state.business.whatsappLinked) {
      updateBusiness({ whatsappLinked: false });
      void saveBusinessProfileToCloud({ whatsappLinked: false });
      showToast('WhatsApp number unlinked');
    } else {
      const nextNumber = phoneInput.trim() || state.business.phone;
      updateBusiness({ whatsappLinked: true, whatsappNumber: nextNumber });
      void saveBusinessProfileToCloud({ whatsappLinked: true, whatsappNumber: nextNumber });
      showToast('WhatsApp number linked');
    }
  };

  const bizLabel = state.business.name || 'your business';

  const handleExport = () => {
    const slug = (state.business.name || 'workspace').toLowerCase().replace(/\s+/g, '-');
    exportDataAsJson(state, `bill-easierzz-${slug}.json`);
    showToast('Data backup downloaded');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="bg-surface border-b border-outline sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 min-h-[64px] flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('directory')}
            aria-label="Back to More"
            className="inline-flex items-center justify-center w-12 h-12 rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <h1 className="font-headline text-title-lg font-bold text-on-surface">
            Settings &amp; WhatsApp Bot
          </h1>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pb-10">
        {/* Left: Business Settings */}
        <section className="lg:col-span-6 flex flex-col gap-4">
          <div className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              Business profile &amp; logo
            </h2>
            <div className="flex items-center gap-3">
              <BrandMark size="lg" />
              <div className="min-w-0">
                <p className="font-title text-title-md font-semibold text-on-surface truncate">
                  {state.business.name || 'Your business name'}
                </p>
                <p className="text-body-md text-muted tabular-nums">
                  {state.business.phone || 'No phone number added'}
                </p>
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                Business name
              </span>
              <input
                type="text"
                value={state.business.name}
                placeholder="Enter business name"
                onChange={(e) => updateBusiness({ name: e.target.value })}
                onBlur={(e) => void saveBusinessProfileToCloud({ name: e.target.value })}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                App &amp; bill language
              </span>
              <select
                value={state.business.languagePref}
                onChange={(e) => {
                  const val = e.target.value as BillLangPref;
                  updateBusiness({ languagePref: val });
                  void saveBusinessProfileToCloud({ languagePref: val });
                }}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="both">English + தமிழ்</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                Hour rounding
              </span>
              <select
                value={state.business.hourRounding}
                onChange={(e) => {
                  const val = e.target.value as HourRounding;
                  updateBusiness({ hourRounding: val });
                  void saveBusinessProfileToCloud({ hourRounding: val });
                }}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
              >
                <option value="exact">Exact minutes (e.g. 8 h 30 m)</option>
                <option value="15m">Nearest 15 minutes</option>
                <option value="30m">Nearest 30 minutes</option>
              </select>
            </label>
          </div>

          <div className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
            <h2 className="font-title text-title-lg font-semibold text-on-surface">Account</h2>
            {authenticatedEmail ? (
              <div className="flex items-center justify-between gap-2 bg-surface-container-low border border-outline p-3 rounded">
                <div className="min-w-0">
                  <p className="font-label text-label-md font-semibold text-on-surface truncate">
                    {authenticatedEmail}
                  </p>
                  <p className="text-label-sm text-muted">
                    {authProvider === 'google' ? 'Signed in with Google' : 'Verified via email code'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold shrink-0 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <p className="text-body-md text-muted">Not signed in yet.</p>
                <button
                  type="button"
                  onClick={() => navigate('auth')}
                  className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md font-semibold cursor-pointer whitespace-nowrap"
                >
                  Sign in
                </button>
              </div>
            )}
          </div>

          <div className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              Custom bill setup
            </h2>
            <p className="text-body-md text-muted">
              Customize your bill title, logo, header color, GSTIN, address, columns, extra
              charges, tax, discount, custom fields, payment details, and signature.
            </p>
            <div>
              <button
                type="button"
                onClick={() => navigate('bill-format')}
                className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded bg-primary text-on-primary font-label text-label-md font-semibold hover:opacity-95 cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>Edit bill format</span>
              </button>
            </div>
          </div>

          <div className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              WhatsApp linking
            </h2>
            {state.business.whatsappLinked ? (
              <div className="flex items-center justify-between gap-2 bg-success-container text-on-success-container p-3 rounded">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-md font-semibold tabular-nums truncate">
                    Linked: {state.business.whatsappNumber}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLinkToggle}
                  className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold shrink-0 cursor-pointer"
                >
                  Unlink
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="tel"
                  value={phoneInput}
                  placeholder="Enter WhatsApp number"
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="flex-1 min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                />
                <button
                  type="button"
                  onClick={handleLinkToggle}
                  className="min-h-[48px] px-4 rounded bg-primary text-on-primary font-label text-label-md font-semibold cursor-pointer whitespace-nowrap"
                >
                  Link number
                </button>
              </div>
            )}
          </div>

          <div className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
            <h2 className="font-title text-title-lg font-semibold text-on-surface">Your data</h2>
            <p className="text-body-md text-muted">
              Your records stay private to your business account. Download a full copy anytime or
              reset this device.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg font-semibold hover:bg-surface-container-low cursor-pointer"
              >
                <Download className="w-5 h-5" aria-hidden="true" />
                <span>Download all data (JSON)</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded border border-error bg-error-container text-on-error-container font-label text-label-lg font-semibold hover:opacity-95 cursor-pointer"
              >
                <Trash2 className="w-5 h-5" aria-hidden="true" />
                <span>Delete account</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right: All 6 WhatsApp Message Templates */}
        <section className="lg:col-span-6 bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
          <h2 className="font-title text-title-lg font-semibold text-on-surface">
            WhatsApp Bot Messages (6 states)
          </h2>
          <p className="text-body-md text-muted">
            One reply per photo batch with a direct review link.
          </p>

          <div className="flex flex-col gap-2.5">
            <div className="bg-surface-container-low border border-outline rounded p-3">
              <p className="font-label text-label-sm font-semibold text-success mb-1">1. Linked</p>
              <p className="text-body-md text-on-surface">
                Linked to {bizLabel}. Send notebook photos here anytime to read work records.
              </p>
            </div>
            <div className="bg-surface-container-low border border-outline rounded p-3">
              <p className="font-label text-label-sm font-semibold text-warning mb-1">
                2. Unknown number
              </p>
              <p className="text-body-md text-on-surface">
                This number is not linked to a Bill Easierzz account. Open Settings → WhatsApp
                linking in the app.
              </p>
            </div>
            <div className="bg-primary-container border border-primary rounded p-3">
              <p className="font-label text-label-sm font-semibold text-primary mb-1">
                3. Photos read (1 reply per batch)
              </p>
              <p className="text-body-md text-on-primary-container">
                Read [count] notebook photos for {bizLabel}. [count] fields need your check. Review
                link: [your app link]
              </p>
            </div>
            <div className="bg-error-container border border-error rounded p-3">
              <p className="font-label text-label-sm font-semibold text-on-error-container mb-1">
                4. Unreadable
              </p>
              <p className="text-body-md text-on-error-container">
                Could not read that photo (too dark or blurry). Please take a clearer photo in
                daylight and send again.
              </p>
            </div>
            <div className="bg-warning-container border border-warning rounded p-3">
              <p className="font-label text-label-sm font-semibold text-on-warning-container mb-1">
                5. Limit reached
              </p>
              <p className="text-body-md text-on-warning-container">
                Monthly photo limit reached. You can still enter work rows manually in the app.
              </p>
            </div>
            <div className="bg-surface-container-low border border-outline rounded p-3">
              <p className="font-label text-label-sm font-semibold text-muted mb-1">6. Unlinked</p>
              <p className="text-body-md text-on-surface">
                This WhatsApp number was unlinked from {bizLabel}. Photos sent here will not be
                read.
              </p>
            </div>
          </div>
        </section>
      </main>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-surface border border-outline rounded-md p-6 w-full max-w-md flex flex-col gap-4">
            <h3 className="font-title text-title-lg font-semibold text-on-surface">
              Reset &amp; delete local account data?
            </h3>
            <p className="text-body-md text-muted">
              This clears all saved data on this browser and returns to a blank workspace.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  resetAllData();
                }}
                className="min-h-[44px] px-4 rounded bg-error text-on-error font-label text-label-md font-semibold cursor-pointer"
              >
                Delete &amp; reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
