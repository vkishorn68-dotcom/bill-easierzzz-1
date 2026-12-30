export interface ExtractedPhotoLocation {
  latitude?: number;
  longitude?: number;
  altitude?: number | null;
  capturedAt?: string;
  placeName?: string;
}

function readAscii(view: DataView, offset: number, length: number): string {
  const end = Math.min(view.byteLength, offset + length);
  let out = '';
  for (let i = offset; i < end; i++) {
    const code = view.getUint8(i);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out.trim();
}

function readRational(view: DataView, offset: number, littleEndian: boolean): number | null {
  if (offset + 8 > view.byteLength) return null;
  const num = view.getUint32(offset, littleEndian);
  const den = view.getUint32(offset + 4, littleEndian);
  if (!den || !Number.isFinite(num) || !Number.isFinite(den)) return null;
  return num / den;
}

function readDms(view: DataView, offset: number, littleEndian: boolean): number | null {
  const deg = readRational(view, offset, littleEndian);
  const min = readRational(view, offset + 8, littleEndian);
  const sec = readRational(view, offset + 16, littleEndian);
  if (deg === null || min === null || sec === null) return null;
  const value = deg + min / 60 + sec / 3600;
  return Number.isFinite(value) ? value : null;
}

function formatExifDate(raw: string): string | undefined {
  // EXIF format: "YYYY:MM:DD HH:MM:SS"
  const m = raw.match(/^(\d{4}):(\d{2}):(\d{2})\s+(\d{2}):(\d{2})/);
  if (!m) return undefined;
  const [, yyyy, mm, dd, hhStr, minStr] = m;
  const hh24 = parseInt(hhStr, 10);
  if (!Number.isFinite(hh24)) return undefined;
  const period = hh24 >= 12 ? 'PM' : 'AM';
  const hh12 = hh24 % 12 || 12;
  return `${dd}-${mm}-${yyyy} ${String(hh12).padStart(2, '0')}:${minStr} ${period}`;
}

function parseTiffExif(view: DataView, tiffStart: number): ExtractedPhotoLocation | null {
  if (tiffStart + 8 > view.byteLength) return null;
  const byteOrder = view.getUint16(tiffStart, false);
  const littleEndian = byteOrder === 0x4949; // "II"
  if (!littleEndian && byteOrder !== 0x4d4d) return null; // "MM"

  const magic = view.getUint16(tiffStart + 2, littleEndian);
  if (magic !== 42) return null;

  const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian);
  const ifd0 = tiffStart + firstIfdOffset;
  if (ifd0 + 2 > view.byteLength) return null;

  let gpsIfdOffset = 0;
  let exifIfdOffset = 0;
  const entries0 = view.getUint16(ifd0, littleEndian);
  for (let i = 0; i < entries0; i++) {
    const entry = ifd0 + 2 + i * 12;
    if (entry + 12 > view.byteLength) break;
    const tag = view.getUint16(entry, littleEndian);
    if (tag === 0x8825) {
      gpsIfdOffset = view.getUint32(entry + 8, littleEndian);
    } else if (tag === 0x8769) {
      exifIfdOffset = view.getUint32(entry + 8, littleEndian);
    }
  }

  let latitude: number | undefined;
  let longitude: number | undefined;
  let altitude: number | null | undefined;
  let capturedAt: string | undefined;

  if (gpsIfdOffset > 0) {
    const gpsIfd = tiffStart + gpsIfdOffset;
    if (gpsIfd + 2 <= view.byteLength) {
      let latRef = 'N';
      let lonRef = 'E';
      let latRaw: number | null = null;
      let lonRaw: number | null = null;
      let altRef = 0;
      let altRaw: number | null = null;

      const gpsEntries = view.getUint16(gpsIfd, littleEndian);
      for (let i = 0; i < gpsEntries; i++) {
        const entry = gpsIfd + 2 + i * 12;
        if (entry + 12 > view.byteLength) break;
        const tag = view.getUint16(entry, littleEndian);
        const count = view.getUint32(entry + 4, littleEndian);
        const valueOffset = tiffStart + view.getUint32(entry + 8, littleEndian);

        if (tag === 0x0001) {
          latRef = String.fromCharCode(view.getUint8(entry + 8)).toUpperCase();
        } else if (tag === 0x0002 && count >= 3) {
          latRaw = readDms(view, valueOffset, littleEndian);
        } else if (tag === 0x0003) {
          lonRef = String.fromCharCode(view.getUint8(entry + 8)).toUpperCase();
        } else if (tag === 0x0004 && count >= 3) {
          lonRaw = readDms(view, valueOffset, littleEndian);
        } else if (tag === 0x0005) {
          altRef = view.getUint8(entry + 8);
        } else if (tag === 0x0006 && count >= 1) {
          altRaw = readRational(view, valueOffset, littleEndian);
        }
      }

      if (latRaw !== null && lonRaw !== null) {
        const signedLat = latRef === 'S' ? -Math.abs(latRaw) : Math.abs(latRaw);
        const signedLon = lonRef === 'W' ? -Math.abs(lonRaw) : Math.abs(lonRaw);
        if (
          Math.abs(signedLat) <= 90 &&
          Math.abs(signedLon) <= 180 &&
          !(Math.abs(signedLat) < 0.0001 && Math.abs(signedLon) < 0.0001)
        ) {
          latitude = Number(signedLat.toFixed(6));
          longitude = Number(signedLon.toFixed(6));
        }
      }
      if (altRaw !== null && Number.isFinite(altRaw)) {
        const signedAlt = altRef === 1 ? -Math.abs(altRaw) : Math.abs(altRaw);
        altitude = Math.round(signedAlt * 10) / 10;
      }
    }
  }

  if (exifIfdOffset > 0) {
    const exifIfd = tiffStart + exifIfdOffset;
    if (exifIfd + 2 <= view.byteLength) {
      const exifEntries = view.getUint16(exifIfd, littleEndian);
      for (let i = 0; i < exifEntries; i++) {
        const entry = exifIfd + 2 + i * 12;
        if (entry + 12 > view.byteLength) break;
        const tag = view.getUint16(entry, littleEndian);
        if (tag === 0x9003 || tag === 0x0132) {
          const count = view.getUint32(entry + 4, littleEndian);
          const valueOffset = tiffStart + view.getUint32(entry + 8, littleEndian);
          if (count > 0 && count <= 32) {
            const rawDate = readAscii(view, valueOffset, count);
            const formatted = formatExifDate(rawDate);
            if (formatted) {
              capturedAt = formatted;
              break;
            }
          }
        }
      }
    }
  }

  if (latitude === undefined || longitude === undefined) {
    return null;
  }
  return { latitude, longitude, altitude, capturedAt };
}

