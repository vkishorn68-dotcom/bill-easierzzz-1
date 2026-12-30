import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  RotateCw,
  Scale,
  ShoppingBasket,
  Trash2,
  Truck,
  X,
  XCircle,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { LanguageToggle } from '../components/LanguageToggle';
import { BILL_PRESETS } from '../data/seed';
import { useApp } from '../store';
import type { BillCategory, BillLineItem, FieldStatus, ScannedFieldRow } from '../types';
import { formatHoursShort, formatINR, todayDDMMYYYY } from '../utils';

type ScanMode = 'work' | 'market';
type ScanQuality = 'turbo' | 'accurate';

interface ScanMeta {
  customer: string;
  project: string;
  vehicle: string;
  operator: string;
  imageUrl: string;
}

interface MarketScanMeta {
  storeName: string;
  customer: string;
  date: string;
  category: BillCategory;
  discount: number;
  taxPercent: number;
  paidAmount: number;
}

interface MarketScanItem {
  id: string;
  name: string;
  qty: number;
  unit: string;
  rate: number;
  metaCode: string;
  needsCheck: boolean;
  note: string;
}

interface ScanPhotoItem {
  id: string;
  name: string;
  imageUrl: string;
  mimeType: string;
  mode: ScanMode;
  status: 'reading' | 'ready' | 'failed';
  error: string | null;
  elapsedMs: number | null;
  engineLabel?: string;
  meta: ScanMeta;
  rows: ScannedFieldRow[];
  marketMeta: MarketScanMeta;
  marketItems: MarketScanItem[];
}

const EMPTY_META: ScanMeta = {
  customer: '',
  project: '',
  vehicle: '',
  operator: '',
  imageUrl: '',
};

const EMPTY_MARKET_META: MarketScanMeta = {
  storeName: '',
  customer: '',
  date: todayDDMMYYYY(),
  category: 'supermarket',
  discount: 0,
  taxPercent: 0,
  paidAmount: 0,
};

const COPY = {
  en: {
    pageTitle: 'Quick scan to bill',
    pageSub: 'Fast AI reading for handwritten logs & shop bills',
    choosePhotos: 'Add photo(s)',
    takePhoto: 'Take photo',
    replacePhoto: 'Replace photo',
    removePhoto: 'Remove',
    newScan: 'Clear all',
    rescan: 'Re-scan',
    finishLater: 'Finish later',
    photoHint: 'Upload multiple pages at once — they scan in parallel for faster billing.',
    addMissed: 'Add missed row',
    confirmDisabled: 'Check flagged fields to confirm',
    confirmReady: 'Create bill now',
    readingAi: 'Fast-reading photo...',
    noPhotoTitle: 'No photo selected yet',
    noPhotoSub: 'Choose one or more handwritten pages or shop receipts to scan fast.',
  },
  ta: {
    pageTitle: 'வேக ஸ்கேன் → பில்',
    pageSub: 'கையெழுத்து நோட்டு & கடை பில்களை உடனே படிக்கும்',
    choosePhotos: 'படம் சேர்',
    takePhoto: 'கேமரா படம்',
    replacePhoto: 'படத்தை மாற்று',
    removePhoto: 'நீக்கு',
    newScan: 'அனைத்தையும் அழி',
    rescan: 'மீண்டும் படி',
    finishLater: 'பின்னர் முடிக்கவும்',
    photoHint: 'பல பக்கங்களை ஒரே நேரத்தில் பதிவேற்றலாம்; அனைத்தும் வேகமாக ஸ்கேன் ஆகும்.',
    addMissed: 'விடுபட்ட வரி சேர்',
    confirmDisabled: 'குறித்த புலங்களைச் சரிபார்க்கவும்',
    confirmReady: 'உடனே பில் உருவாக்கு',
    readingAi: 'வேகமாக படிக்கிறது...',
    noPhotoTitle: 'படம் இன்னும் தேர்ந்தெடுக்கப்படவில்லை',
    noPhotoSub: 'கையெழுத்து நோட்டு அல்லது கடை பில் படத்தைத் தேர்ந்தெடுக்கவும்.',
  },
};

function FieldBadge({ status }: { status: FieldStatus }) {
  if (status === 'Clear') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-container text-on-success-container text-label-sm font-semibold">
        Clear
      </span>
    );
  }
  if (status === 'Please check') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container text-label-sm font-semibold">
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Please check</span>
      </span>
    );
  }
  if (status === 'Not readable') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-error-container text-on-error-container text-label-sm font-semibold">
        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Not readable</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container text-muted text-label-sm font-semibold">
      Not written
    </span>
  );
}

