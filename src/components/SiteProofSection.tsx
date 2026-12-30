import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ExternalLink,
  ImagePlus,
  Loader2,
  MapPin,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { readPhotoExifGps, type ExtractedPhotoLocation } from '../photoExifGps';
import type { SiteProofPhoto } from '../types';

interface SiteProofSectionProps {
  proofs: SiteProofPhoto[];
  onChange: (next: SiteProofPhoto[]) => void;
  onPlaceDetected?: (placeName: string, latestProofs: SiteProofPhoto[]) => void;
}

function formatCapturedTimestamp(date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const time = date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${dd}-${mm}-${yyyy} ${time}`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (!rawUrl) {
        reject(new Error('Selected photo is empty.'));
        return;
      }
      resolve(rawUrl);
    };
    reader.readAsDataURL(file);
  });
}

function drawResizedJpeg(img: HTMLImageElement, maxSide = 720, quality = 0.7): string | null {
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (!width || !height) return null;
  if (width > maxSide || height > maxSide) {
    const ratio = Math.min(maxSide / width, maxSide / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

async function compressProofImage(
  file: File,
  maxSide = 720,
  quality = 0.7
): Promise<string> {
  // Fast low-memory path via object URL (handles large mobile photos reliably)
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const objectUrl = URL.createObjectURL(file);
    try {
      const resized = await new Promise<string | null>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(drawResizedJpeg(img, maxSide, quality));
        img.onerror = () => resolve(null);
        img.src = objectUrl;
      });
      if (resized) return resized;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  // Fallback path via FileReader
  const rawUrl = await readFileAsDataUrl(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(drawResizedJpeg(img, maxSide, quality) ?? rawUrl);
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

function readCurrentGps(): Promise<{
  latitude?: number;
  longitude?: number;
  altitude?: number | null;
  accuracy?: number;
  error?: string;
}> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({ error: 'Photo added. GPS is not supported on this device/browser.' });
      return;
    }
    let settled = false;
    const finish = (result: {
      latitude?: number;
      longitude?: number;
      altitude?: number | null;
      accuracy?: number;
      error?: string;
    }) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };
    const timer = window.setTimeout(() => {
      finish({ error: 'Photo added. GPS timed out — tap Add GPS to retry.' });
    }, 9000);

    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          finish({
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
            altitude:
              typeof pos.coords.altitude === 'number' && Number.isFinite(pos.coords.altitude)
                ? Math.round(pos.coords.altitude * 10) / 10
                : null,
            accuracy:
              typeof pos.coords.accuracy === 'number' && Number.isFinite(pos.coords.accuracy)
                ? Math.round(pos.coords.accuracy)
                : undefined,
          });
        },
        (err) => {
          const msg =
            err.code === err.PERMISSION_DENIED
              ? 'Photo added without GPS (location permission denied).'
              : 'Photo added without GPS. Tap Add GPS to retry outdoors.';
          finish({ error: msg });
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    } catch {
      finish({ error: 'Photo added without GPS.' });
    }
  });
}

function buildCompactPlace(parts: (string | undefined | null)[]): string | null {
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const raw of parts) {
    const val = (raw || '').trim();
    if (!val) continue;
    const key = val.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push(val);
    if (clean.length >= 2) break;
  }
  return clean.length > 0 ? clean.join(', ') : null;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<Record<string, unknown> | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const data = await res.json();
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function reverseGeocodePlace(lat: number, lng: number): Promise<string | null> {
  // Primary: OpenStreetMap Nominatim (free, no key required)
  const nom = await fetchJsonWithTimeout(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=16&addressdetails=1`
  );
  if (nom) {
    const addr = (nom.address && typeof nom.address === 'object'
      ? nom.address
      : null) as Record<string, string | undefined> | null;
    if (addr) {
      const local =
        addr.village ||
        addr.hamlet ||
        addr.isolated_dwelling ||
        addr.suburb ||
        addr.neighbourhood ||
        addr.quarter ||
        addr.town ||
        addr.city_district ||
        addr.city ||
        addr.municipality;
      const region = addr.state_district || addr.county || addr.district || addr.state;
      const label = buildCompactPlace([local, region]);
      if (label) return label;
    }
    if (typeof nom.display_name === 'string' && nom.display_name.trim()) {
      const split = nom.display_name.split(',').map((s) => s.trim()).filter(Boolean);
      const label = buildCompactPlace(split);
      if (label) return label;
    }
  }

  // Fallback: BigDataCloud free client-side reverse geocode
  const bdc = await fetchJsonWithTimeout(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}&localityLanguage=en`
  );
  if (bdc) {
    const local = typeof bdc.locality === 'string' ? bdc.locality : typeof bdc.city === 'string' ? bdc.city : '';
    const region = typeof bdc.principalSubdivision === 'string' ? bdc.principalSubdivision : '';
    return buildCompactPlace([local, region]);
  }

  return null;
}

async function readLocationFromPhotoText(
  imageBase64: string
): Promise<ExtractedPhotoLocation | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch('/api/read-photo-location', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, mimeType: 'image/jpeg' }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      found?: boolean;
      latitude?: number | null;
      longitude?: number | null;
      altitude?: number | null;
      placeName?: string | null;
      capturedAt?: string | null;
    };
    if (!data?.found) return null;
    return {
      latitude: typeof data.latitude === 'number' ? data.latitude : undefined,
      longitude: typeof data.longitude === 'number' ? data.longitude : undefined,
      altitude: typeof data.altitude === 'number' ? data.altitude : undefined,
      placeName: typeof data.placeName === 'string' && data.placeName.trim() ? data.placeName.trim() : undefined,
      capturedAt: typeof data.capturedAt === 'string' && data.capturedAt.trim() ? data.capturedAt.trim() : undefined,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export function SiteProofSection({ proofs, onChange, onPlaceDetected }: SiteProofSectionProps) {
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);
  const proofsRef = useRef<SiteProofPhoto[]>(proofs);
  const [busy, setBusy] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    proofsRef.current = proofs;
  }, [proofs]);

  const commitProofs = (next: SiteProofPhoto[]) => {
    proofsRef.current = next;
    onChange(next);
  };

  const handleFilesSelected = async (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) return;
    setBusy(true);
    setStatusNote('Adding photo…');
    try {
      const prepared: { proof: SiteProofPhoto; file: File }[] = [];
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const [dataUrl, exif] = await Promise.all([
          compressProofImage(file, 720, 0.7),
          readPhotoExifGps(file),
        ]);
        prepared.push({
          file,
          proof: {
            id: `pf_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
            imageUrl: dataUrl,
            capturedAt: exif?.capturedAt || formatCapturedTimestamp(),
            latitude: exif?.latitude,
            longitude: exif?.longitude,
            altitude: exif?.altitude,
            note: '',
          },
        });
      }

      if (prepared.length === 0) {
        setBusy(false);
        setStatusNote('Could not read the selected photo. Please try another image.');
        return;
      }

      // Show photo immediately
      commitProofs([...proofsRef.current, ...prepared.map((x) => x.proof)]);
      setBusy(false);

      // Extract location details per photo: EXIF -> printed photo watermark -> device live GPS
      for (const { file, proof } of prepared) {
        let lat = proof.latitude;
        let lng = proof.longitude;
        let alt = proof.altitude;
        let acc: number | undefined;
        let placeName = proof.placeName;
        let capturedAt = proof.capturedAt;
        let sourceLabel = '';

        if (lat !== undefined && lng !== undefined) {
          sourceLabel = 'photo metadata';
          setStatusNote('Location read from photo metadata. Finding village / place name…');
        } else {
          // Try reading GPS coordinates / address stamped directly inside the picture
          setStatusNote('Checking photo for printed GPS / location details…');
          const hiRes = await compressProofImage(file, 1280, 0.8);
          const stamped = await readLocationFromPhotoText(hiRes);
          if (stamped) {
            if (stamped.latitude !== undefined && stamped.longitude !== undefined) {
              lat = stamped.latitude;
              lng = stamped.longitude;
              sourceLabel = 'photo text';
            }
            if (stamped.altitude !== undefined) alt = stamped.altitude;
            if (stamped.placeName) placeName = stamped.placeName;
            if (stamped.capturedAt) capturedAt = stamped.capturedAt;
          }
        }

        // Fallback to live device GPS only if the picture itself had no coordinates or place
        if ((lat === undefined || lng === undefined) && !placeName) {
          setStatusNote('No location found in photo. Checking device GPS…');
          const gps = await readCurrentGps();
          if (gps.latitude !== undefined && gps.longitude !== undefined) {
            lat = gps.latitude;
            lng = gps.longitude;
            alt = gps.altitude;
            acc = gps.accuracy;
            sourceLabel = 'device GPS';
          } else {
            setStatusNote(
              gps.error || 'Photo added without GPS. You can tap Add GPS later.'
            );
            continue;
          }
        }

        // Reverse-geocode coordinates if we still don't have a village/place name
        if (!placeName && lat !== undefined && lng !== undefined) {
          placeName = (await reverseGeocodePlace(lat, lng)) ?? undefined;
        }

        const updatedList = proofsRef.current.map((p) =>
          p.id === proof.id
            ? {
                ...p,
                latitude: lat,
                longitude: lng,
                altitude: alt,
                accuracy: acc,
                placeName,
                capturedAt,
              }
            : p
        );
        commitProofs(updatedList);

        if (placeName) {
          onPlaceDetected?.(placeName, updatedList);
          setStatusNote(
            `Location from ${sourceLabel || 'photo'} • Place: ${placeName} (added to bill site / project).`
          );
        } else if (lat !== undefined && lng !== undefined) {
          setStatusNote(
            `GPS coordinates added from ${sourceLabel || 'photo'}. It will show on the A4 PDF bill only.`
          );
        }
      }
    } catch (err) {
      setBusy(false);
      setStatusNote(err instanceof Error ? err.message : 'Could not add photo.');
    }
  };

  const handleRetryGps = async (id: string) => {
    setRetryingId(id);
    setStatusNote('Fetching current GPS coordinates…');
    const gps = await readCurrentGps();
    if (gps.latitude !== undefined && gps.longitude !== undefined) {
      commitProofs(
        proofsRef.current.map((p) =>
          p.id === id
            ? {
                ...p,
                latitude: gps.latitude,
                longitude: gps.longitude,
                altitude: gps.altitude,
                accuracy: gps.accuracy,
                capturedAt: formatCapturedTimestamp(),
              }
            : p
        )
      );
      setStatusNote('Finding village / workplace name…');
      const placeName = await reverseGeocodePlace(gps.latitude, gps.longitude);
      if (placeName) {
        const withPlace = proofsRef.current.map((p) =>
          p.id === id ? { ...p, placeName } : p
        );
        commitProofs(withPlace);
        onPlaceDetected?.(placeName, withPlace);
        setStatusNote(`Updated • Place: ${placeName} (added to bill site / project).`);
      } else {
        setStatusNote('Updated GPS coordinates.');
      }
    } else {
      setStatusNote(gps.error || 'Could not get GPS signal.');
    }
    setRetryingId(null);
  };

  const updateNote = (id: string, note: string) => {
    commitProofs(proofsRef.current.map((p) => (p.id === id ? { ...p, note } : p)));
  };

  const removeProof = (id: string) => {
    commitProofs(proofsRef.current.filter((p) => p.id !== id));
  };

  return (
    <section className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-title text-title-md font-semibold text-on-surface">
              Site Proof Photo &amp; GPS (Optional)
            </h2>
            <p className="text-label-sm text-muted">
              Not required. Attached photos with latitude, longitude &amp; altitude appear only on the A4 PDF bill.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => cameraRef.current?.click()}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded border border-outline-strong bg-surface text-primary font-label text-label-md font-semibold hover:bg-surface-container-low disabled:opacity-60 cursor-pointer"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Camera className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Take photo</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => galleryRef.current?.click()}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low disabled:opacity-60 cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
            <span>Upload</span>
          </button>
        </div>
      </div>

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        tabIndex={-1}
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files) : [];
          e.target.value = '';
          void handleFilesSelected(files);
        }}
        className="sr-only"
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        tabIndex={-1}
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files) : [];
          e.target.value = '';
          void handleFilesSelected(files);
        }}
        className="sr-only"
      />

      {statusNote && <p className="text-label-sm text-muted">{statusNote}</p>}

      {proofs.length > 0 && (
        <div className="flex flex-col gap-3">
          {proofs.map((proof, idx) => {
            const hasCoords =
              typeof proof.latitude === 'number' && typeof proof.longitude === 'number';
            const mapsUrl = hasCoords
              ? `https://maps.google.com/?q=${proof.latitude},${proof.longitude}`
              : '';
            return (
              <article
                key={proof.id}
                className="border border-outline rounded-md p-3 bg-surface-container-low flex flex-col sm:flex-row gap-3"
              >
                <img
                  src={proof.imageUrl}
                  alt={`Site proof ${idx + 1}`}
                  className="w-full sm:w-28 h-28 object-cover rounded border border-outline shrink-0 bg-surface"
                />
                <div className="flex-1 min-w-0 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-label text-label-md font-semibold text-on-surface tabular-nums">
                      Photo {idx + 1} • {proof.capturedAt}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={retryingId === proof.id}
                        onClick={() => void handleRetryGps(proof.id)}
                        className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded border border-outline-strong bg-surface text-on-surface text-label-sm font-semibold hover:bg-surface-container cursor-pointer disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 ${retryingId === proof.id ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{hasCoords ? 'Update GPS' : 'Add GPS'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeProof(proof.id)}
                        aria-label={`Remove proof photo ${idx + 1}`}
                        className="inline-flex items-center justify-center w-9 h-9 rounded border border-error bg-error-container text-on-error-container cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {proof.placeName && (
                    <p className="text-label-sm font-semibold text-primary flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Place: {proof.placeName}</span>
                    </p>
                  )}

                  {hasCoords ? (
                    <div className="text-label-sm text-on-surface tabular-nums flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>Lat: {proof.latitude?.toFixed(6)}</span>
                      <span>Lng: {proof.longitude?.toFixed(6)}</span>
                      <span>
                        Alt: {typeof proof.altitude === 'number' ? `${proof.altitude} m` : '—'}
                      </span>
                      {typeof proof.accuracy === 'number' && <span>±{proof.accuracy} m</span>}
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                      >
                        <span>View map</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  ) : (
                    <p className="text-label-sm text-muted">
                      No GPS coordinates attached yet. Tap <strong>Add GPS</strong> to capture current location.
                    </p>
                  )}

                  <input
                    type="text"
                    value={proof.note || ''}
                    placeholder="Optional note (e.g. Site entrance, JCB start work)"
                    onChange={(e) => updateNote(proof.id, e.target.value)}
                    className="min-h-[40px] px-3 rounded border border-outline-strong bg-surface text-on-surface text-body-md"
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
