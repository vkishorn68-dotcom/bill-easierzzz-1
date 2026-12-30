import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { BILL_PRESETS } from './data/seed';
import type { Bill, BillHeaderTheme, BillTemplate, BusinessProfile, HourRounding } from './types';

function headerThemeRgb(theme: BillHeaderTheme = 'black'): {
  fill: [number, number, number];
  accent: [number, number, number];
} {
  switch (theme) {
    case 'navy':
      return { fill: [18, 53, 91], accent: [242, 169, 0] };
    case 'slate':
      return { fill: [30, 41, 59], accent: [56, 189, 248] };
    case 'forest':
      return { fill: [20, 83, 45], accent: [242, 169, 0] };
    default:
      return { fill: [0, 0, 0], accent: [18, 53, 91] };
  }
}

function formatRsPdf(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  return 'Rs. ' + rounded.toLocaleString('en-IN');
}

function safePdfText(value: string | undefined, fallback = '-'): string {
  const clean = (value || '').trim();
  return clean || fallback;
}

export function formatINR(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  return '₹' + rounded.toLocaleString('en-IN');
}

export function formatHours(hours: number): string {
  const safe = Math.max(0, Number.isFinite(hours) ? hours : 0);
  const totalMinutes = Math.round(safe * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (m === 0) return `${h} h 00 m`;
  return `${h} h ${m} m`;
}

export function formatHoursShort(hours: number): string {
  const safe = Math.max(0, Number.isFinite(hours) ? hours : 0);
  const totalMinutes = Math.round(safe * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} m`;
}

export function applyRounding(hours: number, mode: HourRounding): number {
  if (mode === '15m') return Math.round(hours * 4) / 4;
  if (mode === '30m') return Math.round(hours * 2) / 2;
  return Math.round(hours * 100) / 100;
}

export function calcBillPaid(bill: Bill): number {
  const extraPayments = bill.payments.reduce((sum, p) => sum + p.amount, 0);
  return bill.advance + extraPayments;
}

export function calcBillBalance(bill: Bill): number {
  return Math.max(0, bill.total - calcBillPaid(bill));
}

export function todayDDMMYYYY(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

const BRAND_LOGO_URL = '/assets/aistudio/bill_easierzzz_216c2532.jpeg';

interface LoadedLogo {
  dataUrl: string;
  width: number;
  height: number;
}

let cachedBrandLogo: LoadedLogo | null = null;

async function loadBrandLogo(): Promise<LoadedLogo | null> {
  if (cachedBrandLogo) return cachedBrandLogo;
  try {
    const res = await fetch(BRAND_LOGO_URL);
    if (!res.ok) return null;
    const blob = await res.blob();
    const rawDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read logo'));
      reader.readAsDataURL(blob);
    });
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode logo'));
      el.src = rawDataUrl;
    });
    cachedBrandLogo = {
      dataUrl: rawDataUrl,
      width: img.naturalWidth || 300,
      height: img.naturalHeight || 200,
    };
    return cachedBrandLogo;
  } catch {
    return null;
  }
}

async function loadProofImageForPdf(
  url: string
): Promise<{ dataUrl: string; format: 'JPEG' | 'PNG'; width: number; height: number } | null> {
  if (!url) return null;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      if (!url.startsWith('data:')) {
        el.crossOrigin = 'anonymous';
      }
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not load proof photo'));
      el.src = url;
    });
    const natW = img.naturalWidth || 320;
    const natH = img.naturalHeight || 240;

    if (url.startsWith('data:image/jpeg') || url.startsWith('data:image/jpg')) {
      return { dataUrl: url, format: 'JPEG', width: natW, height: natH };
    }
    if (url.startsWith('data:image/png')) {
      return { dataUrl: url, format: 'PNG', width: natW, height: natH };
    }

    const maxDim = 900;
    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(natW * scale));
    canvas.height = Math.max(1, Math.round(natH * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return {
      dataUrl: canvas.toDataURL('image/jpeg', 0.78),
      format: 'JPEG',
      width: canvas.width,
      height: canvas.height,
    };
  } catch {
    return null;
  }
}

function drawPdfHeader(
  doc: jsPDF,
  logo: LoadedLogo | null,
  business: BusinessProfile,
  rightTitle: string,
  rightLines: string[],
  template?: BillTemplate
): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const colors = headerThemeRgb(template?.headerTheme);
  const showLogo = template ? template.showLogo : true;

  // Header band matching the selected theme
  doc.setFillColor(...colors.fill);
  doc.rect(0, 0, pageWidth, 38, 'F');
  doc.setFillColor(...colors.accent);
  doc.rect(0, 38, pageWidth, 2.2, 'F');

  let textStartX = 14;
  if (showLogo && logo) {
    const maxH = 26;
    const maxW = 38;
    const ratio = Math.min(maxW / logo.width, maxH / logo.height);
    const drawW = logo.width * ratio;
    const drawH = logo.height * ratio;
    const logoY = (38 - drawH) / 2;
    doc.addImage(logo.dataUrl, 'JPEG', 12, logoY, drawW, drawH);
    textStartX = 12 + drawW + 5;
  }

  // Business details right beside the logo
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15.5);
  doc.text(safePdfText(business.name, 'Bill Easierzz'), textStartX, 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(215, 226, 240);

  let detailY = 18;
  if (business.tagline) {
    doc.text(business.tagline, textStartX, detailY);
    detailY += 4.5;
  }
  if (template?.address) {
    doc.text(template.address.slice(0, 62), textStartX, detailY);
    detailY += 4.5;
  }
  const contactParts = [
    business.phone ? `Ph: ${business.phone}` : '',
    business.email ? business.email : '',
  ].filter(Boolean);
  if (contactParts.length > 0) {
    doc.text(contactParts.join('  |  '), textStartX, detailY);
    detailY += 4.5;
  }
  if (template?.gstin) {
    doc.setFont('helvetica', 'bold');
    doc.text(`GSTIN: ${template.gstin}`, textStartX, detailY);
    doc.setFont('helvetica', 'normal');
  } else if (!business.tagline && !template?.address && contactParts.length === 0) {
    doc.text('Bill Easierzz  |  Work Record & Billing', textStartX, detailY);
  }

  // Right side: Bill / Summary title & metadata
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text(rightTitle, pageWidth - 14, 13.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(215, 226, 240);
  rightLines.forEach((line, idx) => {
    doc.text(line, pageWidth - 14, 19.5 + idx * 5, { align: 'right' });
  });
}

export async function exportBillToPdf(
  bill: Bill,
  business: BusinessProfile,
  template?: BillTemplate
): Promise<void> {
  const logo = !template || template.showLogo ? await loadBrandLogo() : null;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const colors = headerThemeRgb(template?.headerTheme);
  const paid = calcBillPaid(bill);
  const balance = calcBillBalance(bill);

  const billCategory = bill.category ?? 'work';
  const isMarket = billCategory !== 'work';
  const effectiveTemplate: BillTemplate | undefined = template
    ? template.category === billCategory
      ? template
      : {
          ...BILL_PRESETS[billCategory].template,
          headerTheme: template.headerTheme,
          address: template.address,
          gstin: template.gstin,
          paymentDetails: template.paymentDetails,
          showLogo: template.showLogo,
          showSignature: template.showSignature,
          signatureLabel: template.signatureLabel || BILL_PRESETS[billCategory].template.signatureLabel,
          customFields: BILL_PRESETS[billCategory].template.customFields.map((f) => ({ ...f })),
        }
    : undefined;
  const showDate = effectiveTemplate ? effectiveTemplate.showDate : !isMarket;
  const showTimeRange = effectiveTemplate ? effectiveTemplate.showTimeRange : true;
  const showBreak = effectiveTemplate ? effectiveTemplate.showBreak : !isMarket;
  const showUnit = Boolean(effectiveTemplate?.showUnit ?? isMarket);
  const showMetaCode = Boolean(effectiveTemplate?.showMetaCode);
  const showProject = effectiveTemplate ? effectiveTemplate.showProject : !isMarket;
  const showVehicleOp = effectiveTemplate ? effectiveTemplate.showVehicleOperator : !isMarket;
  const showAdvance = effectiveTemplate ? effectiveTemplate.showAdvance : true;
  const itemLabel = effectiveTemplate?.itemLabel || (isMarket ? 'Item Name' : 'Work Details');
  const qtyLabel = effectiveTemplate?.qtyLabel || (isMarket ? 'Qty' : 'Net Hrs');
  const unitLabel = effectiveTemplate?.unitLabel || 'Unit';
  const metaCodeLabel = effectiveTemplate?.metaCodeLabel || 'Code';
  const rateColLabel = effectiveTemplate?.rateLabel || 'Rate';
  const billTitle = (effectiveTemplate?.title || (isMarket ? 'MARKET BILL' : 'WORK BILL')).toUpperCase();

  drawPdfHeader(
    doc,
    logo,
    business,
    billTitle,
    [`No: ${bill.number}`, `Date: ${bill.date}`],
    template
  );

  let curY = 46;

  // Meta box (Bill To + optional Vehicle & Operator)
  doc.setFillColor(247, 248, 250);
  doc.setDrawColor(218, 224, 232);
  doc.roundedRect(14, curY, pageWidth - 28, showProject || showVehicleOp ? 24 : 18, 2, 2, 'FD');

  doc.setTextColor(71, 84, 103);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('BILL TO', 19, curY + 6.5);
  if (showVehicleOp) {
    doc.text('VEHICLE & OPERATOR', pageWidth / 2 + 4, curY + 6.5);
  }

  doc.setTextColor(16, 24, 40);
  doc.setFontSize(11);
  doc.text(safePdfText(bill.customer), 19, curY + 13);
  if (showVehicleOp) {
    doc.text(safePdfText(bill.vehicle), pageWidth / 2 + 4, curY + 13);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 84, 103);
  if (showProject) {
    doc.text(`Site / Project: ${safePdfText(bill.project)}`, 19, curY + 19);
  }
  if (showVehicleOp) {
    doc.text(
      `Operator: ${safePdfText(bill.operator)}  |  ${safePdfText(bill.rateLabel).replace(/₹/g, 'Rs. ')}`,
      pageWidth / 2 + 4,
      curY + 19
    );
  }
  curY += showProject || showVehicleOp ? 29 : 23;

  // Custom fields strip (if any defined on bill or template)
  const fieldsToRender = (bill.customFields && bill.customFields.length > 0
    ? bill.customFields
    : effectiveTemplate?.customFields ?? []
  ).filter((f) => f.label.trim());

  if (fieldsToRender.length > 0) {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(218, 224, 232);
    const rowsNeeded = Math.ceil(fieldsToRender.length / 3);
    const cfHeight = 8 + rowsNeeded * 7;
    doc.roundedRect(14, curY, pageWidth - 28, cfHeight, 1.5, 1.5, 'FD');
    fieldsToRender.forEach((f, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = 19 + col * ((pageWidth - 38) / 3);
      const y = curY + 7 + row * 7;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 84, 103);
      doc.text(`${f.label}: `, x, y);
      const lw = doc.getTextWidth(`${f.label}: `);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(16, 24, 40);
      doc.text(safePdfText(f.value), x + lw, y);
    });
    curY += cfHeight + 5;
  }

  // Build dynamic columns based on template visibility toggles
  const headCols: string[] = ['#'];
  if (showDate) headCols.push('Date');
  if (showTimeRange) headCols.push(itemLabel);
  if (showMetaCode) headCols.push(metaCodeLabel);
  if (showBreak) headCols.push('Break');
  headCols.push(qtyLabel);
  if (showUnit) headCols.push(unitLabel);
  headCols.push(rateColLabel, 'Amount');

  const bodyRows = bill.items.map((item, idx) => {
    const r: string[] = [String(idx + 1)];
    if (showDate) r.push(safePdfText(item.date));
    if (showTimeRange) r.push(safePdfText(item.description || item.timeRange));
    if (showMetaCode) r.push(safePdfText(item.metaCode));
    if (showBreak) r.push(`${item.breakHours} h`);
    r.push(isMarket ? String(Number(item.netHours.toFixed(2))) : formatHours(item.netHours));
    if (showUnit) r.push(safePdfText(item.unitsLabel, 'pcs'));
    r.push(formatRsPdf(item.rate));
    r.push(formatRsPdf(item.netHours * item.rate));
    return r;
  });

  const qtyIdx = headCols.indexOf(qtyLabel);
  const rateIdx = headCols.indexOf(rateColLabel);
  const amtIdx = headCols.length - 1;
  const colStyles: Record<number, Record<string, unknown>> = {
    0: { halign: 'center', cellWidth: 10 },
    [amtIdx]: { halign: 'right', fontStyle: 'bold' },
  };
  if (qtyIdx >= 0) colStyles[qtyIdx] = { halign: 'right' };
  if (rateIdx >= 0) colStyles[rateIdx] = { halign: 'right' };
  if (showBreak) {
    const breakIdx = headCols.indexOf('Break');
    if (breakIdx >= 0) colStyles[breakIdx] = { halign: 'right', cellWidth: 18 };
  }

  autoTable(doc, {
    startY: curY,
    head: [headCols],
    body: bodyRows.length > 0 ? bodyRows : [headCols.map((_, i) => (i === 1 ? 'No line items' : '-'))],
    theme: 'grid',
    headStyles: {
      fillColor: colors.fill,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9.5,
    },
    bodyStyles: {
      textColor: [16, 24, 40],
      fontSize: 9.5,
    },
    columnStyles: colStyles as never,
    margin: { left: 14, right: 14 },
  });

  const lastY =
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? curY + 40;

  // Dynamic totals rows
  const subtotal = bill.items.reduce((sum, i) => sum + i.netHours * i.rate, 0);
  const extra = bill.extraExpenses ?? 0;
  const discount = bill.discount ?? 0;
  const taxPct = bill.taxPercent ?? 0;
  const taxAmount = taxPct > 0 ? ((subtotal + extra - discount) * taxPct) / 100 : 0;

  const summaryLines: { label: string; value: string; bold?: boolean; color?: [number, number, number] }[] = [];
  if (extra > 0 || discount > 0 || taxPct > 0) {
    summaryLines.push({ label: 'Subtotal', value: formatRsPdf(subtotal) });
  }
  if (extra > 0) {
    summaryLines.push({
      label: bill.extraExpensesLabel || effectiveTemplate?.extraExpensesLabel || 'Extra expenses',
      value: `+ ${formatRsPdf(extra)}`,
    });
  }
  if (discount > 0) {
    summaryLines.push({
      label: 'Discount',
      value: `- ${formatRsPdf(discount)}`,
      color: [27, 127, 59],
    });
  }
  if (taxPct > 0) {
    summaryLines.push({
      label: `GST / Tax (${taxPct}%)`,
      value: `+ ${formatRsPdf(taxAmount)}`,
    });
  }
  summaryLines.push({ label: 'Total', value: formatRsPdf(bill.total), bold: true });
  if (showAdvance) {
    summaryLines.push({
      label: 'Advance / Paid',
      value: `- ${formatRsPdf(paid)}`,
      color: [27, 127, 59],
    });
  }

  const boxHeight = 14 + summaryLines.length * 6.5;
  const boxX = pageWidth - 92;
  const boxY = Math.min(lastY + 8, 280 - boxHeight - 20);
  doc.setFillColor(247, 248, 250);
  doc.setDrawColor(218, 224, 232);
  doc.roundedRect(boxX, boxY, 78, boxHeight, 2, 2, 'FD');

  let sy = boxY + 7;
  summaryLines.forEach((line) => {
    doc.setFont('helvetica', line.bold ? 'bold' : 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 84, 103);
    doc.text(line.label, boxX + 5, sy);
    doc.setTextColor(...(line.color ?? [16, 24, 40]));
    doc.text(line.value, boxX + 73, sy, { align: 'right' });
    sy += 6.5;
  });

  doc.setDrawColor(...colors.fill);
  doc.line(boxX + 5, sy - 3, boxX + 73, sy - 3);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...colors.fill);
  doc.text('Balance Due', boxX + 5, sy + 2.5);
  doc.text(formatRsPdf(balance), boxX + 73, sy + 2.5, { align: 'right' });

  // Left-side payment details / notes / terms
  let leftFooterY = Math.min(lastY + 12, 235);
  if (template?.paymentDetails) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(16, 24, 40);
    doc.text('Payment Details', 14, leftFooterY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 84, 103);
    const wrapped = doc.splitTextToSize(template.paymentDetails, 92);
    doc.text(wrapped, 14, leftFooterY + 4.5);
    leftFooterY += 6 + wrapped.length * 4;
  }

  const notesText = bill.notes || effectiveTemplate?.termsText || '';
  if (notesText) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(16, 24, 40);
    doc.text('Terms & Notes', 14, leftFooterY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 84, 103);
    const wrapped = doc.splitTextToSize(notesText, 92);
    doc.text(wrapped, 14, leftFooterY + 4.5);
  }

  // Payment history
  const belowBoxesY = Math.max(boxY + boxHeight + 8, leftFooterY + 16);
  let afterPaymentsY = belowBoxesY;
  if (bill.payments.length > 0 && belowBoxesY < 260) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(16, 24, 40);
    doc.text('Payments Recorded', 14, belowBoxesY);
    autoTable(doc, {
      startY: belowBoxesY + 3,
      head: [['Date', 'Method', 'Amount']],
      body: bill.payments.map((p) => [p.date, p.method, formatRsPdf(p.amount)]),
      theme: 'striped',
      headStyles: { fillColor: [27, 127, 59], fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      margin: { left: 14, right: 14 },
    });
    const payEndY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
    if (typeof payEndY === 'number') {
      afterPaymentsY = payEndY + 8;
    }
  }

  // Optional Site Work Proof (Photo & GPS) — only included on A4 PDF when attached
  const siteProofs = bill.siteProofs ?? [];
  if (siteProofs.length > 0) {
    const loadedPhotos = await Promise.all(
      siteProofs.map((p) => loadProofImageForPdf(p.imageUrl))
    );
    const cardH = 35;
    const cardGap = 4;
    const headerH = 8;
    let proofY = afterPaymentsY;

    if (proofY + headerH + cardH > 260) {
      doc.addPage();
      proofY = 18;
    }

    const drawProofHeading = (y: number) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...colors.fill);
      doc.text('SITE WORK PROOF (PHOTO & GPS)', 14, y);
      doc.setDrawColor(218, 224, 232);
      doc.line(14, y + 2, pageWidth - 14, y + 2);
    };

    drawProofHeading(proofY);
    proofY += headerH;

    siteProofs.forEach((proof, idx) => {
      if (proofY + cardH > 260) {
        doc.addPage();
        proofY = 18;
        drawProofHeading(proofY);
        proofY += headerH;
      }

      const cardW = pageWidth - 28;
      doc.setFillColor(247, 248, 250);
      doc.setDrawColor(218, 224, 232);
      doc.roundedRect(14, proofY, cardW, cardH, 1.5, 1.5, 'FD');

      const imgBoxX = 17;
      const imgBoxY = proofY + 3;
      const imgBoxW = 36;
      const imgBoxH = cardH - 6;
      const loaded = loadedPhotos[idx];
      if (loaded) {
        const ratio = Math.min(imgBoxW / loaded.width, imgBoxH / loaded.height);
        const drawW = loaded.width * ratio;
        const drawH = loaded.height * ratio;
        const dx = imgBoxX + (imgBoxW - drawW) / 2;
        const dy = imgBoxY + (imgBoxH - drawH) / 2;
        doc.addImage(loaded.dataUrl, loaded.format, dx, dy, drawW, drawH);
      } else {
        doc.setFillColor(235, 239, 245);
        doc.rect(imgBoxX, imgBoxY, imgBoxW, imgBoxH, 'F');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(102, 112, 133);
        doc.text('Photo unavailable', imgBoxX + imgBoxW / 2, imgBoxY + imgBoxH / 2 + 1, {
          align: 'center',
        });
      }

      const textX = imgBoxX + imgBoxW + 5;
      const maxTextW = cardW - (imgBoxW + 14);
      let lineY = proofY + 7;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(16, 24, 40);
      const capturedText = safePdfText(proof.capturedAt, '');
      doc.text(
        capturedText ? `Photo ${idx + 1}  |  ${capturedText}` : `Photo ${idx + 1}`,
        textX,
        lineY
      );
      lineY += 5;

      const cleanPlace = (proof.placeName || '').trim();
      if (cleanPlace) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.4);
        doc.setTextColor(...colors.fill);
        const placeLines = doc.splitTextToSize(`Place: ${cleanPlace}`, maxTextW).slice(0, 1);
        doc.text(placeLines, textX, lineY);
        lineY += 4.6;
      }

      const hasCoords =
        typeof proof.latitude === 'number' &&
        Number.isFinite(proof.latitude) &&
        typeof proof.longitude === 'number' &&
        Number.isFinite(proof.longitude);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      if (hasCoords) {
        const latStr = proof.latitude!.toFixed(6);
        const lngStr = proof.longitude!.toFixed(6);
        const altStr =
          typeof proof.altitude === 'number' && Number.isFinite(proof.altitude)
            ? `${Math.round(proof.altitude)} m`
            : '-';
        const accStr =
          typeof proof.accuracy === 'number' && Number.isFinite(proof.accuracy)
            ? `  (+/-${Math.round(proof.accuracy)} m)`
            : '';
        doc.setTextColor(71, 84, 103);
        doc.text(`Lat: ${latStr}   Lng: ${lngStr}   Alt: ${altStr}${accStr}`, textX, lineY);
        lineY += 4.6;
      } else {
        doc.setTextColor(102, 112, 133);
        doc.text('No GPS coordinates attached', textX, lineY);
        lineY += 4.6;
      }

      const cleanNote = (proof.note || '').trim();
      if (cleanNote) {
        doc.setTextColor(16, 24, 40);
        const noteLines = doc
          .splitTextToSize(`Note: ${cleanNote}`, maxTextW)
          .slice(0, cleanPlace ? 1 : 2);
        doc.text(noteLines, textX, lineY);
        lineY += noteLines.length * 4;
      }

      if (hasCoords) {
        const mapUrl = `https://maps.google.com/?q=${proof.latitude},${proof.longitude}`;
        doc.setTextColor(18, 53, 91);
        doc.textWithLink(
          'Open location on Google Maps',
          textX,
          Math.min(lineY + 0.8, proofY + cardH - 3.2),
          { url: mapUrl }
        );
      }

      proofY += cardH + cardGap;
    });
  }

  // Signature line
  if (template?.showSignature !== false) {
    doc.setDrawColor(148, 163, 184);
    doc.line(pageWidth - 68, 272, pageWidth - 14, 272);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 84, 103);
    doc.text(
      template?.signatureLabel || 'Authorized Signature',
      pageWidth - 41,
      277,
      { align: 'center' }
    );
  }

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(102, 112, 133);
    const pageSuffix = totalPages > 1 ? `  |  Page ${p} of ${totalPages}` : '';
    doc.text(`Status: ${bill.status}  |  Generated by Bill Easierzz${pageSuffix}`, pageWidth / 2, 287, {
      align: 'center',
    });
  }

  const safeNum = bill.number.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Bill-${safeNum}.pdf`);
}

export async function exportProjectSummaryToPdf(
  bill: Bill,
  business: BusinessProfile,
  template?: BillTemplate
): Promise<void> {
  const logo = !template || template.showLogo ? await loadBrandLogo() : null;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const colors = headerThemeRgb(template?.headerTheme);
  const paid = calcBillPaid(bill);
  const balance = calcBillBalance(bill);
  const totalHours = bill.items.reduce((sum, i) => sum + i.netHours, 0);
  const firstDate = bill.items[0]?.date || bill.date;
  const lastDate = bill.items[bill.items.length - 1]?.date || bill.date;

  drawPdfHeader(
    doc,
    logo,
    business,
    'PROJECT SUMMARY',
    [`Bill #: ${bill.number}`, `${firstDate} to ${lastDate}`],
    template
  );

  doc.setTextColor(16, 24, 40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(safePdfText(bill.project, 'Project Summary'), 14, 50);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 84, 103);
  doc.text(
    `Customer: ${safePdfText(bill.customer)}  |  Vehicle: ${safePdfText(bill.vehicle)}`,
    14,
    56.5
  );

  const cards = [
    { label: 'Total Hours', value: formatHours(totalHours) },
    { label: 'Total Billed', value: formatRsPdf(bill.total) },
    { label: 'Paid / Advance', value: formatRsPdf(paid) },
    { label: 'Balance Due', value: formatRsPdf(balance) },
  ];
  const cardW = (pageWidth - 28 - 9) / 4;
  cards.forEach((card, i) => {
    const x = 14 + i * (cardW + 3);
    doc.setFillColor(247, 248, 250);
    doc.setDrawColor(218, 224, 232);
    doc.roundedRect(x, 63, cardW, 20, 2, 2, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 84, 103);
    doc.text(card.label, x + 4, 70);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...colors.fill);
    doc.text(card.value, x + 4, 78);
  });

  autoTable(doc, {
    startY: 92,
    head: [['Date', 'Time / Work Details', 'Break', template?.qtyLabel || 'Net Hrs', template?.rateLabel || 'Rate', 'Amount']],
    body: bill.items.map((item) => [
      safePdfText(item.date),
      safePdfText(item.description || item.timeRange),
      `${item.breakHours} h`,
      formatHours(item.netHours),
      formatRsPdf(item.rate),
      formatRsPdf(item.netHours * item.rate),
    ]),
    theme: 'grid',
    headStyles: { fillColor: colors.fill, fontSize: 9.5 },
    bodyStyles: { fontSize: 9.5 },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 14, right: 14 },
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(102, 112, 133);
  doc.text('Generated by Bill Easierzz', pageWidth / 2, 287, { align: 'center' });

  const safeProj = (bill.project || bill.number).replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Summary-${safeProj}.pdf`);
}

export function exportBillToXlsx(bill: Bill): void {
  const rows = bill.items.map((item) => {
    const [start = '', end = ''] = item.timeRange.split('–').map((s) => s.trim());
    return {
      Date: item.date,
      Customer: bill.customer,
      Project: bill.project,
      Vehicle: bill.vehicle,
      Operator: bill.operator,
      Start: start || item.timeRange,
      End: end || '-',
      Break: `${item.breakHours} h`,
      'Net Hrs': item.netHours,
      'Rate (₹)': item.rate,
      'Amount (₹)': Math.round(item.netHours * item.rate),
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, bill.number);
  XLSX.writeFile(workbook, `Bill-${bill.number}.xlsx`);
}

export function exportDataAsJson(data: unknown, filename = 'bill-easierzz-backup.json'): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