/** Fast client-side resize + mild ink-contrast boost for crisp, rapid Gemini OCR. */
function compressImageFile(
  file: File,
  quality: ScanQuality = 'turbo'
): Promise<{ dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (!rawUrl) {
        reject(new Error('Selected image appears to be empty.'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve({ dataUrl: rawUrl, mimeType: file.type || 'image/jpeg' });
      img.onload = () => {
        const maxSide = quality === 'turbo' ? 896 : 1536;
        const jpegQ = quality === 'turbo' ? 0.68 : 0.85;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: rawUrl, mimeType: file.type || 'image/jpeg' });
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        if ('filter' in ctx) {
          ctx.filter =
            quality === 'turbo'
              ? 'contrast(1.18) brightness(1.04)'
              : 'contrast(1.08) brightness(1.03)';
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', jpegQ);
        resolve({ dataUrl: compressed, mimeType: 'image/jpeg' });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function mapApiRows(
  apiRows: Record<string, unknown>[],
  fallbackLocation: string,
  fallbackRate: number
): ScannedFieldRow[] {
  return apiRows.map((r, idx) => {
    const endStatusRaw = String(r.endStatus || 'Please check');
    const endStatus: FieldStatus =
      endStatusRaw === 'Clear' || endStatusRaw === 'Not written' || endStatusRaw === 'Not readable'
        ? endStatusRaw
        : 'Please check';
    const startStatusRaw = String(r.startStatus || 'Clear');
    const startStatus: FieldStatus =
      startStatusRaw === 'Please check' || startStatusRaw === 'Not written' || startStatusRaw === 'Not readable'
        ? startStatusRaw
        : 'Clear';
    const breakStatusRaw = String(r.breakStatus || 'Clear');
    const breakStatus: FieldStatus =
      breakStatusRaw === 'Please check' || breakStatusRaw === 'Not written' || breakStatusRaw === 'Not readable'
        ? breakStatusRaw
        : 'Clear';
    const locStatusRaw = String(r.locationStatus || 'Not written');
    const locationStatus: FieldStatus =
      locStatusRaw === 'Clear' || locStatusRaw === 'Please check' || locStatusRaw === 'Not readable'
        ? locStatusRaw
        : 'Not written';

    return {
      id: `ai_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      date: String(r.date || todayDDMMYYYY()),
      startTime: String(r.startTime || ''),
      startStatus,
      endTime: String(r.endTime || ''),
      endStatus,
      endWrittenNote: String(r.endWrittenNote || ''),
      endChecked: endStatus !== 'Please check',
      breakHours: Number(r.breakHours) || 0,
      breakStatus,
      location: String(r.location || fallbackLocation),
      locationStatus,
      netHours: Number(r.netHours) || 0,
      ratePerHour: Number(r.ratePerHour) || fallbackRate,
      notebookTotal: Number(r.notebookTotal) || 0,
      amountChoice: 'app',
      rawText: String(r.rawText || ''),
    };
  });
}

function mapMarketCategory(raw: unknown): BillCategory {
  const s = String(raw || 'supermarket');
  if (s === 'grocery' || s === 'vegetables' || s === 'medical' || s === 'custom' || s === 'supermarket') {
    return s;
  }
  return 'supermarket';
}

export function PhotoScanScreen() {
  const {
    state,
    navigate,
    confirmScannedRows,
    confirmScannedMarketBill,
    clearPendingScan,
    showToast,
  } = useApp();
  const t = COPY[state.lang];

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const [scanMode, setScanMode] = useState<ScanMode>(
    state.billTemplate.category && state.billTemplate.category !== 'work' ? 'market' : 'work'
  );
  const [scanQuality, setScanQuality] = useState<ScanQuality>('turbo');
  const [photos, setPhotos] = useState<ScanPhotoItem[]>([]);
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const [liveSeconds, setLiveSeconds] = useState(0);

  // Always start clean when opening Photo Scan so old images never reappear
  useEffect(() => {
    clearPendingScan();
    setPhotos([]);
    setActivePhotoId(null);
    setZoom(1);
    setRot(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const anyReading = photos.some((p) => p.status === 'reading');

  useEffect(() => {
    if (!anyReading) {
      setLiveSeconds(0);
      return;
    }
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setLiveSeconds((Date.now() - startedAt) / 1000);
    }, 100);
    return () => window.clearInterval(timer);
  }, [anyReading]);

  const activeIndex = photos.findIndex((p) => p.id === activePhotoId);
  const activePhoto = activeIndex >= 0 ? photos[activeIndex] : photos[0] ?? null;

  const totalWorkRows = photos.reduce((sum, p) => sum + p.rows.length, 0);
  const totalMarketItems = photos.reduce((sum, p) => sum + p.marketItems.length, 0);
  const totalCount = scanMode === 'market' ? totalMarketItems : totalWorkRows;

  const allFlaggedChecked =
    scanMode === 'market'
      ? totalMarketItems > 0 && !anyReading
      : totalWorkRows > 0 &&
        !anyReading &&
        photos.every((p) => p.rows.every((r) => r.endStatus !== 'Please check' || r.endChecked));

  const scanPhotoById = async (
    photoId: string,
    dataUrl: string,
    mimeType: string,
    mode: ScanMode,
    quality: ScanQuality = scanQuality
  ) => {
    const startMs = Date.now();
    const fallbackLocation = state.projects[0]?.name || '';
    const fallbackRate = state.vehicles[0]?.rate ?? 0;

    setPhotos((prev) =>
      prev.map((p) =>
        p.id === photoId
          ? {
              ...p,
              mode,
              status: 'reading',
              error: null,
              elapsedMs: null,
              engineLabel: undefined,
              rows: [],
              marketItems: [],
              meta: { ...EMPTY_META, imageUrl: dataUrl },
              marketMeta: { ...EMPTY_MARKET_META },
            }
          : p
      )
    );

    const resolveEngineLabel = (engine?: unknown, model?: unknown, usedFallback?: unknown) =>
      typeof engine === 'string' && engine
        ? engine
        : model === 'gemini-3.5-flash-lite'
          ? 'Turbo'
          : usedFallback
            ? 'Deep (auto)'
            : 'Deep';

    const makeMarketItem = (item: Record<string, unknown>, idx: number, category: BillCategory): MarketScanItem => ({
      id: `mk_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      name: String(item.name || ''),
      qty: Number(item.qty) || 1,
      unit: String(item.unit || BILL_PRESETS[category].sampleUnit),
      rate:
        Number(item.rate) ||
        (Number(item.lineTotal) && Number(item.qty)
          ? Number(item.lineTotal) / Number(item.qty)
          : Number(item.lineTotal) || 0),
      metaCode: String(item.metaCode || ''),
      needsCheck: Boolean(item.needsCheck),
      note: String(item.note || ''),
    });

    const bodyJson = JSON.stringify({
      imageBase64: dataUrl,
      mimeType,
      scanMode: mode,
      scanQuality: quality,
      defaultLocation: fallbackLocation,
      defaultRate: fallbackRate,
    });

    try {
      const response = await fetch('/api/scan-notebook-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyJson,
      });

      const contentType = response.headers.get('content-type') || '';
      if (response.ok && contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let streamedCount = 0;
        let lastCategory: BillCategory = 'supermarket';
        let lastProject = fallbackLocation;
        let doneDurationMs = 0;
        let doneEngine: unknown = undefined;
        let doneModel: unknown = undefined;
        let doneUsedFallback: unknown = false;
        let streamError: string | null = null;

        const handleEvent = (evt: Record<string, unknown>) => {
          const type = String(evt.type || '');
          if (type === 'meta' && evt.data && typeof evt.data === 'object') {
            const d = evt.data as Record<string, unknown>;
            if (mode === 'market') {
              const cat = mapMarketCategory(d.category);
              lastCategory = cat;
              const marketMeta: MarketScanMeta = {
                storeName: String(d.storeName || ''),
                customer: String(d.customer || ''),
                date: String(d.date || todayDDMMYYYY()),
                category: cat,
                discount: Number(d.discount) || 0,
                taxPercent: Number(d.taxPercent) || 0,
                paidAmount: Number(d.paidAmount) || 0,
              };
              setPhotos((prev) =>
                prev.map((p) => (p.id === photoId ? { ...p, marketMeta } : p))
              );
            } else {
              const project = String(d.project || '');
              if (project) lastProject = project;
              const meta: ScanMeta = {
                customer: String(d.customer || ''),
                project,
                vehicle: String(d.vehicle || ''),
                operator: String(d.operator || ''),
                imageUrl: dataUrl,
              };
              setPhotos((prev) =>
                prev.map((p) => (p.id === photoId ? { ...p, meta } : p))
              );
            }
            return;
          }

          if (type === 'row' && evt.data && typeof evt.data === 'object') {
            const [mappedRow] = mapApiRows(
              [evt.data as Record<string, unknown>],
              lastProject,
              fallbackRate
            );
            if (!mappedRow) return;
            streamedCount += 1;
            setPhotos((prev) =>
              prev.map((p) =>
                p.id === photoId ? { ...p, rows: [...p.rows, mappedRow] } : p
              )
            );
            return;
          }

          if (type === 'item' && evt.data && typeof evt.data === 'object') {
            const mappedItem = makeMarketItem(
              evt.data as Record<string, unknown>,
              streamedCount,
              lastCategory
            );
            streamedCount += 1;
            setPhotos((prev) =>
              prev.map((p) =>
                p.id === photoId ? { ...p, marketItems: [...p.marketItems, mappedItem] } : p
              )
            );
            return;
          }

          if (type === 'done' && evt.scanMeta && typeof evt.scanMeta === 'object') {
            const meta = evt.scanMeta as Record<string, unknown>;
            doneDurationMs = Number(meta.durationMs) || 0;
            doneEngine = meta.engine;
            doneModel = meta.model;
            doneUsedFallback = meta.usedFallback;
            return;
          }

          if (type === 'error') {
            streamError = String(evt.error || 'Could not read photo.');
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let boundary = buffer.indexOf('\n\n');
          while (boundary !== -1) {
            const block = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            for (const rawLine of block.split('\n')) {
              const line = rawLine.trim();
              if (!line.startsWith('data:')) continue;
              const jsonText = line.slice(5).trim();
              if (!jsonText) continue;
              try {
                const parsed = JSON.parse(jsonText) as Record<string, unknown>;
                handleEvent(parsed);
              } catch {
                // ignore malformed SSE chunk
              }
            }
            boundary = buffer.indexOf('\n\n');
          }
        }

        if (buffer.trim()) {
          for (const rawLine of buffer.split('\n')) {
            const line = rawLine.trim();
            if (!line.startsWith('data:')) continue;
            try {
              const parsed = JSON.parse(line.slice(5).trim()) as Record<string, unknown>;
              handleEvent(parsed);
            } catch {
              // ignore trailing partial chunk
            }
          }
        }

        if (streamError && streamedCount === 0) {
          throw new Error(streamError);
        }
        if (streamedCount === 0) {
          throw new Error(
            mode === 'market'
              ? 'No bill items were detected. Try a clearer straight-on photo.'
              : 'No work rows were detected in this photo. Try a clearer daylight shot.'
          );
        }

        const elapsedMs = doneDurationMs || Date.now() - startMs;
        const engineLabel = resolveEngineLabel(doneEngine, doneModel, doneUsedFallback);
        setPhotos((prev) =>
          prev.map((p) =>
            p.id === photoId ? { ...p, status: 'ready', error: null, elapsedMs, engineLabel } : p
          )
        );
        const unitLabel = mode === 'market' ? 'items' : streamedCount === 1 ? 'row' : 'rows';
        showToast(`Read ${streamedCount} ${unitLabel} in ${(elapsedMs / 1000).toFixed(1)}s (${engineLabel})`);
        return;
      }

      // Fallback to standard JSON endpoint if SSE streaming is unavailable
      const fallbackRes = await fetch('/api/scan-notebook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyJson,
      });

      const rawText = await fallbackRes.text();
      let payload: Record<string, unknown> = {};
      try {
        payload = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
      } catch {
        throw new Error(
          fallbackRes.status === 404
            ? 'Scanner API route (/api/scan-notebook) is missing on this deployment. Redeploy after pushing the latest code.'
            : rawText.trim().slice(0, 140) || `Scanner returned HTTP ${fallbackRes.status}.`
        );
      }
      if (!fallbackRes.ok) {
        throw new Error(
          typeof payload.error === 'string' && payload.error
            ? payload.error
            : `Could not read photo (HTTP ${fallbackRes.status}).`
        );
      }

      const scanMetaObj =
        payload.scanMeta && typeof payload.scanMeta === 'object'
          ? (payload.scanMeta as Record<string, unknown>)
          : {};
      const elapsedMs = Number(scanMetaObj.durationMs) || Date.now() - startMs;
      const engineLabel = resolveEngineLabel(
        scanMetaObj.engine,
        scanMetaObj.model,
        scanMetaObj.usedFallback
      );

      if (mode === 'market') {
        const apiItems = Array.isArray(payload.items) ? payload.items : [];
        if (apiItems.length === 0) {
          throw new Error('No bill items were detected. Try a clearer straight-on photo.');
        }
        const marketMeta: MarketScanMeta = {
          storeName: String(payload.storeName || ''),
          customer: String(payload.customer || ''),
          date: String(payload.date || todayDDMMYYYY()),
          category: mapMarketCategory(payload.category),
          discount: Number(payload.discount) || 0,
          taxPercent: Number(payload.taxPercent) || 0,
          paidAmount: Number(payload.paidAmount) || 0,
        };
        const marketItems: MarketScanItem[] = apiItems.map(
          (item: Record<string, unknown>, idx: number) =>
            makeMarketItem(item, idx, marketMeta.category)
        );

        setPhotos((prev) =>
          prev.map((p) =>
            p.id === photoId
              ? { ...p, status: 'ready', error: null, elapsedMs, engineLabel, marketMeta, marketItems }
              : p
          )
        );
        showToast(`Read ${marketItems.length} items in ${(elapsedMs / 1000).toFixed(1)}s (${engineLabel})`);
        return;
      }

      const apiRows = Array.isArray(payload.rows) ? payload.rows : [];
      if (apiRows.length === 0) {
        throw new Error('No work rows were detected in this photo. Try a clearer daylight shot.');
      }

      const newMeta: ScanMeta = {
        customer: String(payload.customer || ''),
        project: String(payload.project || ''),
        vehicle: String(payload.vehicle || ''),
        operator: String(payload.operator || ''),
        imageUrl: dataUrl,
      };
      const mappedRows = mapApiRows(
        apiRows,
        newMeta.project || fallbackLocation,
        fallbackRate
      );

      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photoId
            ? { ...p, status: 'ready', error: null, elapsedMs, engineLabel, meta: newMeta, rows: mappedRows }
            : p
        )
      );
      showToast(
        `Read ${mappedRows.length} ${mappedRows.length === 1 ? 'row' : 'rows'} in ${(elapsedMs / 1000).toFixed(1)}s (${engineLabel})`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to scan photo.';
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photoId
            ? { ...p, status: 'failed', error: msg, elapsedMs: Date.now() - startMs }
            : p
        )
      );
    }
  };

  const handleAddFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);

    const results = await Promise.all(
      files.map(async (file, idx): Promise<ScanPhotoItem | null> => {
        try {
          const { dataUrl, mimeType } = await compressImageFile(file, scanQuality);
          const id = `ph_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`;
          return {
            id,
            name: file.name || `Page ${photos.length + idx + 1}`,
            imageUrl: dataUrl,
            mimeType,
            mode: scanMode,
            status: 'reading',
            error: null,
            elapsedMs: null,
            meta: { ...EMPTY_META, imageUrl: dataUrl },
            rows: [],
            marketMeta: { ...EMPTY_MARKET_META },
            marketItems: [],
          };
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Could not load image');
          return null;
        }
      })
    );
    const prepared = results.filter((x): x is ScanPhotoItem => x !== null);

    if (prepared.length === 0) return;

    setPhotos((prev) => [...prev, ...prepared]);
    setActivePhotoId(prepared[prepared.length - 1].id);
    setZoom(1);
    setRot(0);

    // Scan all added photos in parallel so multiple pages finish fast
    await Promise.all(
      prepared.map((item) =>
        scanPhotoById(item.id, item.imageUrl, item.mimeType, scanMode, scanQuality)
      )
    );
  };

  const handleReplaceActiveFile = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !activePhoto) return;
    const file = fileList[0];
    try {
      const { dataUrl, mimeType } = await compressImageFile(file, scanQuality);
      const targetId = activePhoto.id;
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === targetId
            ? {
                ...p,
                name: file.name || p.name,
                imageUrl: dataUrl,
                mimeType,
                mode: scanMode,
                status: 'reading',
                error: null,
                elapsedMs: null,
                meta: { ...EMPTY_META, imageUrl: dataUrl },
                rows: [],
                marketMeta: { ...EMPTY_MARKET_META },
                marketItems: [],
              }
            : p
        )
      );
      setZoom(1);
      setRot(0);
      await scanPhotoById(targetId, dataUrl, mimeType, scanMode);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not replace image');
    }
  };

  const handleRemovePhoto = (photoId: string) => {
    setPhotos((prev) => {
      const next = prev.filter((p) => p.id !== photoId);
      if (activePhotoId === photoId) {
        setActivePhotoId(next[0]?.id ?? null);
        setZoom(1);
        setRot(0);
      }
      return next;
    });
  };

  const handleClearAll = () => {
    clearPendingScan();
    setPhotos([]);
    setActivePhotoId(null);
    setZoom(1);
    setRot(0);
    if (galleryInputRef.current) galleryInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (replaceInputRef.current) replaceInputRef.current.value = '';
    showToast('Cleared — ready for a new photo');
  };

  const updateRow = (photoId: string, rowId: string, patch: Partial<ScannedFieldRow>) => {
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === photoId
          ? { ...p, rows: p.rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)) }
          : p
      )
    );
  };

  const removeRow = (photoId: string, rowId: string) => {
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === photoId ? { ...p, rows: p.rows.filter((r) => r.id !== rowId) } : p
      )
    );
  };

  const updateMarketItem = (photoId: string, itemId: string, patch: Partial<MarketScanItem>) => {
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === photoId
          ? {
              ...p,
              marketItems: p.marketItems.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
            }
          : p
      )
    );
  };

  const removeMarketItem = (photoId: string, itemId: string) => {
    setPhotos((prev) =>
      prev.map((p) =>
        p.id === photoId
          ? { ...p, marketItems: p.marketItems.filter((it) => it.id !== itemId) }
          : p
      )
    );
  };

  const addMissedRow = () => {
    if (scanMode === 'market') {
      const newItem: MarketScanItem = {
        id: `mk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        qty: 1,
        unit: 'pcs',
        rate: 0,
        metaCode: '',
        needsCheck: false,
        note: '',
      };
      if (!activePhoto) {
        const manualId = `ph_manual_${Date.now()}`;
        setPhotos([
          {
            id: manualId,
            name: 'Manual items',
            imageUrl: '',
            mimeType: '',
            mode: 'market',
            status: 'ready',
            error: null,
            elapsedMs: null,
            meta: { ...EMPTY_META },
            rows: [],
            marketMeta: { ...EMPTY_MARKET_META },
            marketItems: [newItem],
          },
        ]);
        setActivePhotoId(manualId);
        return;
      }
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === activePhoto.id
            ? { ...p, status: 'ready', marketItems: [...p.marketItems, newItem] }
            : p
        )
      );
      return;
    }

    const newRow: ScannedFieldRow = {
      id: `sr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      date: todayDDMMYYYY(),
      startTime: '',
      startStatus: 'Clear',
      endTime: '',
      endStatus: 'Clear',
      endWrittenNote: '',
      endChecked: true,
      breakHours: 0,
      breakStatus: 'Clear',
      location: activePhoto?.meta.project || '',
      locationStatus: 'Not written',
      netHours: 0,
      ratePerHour: state.vehicles[0]?.rate ?? 0,
      notebookTotal: 0,
      amountChoice: 'app',
    };

    if (!activePhoto) {
      const manualId = `ph_manual_${Date.now()}`;
      setPhotos([
        {
          id: manualId,
          name: 'Manual entry',
          imageUrl: '',
          mimeType: '',
          mode: 'work',
          status: 'ready',
          error: null,
          elapsedMs: null,
          meta: { ...EMPTY_META },
          rows: [newRow],
          marketMeta: { ...EMPTY_MARKET_META },
          marketItems: [],
        },
      ]);
      setActivePhotoId(manualId);
      return;
    }

    setPhotos((prev) =>
      prev.map((p) =>
        p.id === activePhoto.id ? { ...p, status: 'ready', rows: [...p.rows, newRow] } : p
      )
    );
  };

  const handleConfirm = () => {
    if (!allFlaggedChecked) return;

    if (scanMode === 'market') {
      const firstMeta = photos.find((p) => p.marketItems.length > 0)?.marketMeta ?? EMPTY_MARKET_META;
      const items: BillLineItem[] = photos.flatMap((p) =>
        p.marketItems.map((it, idx) => ({
          id: `mk_item_${Date.now()}_${idx}`,
          date: p.marketMeta.date || todayDDMMYYYY(),
          timeRange: it.name,
          description: it.name,
          unitsLabel: it.unit || BILL_PRESETS[firstMeta.category].sampleUnit,
          metaCode: it.metaCode || undefined,
          breakHours: 0,
          netHours: it.qty || 1,
          rate: it.rate || 0,
          source: 'photo',
        }))
      );
      setPhotos([]);
      setActivePhotoId(null);
      confirmScannedMarketBill({
        category: firstMeta.category,
        customer: firstMeta.customer,
        storeName: firstMeta.storeName,
        date: firstMeta.date,
        items,
        discount: firstMeta.discount,
        taxPercent: firstMeta.taxPercent,
        paidAmount: firstMeta.paidAmount,
      });
      return;
    }

    const allRows = photos.flatMap((p) => p.rows);
    const firstWithMeta = photos.find(
      (p) => p.meta.customer || p.meta.project || p.meta.vehicle || p.meta.operator
    );
    const combinedMeta: ScanMeta = firstWithMeta?.meta ?? { ...EMPTY_META };
    setPhotos([]);
    setActivePhotoId(null);
    confirmScannedRows(allRows, combinedMeta);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      {/* Header */}
      <header className="bg-surface border-b border-outline sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 min-h-[64px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                handleClearAll();
                navigate('home');
              }}
              aria-label="Back to Home"
              className="inline-flex items-center justify-center w-12 h-12 rounded border border-outline-strong bg-surface text-on-surface shrink-0 hover:bg-surface-container-low cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="font-headline text-title-lg font-bold text-on-surface truncate flex items-center gap-1.5">
                <Zap className="w-5 h-5 text-amber shrink-0" aria-hidden="true" />
                <span>{t.pageTitle}</span>
              </h1>
              <p className="text-label-md text-muted truncate">{t.pageSub}</p>
            </div>
          </div>

          <LanguageToggle />
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-4 flex flex-col gap-4 pb-10">
        {/* Scan Mode Toggle: Work Log vs Marketplace Bill */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setScanMode('work')}
            className={`min-h-[48px] px-4 py-2.5 rounded-md border flex items-center gap-3 text-left cursor-pointer transition-colors ${
              scanMode === 'work'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface text-on-surface border-outline-strong hover:bg-surface-container-low'
            }`}
          >
            <Truck className="w-5 h-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-label text-label-md font-semibold">Work / Vehicle Notebook</p>
              <p className="text-label-sm opacity-85 truncate">
                JCB, Excavator, Tractor &amp; Lorry logs
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setScanMode('market')}
            className={`min-h-[48px] px-4 py-2.5 rounded-md border flex items-center gap-3 text-left cursor-pointer transition-colors ${
              scanMode === 'market'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface text-on-surface border-outline-strong hover:bg-surface-container-low'
            }`}
          >
            <ShoppingBasket className="w-5 h-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-label text-label-md font-semibold">
                Marketplace / Shop Bill
              </p>
              <p className="text-label-sm opacity-85 truncate">
                Supermarket, Groceries, Vegetables &amp; Medical
              </p>
            </div>
          </button>
        </section>

        {/* Separate Hidden File Inputs */}
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            void handleAddFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            void handleAddFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => {
            void handleReplaceActiveFile(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />

        {/* Upload & Photo Switcher Strip */}
        <section className="bg-surface border border-outline rounded-md p-3 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded bg-amber text-on-amber font-label text-label-lg font-semibold hover:opacity-95 whitespace-nowrap cursor-pointer"
              >
                <ImagePlus className="w-5 h-5" aria-hidden="true" />
                <span>{t.choosePhotos}</span>
              </button>

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low whitespace-nowrap cursor-pointer"
              >
                <Camera className="w-5 h-5" aria-hidden="true" />
                <span>{t.takePhoto}</span>
              </button>

              {photos.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex items-center gap-1.5 min-h-[48px] px-3.5 rounded border border-error bg-error-container text-on-error-container font-label text-label-md font-semibold hover:opacity-95 whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>{t.newScan}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex rounded border border-outline-strong overflow-hidden shrink-0">
                <button
                  type="button"
                  onClick={() => setScanQuality('turbo')}
                  className={`inline-flex items-center gap-1 min-h-[44px] px-3 font-label text-label-sm font-semibold cursor-pointer ${
                    scanQuality === 'turbo'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Turbo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScanQuality('accurate')}
                  className={`inline-flex items-center gap-1 min-h-[44px] px-3 font-label text-label-sm font-semibold border-l border-outline-strong cursor-pointer ${
                    scanQuality === 'accurate'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  <span>Deep</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigate('records')}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low whitespace-nowrap cursor-pointer"
              >
                {t.finishLater}
              </button>
            </div>
          </div>

          {photos.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {photos.map((photo, idx) => {
                const isSelected = activePhoto?.id === photo.id;
                const count =
                  photo.mode === 'market' ? photo.marketItems.length : photo.rows.length;
                return (
                  <div
                    key={photo.id}
                    className={`relative flex items-center gap-2 pr-8 pl-1.5 py-1.5 rounded border shrink-0 transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary-container text-on-primary-container'
                        : 'border-outline bg-surface-container-low text-on-surface'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActivePhotoId(photo.id);
                        setZoom(1);
                        setRot(0);
                      }}
                      className="flex items-center gap-2 cursor-pointer text-left"
                    >
                      {photo.imageUrl ? (
                        <img
                          src={photo.imageUrl}
                          alt={`Page ${idx + 1}`}
                          className="w-10 h-10 rounded object-cover border border-outline shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded bg-surface-container flex items-center justify-center text-muted shrink-0">
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-label text-label-sm font-semibold whitespace-nowrap">
                          Page {idx + 1}
                        </p>
                        <p className="text-label-sm whitespace-nowrap flex items-center gap-1 tabular-nums">
                          {photo.status === 'reading' && (
                            <>
                              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                              <span>{liveSeconds.toFixed(1)}s</span>
                            </>
                          )}
                          {photo.status === 'ready' && (
                            <span>
                              {count} {photo.mode === 'market' ? 'items' : count === 1 ? 'row' : 'rows'}
                              {photo.elapsedMs ? ` • ${(photo.elapsedMs / 1000).toFixed(1)}s` : ''}
                            </span>
                          )}
                          {photo.status === 'failed' && (
                            <span className="text-error font-semibold">Failed</span>
                          )}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(photo.id)}
                      aria-label={`Remove page ${idx + 1}`}
                      className="absolute right-1 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-surface border border-outline flex items-center justify-center text-muted hover:text-error hover:border-error cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Active Photo Error Banner */}
        {activePhoto?.error && (
          <div className="bg-error-container border border-error rounded-md p-3 flex items-start justify-between gap-3 text-on-error-container">
            <div className="flex items-start gap-2 text-body-md">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Could not read photo</p>
                <p>{activePhoto.error}</p>
              </div>
            </div>
            {activePhoto.imageUrl && (
              <button
                type="button"
                onClick={() =>
                  void scanPhotoById(
                    activePhoto.id,
                    activePhoto.imageUrl,
                    activePhoto.mimeType,
                    scanMode
                  )
                }
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded border border-error bg-surface text-error font-label text-label-md font-semibold shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>{t.rescan}</span>
              </button>
            )}
          </div>
        )}

        {/* Side-by-Side Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT: Photo Viewer */}
          <section className="lg:col-span-5 bg-surface border border-outline rounded-md p-3 flex flex-col gap-2.5 lg:sticky lg:top-20">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-title text-title-md font-semibold text-on-surface">
                {activePhoto
                  ? `Photo ${activeIndex >= 0 ? activeIndex + 1 : 1} of ${photos.length}`
                  : scanMode === 'market'
                    ? 'Shop bill photo'
                    : 'Notebook photo'}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={!activePhoto?.imageUrl}
                  onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(1))))}
                  aria-label="Zoom out"
                  className="inline-flex items-center justify-center w-11 h-11 rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-container-low disabled:opacity-40 cursor-pointer"
                >
                  <ZoomOut className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={!activePhoto?.imageUrl}
                  onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(1))))}
                  aria-label="Zoom in"
                  className="inline-flex items-center justify-center w-11 h-11 rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-container-low disabled:opacity-40 cursor-pointer"
                >
                  <ZoomIn className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={!activePhoto?.imageUrl}
                  onClick={() => setRot((r) => (r + 90) % 360)}
                  aria-label="Rotate photo 90 degrees"
                  className="inline-flex items-center justify-center w-11 h-11 rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-container-low disabled:opacity-40 cursor-pointer"
                >
                  <RotateCw className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded border border-outline bg-surface-container flex items-center justify-center min-h-[280px] max-h-[540px] relative">
              {activePhoto?.imageUrl ? (
                <>
                  <img
                    src={activePhoto.imageUrl}
                    alt={activePhoto.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-auto object-contain transition-transform duration-150"
                    style={{ transform: `scale(${zoom}) rotate(${rot}deg)` }}
                  />
                  {activePhoto.status === 'reading' && (
                    <div className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center gap-2 text-white p-4">
                      <Loader2 className="w-8 h-8 animate-spin" aria-hidden="true" />
                      <span className="font-label text-label-lg font-semibold">
                        {t.readingAi}
                      </span>
                      <span className="text-label-sm tabular-nums opacity-90">
                        {liveSeconds.toFixed(1)}s elapsed
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-6 flex flex-col items-center text-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-amber-container text-on-amber-container flex items-center justify-center">
                    <ImagePlus className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <p className="font-title text-title-md font-semibold text-on-surface">
                    {t.noPhotoTitle}
                  </p>
                  <p className="text-body-md text-muted max-w-xs">{t.noPhotoSub}</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded bg-amber text-on-amber font-label text-label-md font-semibold hover:opacity-95 cursor-pointer"
                    >
                      <ImagePlus className="w-4 h-4" aria-hidden="true" />
                      <span>{t.choosePhotos}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low cursor-pointer"
                    >
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      <span>{t.takePhoto}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {activePhoto?.imageUrl && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => replaceInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-primary font-label text-label-md font-semibold hover:bg-surface-container-low cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>{t.replacePhoto}</span>
                </button>
                <button
                  type="button"
                  disabled={activePhoto.status === 'reading'}
                  onClick={() =>
                    void scanPhotoById(
                      activePhoto.id,
                      activePhoto.imageUrl,
                      activePhoto.mimeType,
                      scanMode,
                      'accurate'
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>Deep re-scan</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRemovePhoto(activePhoto.id)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded border border-error bg-error-container text-on-error-container font-label text-label-md font-semibold hover:opacity-95 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>{t.removePhoto}</span>
                </button>
              </div>
            )}

            <p className="text-label-md text-muted">{t.photoHint}</p>
          </section>

          {/* RIGHT: Extracted Review Form */}
          <section className="lg:col-span-7 flex flex-col gap-4">
            {/* MARKETPLACE BILL EXTRACTED VIEW */}
            {scanMode === 'market' && (
              <>
                {activePhoto && activePhoto.marketItems.length > 0 ? (
                  <div className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <h2 className="font-title text-title-lg font-semibold text-on-surface">
                          {activePhoto.marketMeta.storeName || 'Shop / Market Bill'}
                        </h2>
                        <p className="text-label-md text-muted tabular-nums">
                          {BILL_PRESETS[activePhoto.marketMeta.category].label} •{' '}
                          {activePhoto.marketMeta.date}
                          {activePhoto.status === 'reading'
                            ? ` • Reading… ${liveSeconds.toFixed(1)}s`
                            : activePhoto.elapsedMs
                              ? ` • Read in ${(activePhoto.elapsedMs / 1000).toFixed(1)}s`
                              : ''}
                        </p>
                      </div>
                      <select
                        value={activePhoto.marketMeta.category}
                        onChange={(e) => {
                          const cat = e.target.value as BillCategory;
                          setPhotos((prev) =>
                            prev.map((p) =>
                              p.id === activePhoto.id
                                ? { ...p, marketMeta: { ...p.marketMeta, category: cat } }
                                : p
                            )
                          );
                        }}
                        className="min-h-[40px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-label-md font-semibold"
                      >
                        <option value="supermarket">Supermarket</option>
                        <option value="grocery">Groceries</option>
                        <option value="vegetables">Vegetables</option>
                        <option value="medical">Medical</option>
                        <option value="custom">Custom</option>
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="bg-surface border border-outline rounded-md p-6 flex flex-col items-center text-center gap-2">
                    <h2 className="font-title text-title-lg font-semibold text-on-surface">
                      {activePhoto?.status === 'reading'
                        ? t.readingAi
                        : 'Ready to scan shop or market bills'}
                    </h2>
                    <p className="text-body-md text-muted max-w-md">
                      {activePhoto?.status === 'reading'
                        ? 'Reading items, quantities, units, rates, GST & discount...'
                        : 'Upload a handwritten slip or printed receipt from a supermarket, grocery, vegetable, or medical shop.'}
                    </p>
                  </div>
                )}

                {(activePhoto?.marketItems ?? []).map((item, idx) => (
                  <article
                    key={item.id}
                    className={`bg-surface border rounded-md p-4 flex flex-col gap-3 ${
                      item.needsCheck ? 'border-warning' : 'border-outline'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-title text-title-md font-semibold text-on-surface">
                        Item {idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        {item.needsCheck && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container text-label-sm font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Check</span>
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => activePhoto && removeMarketItem(activePhoto.id, item.id)}
                          aria-label={`Remove item ${idx + 1}`}
                          className="inline-flex items-center justify-center w-9 h-9 rounded border border-error bg-error-container text-on-error-container cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <label className="sm:col-span-6 flex flex-col gap-1">
                        <span className="font-label text-label-sm font-semibold text-on-surface">
                          Item name
                        </span>
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) =>
                            activePhoto &&
                            updateMarketItem(activePhoto.id, item.id, { name: e.target.value })
                          }
                          className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                        />
                      </label>
                      <label className="sm:col-span-3 flex flex-col gap-1">
                        <span className="font-label text-label-sm font-semibold text-on-surface">
                          Qty
                        </span>
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          value={item.qty}
                          onChange={(e) =>
                            activePhoto &&
                            updateMarketItem(activePhoto.id, item.id, {
                              qty: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                        />
                      </label>
                      <label className="sm:col-span-3 flex flex-col gap-1">
                        <span className="font-label text-label-sm font-semibold text-on-surface">
                          Unit
                        </span>
                        <input
                          type="text"
                          value={item.unit}
                          onChange={(e) =>
                            activePhoto &&
                            updateMarketItem(activePhoto.id, item.id, { unit: e.target.value })
                          }
                          className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
                      <label className="sm:col-span-4 flex flex-col gap-1">
                        <span className="font-label text-label-sm font-semibold text-on-surface">
                          Batch / HSN (opt)
                        </span>
                        <input
                          type="text"
                          value={item.metaCode}
                          onChange={(e) =>
                            activePhoto &&
                            updateMarketItem(activePhoto.id, item.id, { metaCode: e.target.value })
                          }
                          className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                        />
                      </label>
                      <label className="sm:col-span-4 flex flex-col gap-1">
                        <span className="font-label text-label-sm font-semibold text-on-surface">
                          Rate (₹)
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={item.rate}
                          onChange={(e) =>
                            activePhoto &&
                            updateMarketItem(activePhoto.id, item.id, {
                              rate: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                        />
                      </label>
                      <div className="col-span-2 sm:col-span-4 min-h-[44px] px-3 rounded bg-primary-container border border-primary flex items-center justify-between">
                        <span className="text-label-sm font-semibold text-on-primary-container">
                          Total
                        </span>
                        <span className="font-title text-title-md font-bold text-primary tabular-nums">
                          {formatINR(item.qty * item.rate)}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </>
            )}

            {/* WORK LOG EXTRACTED VIEW */}
            {scanMode === 'work' && (
              <>
                {activePhoto &&
                (activePhoto.meta.customer ||
                  activePhoto.meta.project ||
                  activePhoto.meta.vehicle ||
                  activePhoto.meta.operator) ? (
                  <div className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-title text-title-lg font-semibold text-on-surface">
                        {activePhoto.meta.customer || '—'} — {activePhoto.meta.project || '—'}
                      </h2>
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm font-semibold shrink-0 tabular-nums">
                        {activePhoto.status === 'reading' ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>
                          {activePhoto.status === 'reading'
                            ? `${liveSeconds.toFixed(1)}s`
                            : activePhoto.elapsedMs
                              ? `${(activePhoto.elapsedMs / 1000).toFixed(1)}s`
                              : 'Clear'}
                        </span>
                      </span>
                    </div>
                    <p className="text-body-md text-muted">
                      Vehicle: {activePhoto.meta.vehicle || '—'} • Operator:{' '}
                      {activePhoto.meta.operator || '—'}
                    </p>
                  </div>
                ) : (
                  <div className="bg-surface border border-outline rounded-md p-6 flex flex-col items-center text-center gap-2">
                    <h2 className="font-title text-title-lg font-semibold text-on-surface">
                      {activePhoto?.status === 'reading'
                        ? t.readingAi
                        : 'Ready to scan notebook pages'}
                    </h2>
                    <p className="text-body-md text-muted max-w-md">
                      {activePhoto?.status === 'reading'
                        ? 'Fast-extracting dates, times, hours, and totals...'
                        : 'Upload one or more photos to read handwritten rows in seconds, or add a row manually below.'}
                    </p>
                  </div>
                )}

                {(activePhoto?.rows ?? []).map((row, idx) => {
                  const appTotal = Math.round(row.netHours * row.ratePerHour);
                  const hasConflict = row.notebookTotal > 0 && row.notebookTotal !== appTotal;

                  return (
                    <article
                      key={row.id}
                      className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-title text-title-md font-semibold text-on-surface tabular-nums">
                          Row {idx + 1} • {row.date}
                        </h3>
                        <button
                          type="button"
                          onClick={() => activePhoto && removeRow(activePhoto.id, row.id)}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded border border-error bg-error-container text-on-error-container font-label text-label-md font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                          <span>Remove row</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-md font-semibold text-on-surface flex items-center justify-between gap-2">
                            <span>Start time</span>
                            <FieldBadge status={row.startStatus} />
                          </span>
                          <input
                            type="text"
                            value={row.startTime}
                            onChange={(e) =>
                              activePhoto &&
                              updateRow(activePhoto.id, row.id, { startTime: e.target.value })
                            }
                            className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                          />
                        </label>

                        <div className="flex flex-col gap-1">
                          <div className="font-label text-label-md font-semibold text-on-surface flex items-center justify-between gap-2">
                            <span>End time</span>
                            <FieldBadge status={row.endChecked ? 'Clear' : row.endStatus} />
                          </div>
                          <input
                            type="text"
                            value={row.endTime}
                            onChange={(e) =>
                              activePhoto &&
                              updateRow(activePhoto.id, row.id, { endTime: e.target.value })
                            }
                            className={`min-h-[48px] px-3 rounded text-on-surface text-body-md tabular-nums ${
                              row.endStatus === 'Please check' && !row.endChecked
                                ? 'border-2 border-warning bg-warning-container'
                                : 'border border-outline-strong bg-surface'
                            }`}
                          />
                          {row.endWrittenNote && (
                            <p className="text-label-md text-on-warning-container">
                              {row.endWrittenNote}
                            </p>
                          )}
                          {row.endStatus === 'Please check' && (
                            <label className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={row.endChecked}
                                onChange={(e) =>
                                  activePhoto &&
                                  updateRow(activePhoto.id, row.id, {
                                    endChecked: e.target.checked,
                                  })
                                }
                                className="w-5 h-5 rounded border-outline-strong text-primary accent-primary"
                              />
                              <span className="font-label text-label-md font-semibold text-on-surface">
                                {state.lang === 'ta'
                                  ? `படத்துடன் ${row.endTime} சரிபார்த்தேன்`
                                  : `I checked ${row.endTime} against photo`}
                              </span>
                            </label>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-md font-semibold text-on-surface flex items-center justify-between gap-2">
                            <span>Break (hours)</span>
                            <FieldBadge status={row.breakStatus} />
                          </span>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={row.breakHours}
                            onChange={(e) =>
                              activePhoto &&
                              updateRow(activePhoto.id, row.id, {
                                breakHours: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                          />
                        </label>

                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-md font-semibold text-on-surface flex items-center justify-between gap-2">
                            <span>Location</span>
                            <FieldBadge status={row.locationStatus} />
                          </span>
                          <input
                            type="text"
                            value={row.location}
                            onChange={(e) =>
                              activePhoto &&
                              updateRow(activePhoto.id, row.id, { location: e.target.value })
                            }
                            className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-md font-semibold text-on-surface">
                            Net hours
                          </span>
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            value={row.netHours}
                            onChange={(e) =>
                              activePhoto &&
                              updateRow(activePhoto.id, row.id, {
                                netHours: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-label-md font-semibold text-on-surface">
                            Rate per hour (₹)
                          </span>
                          <input
                            type="number"
                            min="0"
                            value={row.ratePerHour}
                            onChange={(e) =>
                              activePhoto &&
                              updateRow(activePhoto.id, row.id, {
                                ratePerHour: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="min-h-[48px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md tabular-nums"
                          />
                        </label>
                      </div>

                      <div className="bg-primary-container border border-primary rounded p-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-label text-label-md font-semibold text-on-primary-container">
                            App calculation
                          </p>
                          <p className="text-body-md text-on-primary-container tabular-nums">
                            {formatHoursShort(row.netHours)} × {formatINR(row.ratePerHour)} ={' '}
                            {formatINR(appTotal)}
                          </p>
                        </div>
                        <span className="font-headline text-headline-md font-bold text-primary tabular-nums">
                          {formatINR(appTotal)}
                        </span>
                      </div>

                      {hasConflict && (
                        <div className="bg-warning-container border border-warning rounded p-3 flex flex-col gap-2">
                          <div className="flex items-center gap-2 text-on-warning-container font-label text-label-md font-semibold">
                            <Scale className="w-5 h-5 shrink-0" aria-hidden="true" />
                            <span>
                              Notebook total differs from calculation — choose which to use:
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <label className="flex items-center gap-2 min-h-[48px] px-3 rounded bg-surface border border-outline-strong cursor-pointer">
                              <input
                                type="radio"
                                name={`amtChoice_${row.id}`}
                                checked={row.amountChoice === 'app'}
                                onChange={() =>
                                  activePhoto &&
                                  updateRow(activePhoto.id, row.id, { amountChoice: 'app' })
                                }
                                className="w-5 h-5 accent-primary"
                              />
                              <span className="font-label text-label-md font-semibold text-on-surface tabular-nums">
                                Use app: {formatINR(appTotal)}
                              </span>
                            </label>
                            <label className="flex items-center gap-2 min-h-[48px] px-3 rounded bg-surface border border-outline-strong cursor-pointer">
                              <input
                                type="radio"
                                name={`amtChoice_${row.id}`}
                                checked={row.amountChoice === 'book'}
                                onChange={() =>
                                  activePhoto &&
                                  updateRow(activePhoto.id, row.id, { amountChoice: 'book' })
                                }
                                className="w-5 h-5 accent-primary"
                              />
                              <span className="font-label text-label-md font-semibold text-on-surface tabular-nums">
                                Use notebook: {formatINR(row.notebookTotal)}
                              </span>
                            </label>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </>
            )}

            {/* Actions Footer */}
            <div className="bg-surface border border-outline rounded-md p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={addMissedRow}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded border border-outline-strong bg-surface text-primary font-label text-label-lg font-semibold hover:bg-surface-container-low cursor-pointer"
              >
                <Plus className="w-5 h-5" aria-hidden="true" />
                <span>{scanMode === 'market' ? 'Add missed item' : t.addMissed}</span>
              </button>

              <button
                type="button"
                disabled={!allFlaggedChecked}
                onClick={handleConfirm}
                className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded bg-primary text-on-primary font-label text-label-lg font-semibold ${
                  allFlaggedChecked
                    ? 'hover:opacity-95 cursor-pointer'
                    : 'opacity-50 cursor-not-allowed'
                }`}
              >
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <span>
                  {allFlaggedChecked
                    ? `${t.confirmReady} (${totalCount})`
                    : scanMode === 'market'
                      ? 'Scan or add items to create bill'
                      : t.confirmDisabled}
                </span>
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
