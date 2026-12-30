import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { useApp } from '../store';
import type { AdminBusinessRow } from '../types';
import { formatINR } from '../utils';

export function AdminScreen() {
  const { state, navigate, updateAdminLimit, retryFailedJob } = useApp();
  const [editing, setEditing] = useState<AdminBusinessRow | null>(null);
  const [limitVal, setLimitVal] = useState('100');

  const openEdit = (biz: AdminBusinessRow) => {
    setEditing(biz);
    setLimitVal(String(biz.photoLimit));
  };

  const saveLimit = () => {
    if (!editing) return;
    const n = parseInt(limitVal, 10);
    if (!Number.isFinite(n) || n < 10) return;
    updateAdminLimit(editing.id, n);
    setEditing(null);
  };

  const activeBusinesses = state.adminBusinesses.length;
  const totalPhotosRead = state.adminBusinesses.reduce((s, b) => s + b.photosUsed, 0);
  const totalCost = state.adminBusinesses.reduce((s, b) => s + b.estimatedCost, 0);
  const totalFailed = state.failedJobs.filter((j) => j.status === 'failed').length;

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <header className="bg-surface border-b border-outline sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 min-h-[64px] flex flex-wrap items-center justify-between gap-2 py-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('directory')}
              aria-label="Back to More"
              className="inline-flex items-center justify-center w-12 h-12 rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-container-low cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <h1 className="font-headline text-title-lg font-bold text-on-surface">
              Admin Console
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Privacy lock: No access to user records or photos</span>
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-4 flex flex-col gap-6 pb-10">
        {/* KPIs */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <article className="bg-surface border border-outline rounded-md p-4">
            <p className="font-label text-label-md font-semibold text-muted">Active businesses</p>
            <p className="font-headline text-headline-lg font-bold text-on-surface tabular-nums">
              {activeBusinesses}
            </p>
          </article>
          <article className="bg-surface border border-outline rounded-md p-4">
            <p className="font-label text-label-md font-semibold text-muted">Photos read</p>
            <p className="font-headline text-headline-lg font-bold text-on-surface tabular-nums">
              {totalPhotosRead}
            </p>
          </article>
          <article className="bg-surface border border-outline rounded-md p-4">
            <p className="font-label text-label-md font-semibold text-muted">AI cost</p>
            <p className="font-headline text-headline-lg font-bold text-primary tabular-nums">
              {formatINR(totalCost)}
            </p>
          </article>
          <article className="bg-surface border border-outline rounded-md p-4">
            <p className="font-label text-label-md font-semibold text-muted">Failed jobs</p>
            <p className="font-headline text-headline-lg font-bold text-error tabular-nums">
              {totalFailed}
            </p>
          </article>
        </section>

        {/* Businesses & Photo Limits Table */}
        <section className="bg-surface border border-outline rounded-md overflow-hidden">
          <div className="p-4 border-b border-outline flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-title text-title-lg font-semibold text-on-surface">
              Businesses &amp; Photo Limits
            </h2>
            <span className="text-label-md text-muted">
              Metadata only • Records &amp; photos hidden
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container border-b border-outline">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md font-semibold text-muted">
                    Business
                  </th>
                  <th className="px-4 py-3 font-label text-label-md font-semibold text-muted">
                    Photos used / Limit
                  </th>
                  <th className="px-4 py-3 font-label text-label-md font-semibold text-muted">
                    Est. AI cost
                  </th>
                  <th className="px-4 py-3 font-label text-label-md font-semibold text-muted text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {state.adminBusinesses.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-body-md text-muted">
                      No businesses registered yet.
                    </td>
                  </tr>
                ) : (
                  state.adminBusinesses.map((biz) => {
                    const atLimit = biz.photosUsed >= biz.photoLimit;
                    return (
                      <tr key={biz.id}>
                        <td className="px-4 py-3 font-title text-title-md font-semibold text-on-surface">
                          {biz.name}
                        </td>
                        <td
                          className={`px-4 py-3 text-body-md tabular-nums ${
                            atLimit ? 'text-error font-semibold' : 'text-on-surface'
                          }`}
                        >
                          {biz.photosUsed} / {biz.photoLimit}
                          {atLimit ? ' (Limit reached)' : ''}
                        </td>
                        <td className="px-4 py-3 text-body-md text-on-surface tabular-nums">
                          {formatINR(biz.estimatedCost)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openEdit(biz)}
                            className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low whitespace-nowrap cursor-pointer"
                          >
                            {atLimit ? 'Raise limit' : 'Edit limit'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Failed AI Jobs */}
        <section className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
          <h2 className="font-title text-title-lg font-semibold text-on-surface">
            Failed AI Jobs (System log)
          </h2>
          {state.failedJobs.length === 0 ? (
            <p className="text-body-md text-muted py-2">No failed AI jobs.</p>
          ) : (
            state.failedJobs.map((job) => (
              <div
                key={job.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded ${
                  job.status === 'resolved'
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-error-container text-on-error-container'
                }`}
              >
                <div>
                  <p className="font-label text-label-md font-semibold">
                    {job.jobCode} • {job.status === 'resolved' ? 'Retried successfully' : job.error}
                  </p>
                  <p className="text-body-md tabular-nums">
                    {job.timestamp} • Image content not visible to admin
                  </p>
                </div>
                {job.status === 'resolved' ? (
                  <span className="inline-flex items-center gap-1.5 font-label text-label-md font-semibold shrink-0">
                    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                    <span>Resolved</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={job.status === 'retrying'}
                    onClick={() => retryFailedJob(job.id)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded bg-error text-on-error font-label text-label-md font-semibold shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {job.status === 'retrying' && (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>{job.status === 'retrying' ? 'Retrying...' : 'Retry job'}</span>
                  </button>
                )}
              </div>
            ))
          )}
        </section>
      </main>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-surface border border-outline rounded-md p-6 w-full max-w-md flex flex-col gap-4">
            <h3 className="font-title text-title-lg font-semibold text-on-surface">
              Edit monthly photo limit
            </h3>
            <p className="text-body-md text-muted">{editing.name}</p>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-on-surface">
                Photos per month
              </span>
              <input
                type="number"
                min="10"
                step="10"
                value={limitVal}
                onChange={(e) => setLimitVal(e.target.value)}
                className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="min-h-[44px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveLimit}
                className="min-h-[44px] px-4 rounded bg-primary text-on-primary font-label text-label-md font-semibold cursor-pointer"
              >
                Save limit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