/**
 * Extracts embedded EXIF GPS coordinates (latitude, longitude, altitude, and capture date)
 * directly from a JPEG image File in the browser with zero external dependencies.
 */
export async function readPhotoExifGps(file: File): Promise<ExtractedPhotoLocation | null> {
  try {
    // Only need the first 512 KB for EXIF headers (super fast even on 20 MB photos)
    const slice = file.slice(0, 512 * 1024);
    const buffer = await slice.arrayBuffer();
    const view = new DataView(buffer);
    if (view.byteLength < 4) return null;

    // JPEG starts with 0xFFD8
    if (view.getUint16(0, false) === 0xffd8) {
      let offset = 2;
      while (offset + 4 < view.byteLength) {
        const marker = view.getUint16(offset, false);
        offset += 2;
        if (marker === 0xffda || marker === 0xffd9) break; // SOS or EOI
        const size = view.getUint16(offset, false);
        if (size < 2) break;
        // APP1 segment with "Exif\0\0"
        if (marker === 0xffe1 && offset + 8 < view.byteLength) {
          const header = readAscii(view, offset + 2, 4);
          if (header === 'Exif' && view.getUint16(offset + 6, false) === 0x0000) {
            return parseTiffExif(view, offset + 8);
          }
        }
        offset += size;
      }
    }

    return null;
  } catch {
    return null;
  }
}
