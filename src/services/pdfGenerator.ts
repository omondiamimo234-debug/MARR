import { jsPDF } from 'jspdf';
import {
  type BookValidationReport,
  type ChurchBook,
  COPY_LABELS,
  COVER_IMAGE_PATH,
  DRAFT_WATERMARK,
  INTERNAL_WORKING_COPY_LABEL,
  type MarriageRecord,
  TOTAL_SLOTS,
} from '../types/marriage';
import {
  formatDisplayDate,
  formatDisplaySerial,
  getDynamicRecordPageRange,
  getDynamicRecordStartPage,
  getTotalBookPages,
  isDisallowedGpkReference,
} from '../utils/records';

function getSafeInternalPrintRef(book: ChurchBook): string {
  const ref = (book.internalPrintRef ?? '').trim();
  if (!ref || isDisallowedGpkReference(ref)) return '';
  return ref;
}

const PAGE_W = 210; // A4 portrait width mm
const PAGE_H = 297; // A4 portrait height mm
const MARGIN = 14;
const CONTENT_W = PAGE_W - MARGIN * 2; // 182mm

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function getImageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' {
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) {
    return 'JPEG';
  }
  if (dataUrl.startsWith('data:image/webp')) {
    return 'WEBP';
  }
  return 'PNG';
}

function truncateToFit(pdf: jsPDF, text: string, maxWidth: number): string {
  const clean = (text ?? '').trim();
  if (!clean) return '';
  if (pdf.getTextWidth(clean) <= maxWidth) return clean;
  let cut = clean;
  while (cut.length > 1 && pdf.getTextWidth(`${cut}...`) > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}...`;
}

function getStatusBannerText(book: ChurchBook): { isDraft: boolean; text: string } {
  const isDraft = book.documentStatus !== 'internal_working_copy';
  return {
    isDraft,
    text: isDraft ? DRAFT_WATERMARK : INTERNAL_WORKING_COPY_LABEL,
  };
}

function drawWatermark(pdf: jsPDF, isDraft: boolean) {
  if (!isDraft) return;
  pdf.saveGraphicsState();
  // Light muted burgundy diagonal watermark for unofficial draft mode
  pdf.setTextColor(232, 212, 215);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(17);
  pdf.text(DRAFT_WATERMARK, PAGE_W / 2, PAGE_H / 2 + 8, {
    align: 'center',
    angle: 35,
  });
  pdf.setFontSize(10);
  pdf.text('FOR DRAFT REVIEW & LAYOUT COMPARISON ONLY', PAGE_W / 2, PAGE_H / 2 + 22, {
    align: 'center',
    angle: 35,
  });
  pdf.restoreGraphicsState();
}

function drawPageFooter(
  pdf: jsPDF,
  book: ChurchBook,
  pageNumber: number,
  totalPages: number,
  showPageNumber: boolean,
) {
  const { isDraft, text } = getStatusBannerText(book);
  const y = PAGE_H - 9;
  pdf.setDrawColor(190, 182, 172);
  pdf.setLineWidth(0.25);
  pdf.line(MARGIN, y - 4, PAGE_W - MARGIN, y - 4);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(6.2);
  if (isDraft) {
    pdf.setTextColor(127, 23, 40);
  } else {
    pdf.setTextColor(87, 83, 78);
  }
  pdf.text(text, MARGIN, y);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(6.6);
  pdf.setTextColor(80, 74, 70);
  const printRef = getSafeInternalPrintRef(book);
  const mid = truncateToFit(
    pdf,
    [book.bookReference, book.churchName, printRef ? `Ref: ${printRef}` : '']
      .filter(Boolean)
      .join(' · '),
    showPageNumber ? 66 : 82,
  );
  pdf.text(mid, showPageNumber ? PAGE_W / 2 + 16 : PAGE_W - MARGIN, y, {
    align: showPageNumber ? 'center' : 'right',
  });

  if (showPageNumber) {
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Page ${pageNumber} of ${totalPages}`, PAGE_W - MARGIN, y, {
      align: 'right',
    });
  }
}

function drawCoverPage(
  pdf: jsPDF,
  book: ChurchBook,
  coverDataUrl: string | null,
  logoDataUrl: string | null,
) {
  // Deep burgundy leather canvas background
  pdf.setFillColor(76, 7, 18);
  pdf.rect(0, 0, PAGE_W, PAGE_H, 'F');

  const hasChurchOverlay = Boolean(
    logoDataUrl || book.churchName.trim() || book.denomination.trim() || book.town.trim() || book.county.trim(),
  );

  if (coverDataUrl) {
    try {
      const fmt = getImageFormat(coverDataUrl);
      // Preserve exact natural aspect ratio of attached cover image (1224 x 1285)
      const imgW = PAGE_W - 12; // subtle margin inside burgundy canvas
      const imgH = imgW * (1285 / 1224);
      const imgX = (PAGE_W - imgW) / 2;
      const imgY = hasChurchOverlay ? 18 : (PAGE_H - imgH) / 2;
      pdf.addImage(coverDataUrl, fmt, imgX, imgY, imgW, imgH, undefined, 'FAST');
    } catch {
      drawFallbackCoverTypography(pdf);
    }
  } else {
    drawFallbackCoverTypography(pdf);
  }

  // Clean burgundy cover surface — no decorative borders, flowers, or patterns

  // Lower third panel for optional cover-only church logo & church identity (only if entered)
  if (hasChurchOverlay) {
    const boxY = 216;
    const boxH = 54;
    pdf.setFillColor(56, 7, 15);
    pdf.rect(26, boxY, PAGE_W - 52, boxH, 'F');
    pdf.setDrawColor(212, 175, 55);
    pdf.setLineWidth(0.35);
    pdf.rect(26, boxY, PAGE_W - 52, boxH);

    let cursorY = boxY + 9;
    if (logoDataUrl) {
      try {
        const fmt = getImageFormat(logoDataUrl);
        pdf.addImage(logoDataUrl, fmt, PAGE_W / 2 - 11, cursorY - 3, 22, 22, undefined, 'FAST');
        cursorY += 23;
      } catch {
        // Ignore broken logo image
      }
    }

    if (book.churchName.trim()) {
      pdf.setFont('times', 'bold');
      pdf.setFontSize(13);
      pdf.setTextColor(246, 226, 162);
      pdf.text(
        truncateToFit(pdf, book.churchName.toUpperCase(), PAGE_W - 64),
        PAGE_W / 2,
        cursorY + 3,
        { align: 'center' },
      );
      cursorY += 7;
    }

    if (book.denomination.trim()) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.5);
      pdf.setTextColor(235, 220, 195);
      pdf.text(
        truncateToFit(pdf, book.denomination, PAGE_W - 64),
        PAGE_W / 2,
        cursorY + 2,
        { align: 'center' },
      );
      cursorY += 6;
    }

    const locationLine = [book.town, book.county ? `${book.county} County` : '']
      .filter(Boolean)
      .join(', ');
    if (locationLine) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(220, 204, 180);
      pdf.text(locationLine, PAGE_W / 2, cursorY + 2, { align: 'center' });
    }

    if (book.bookReference.trim()) {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7.5);
      pdf.setTextColor(212, 175, 55);
      pdf.text(
        `50 ENTRIES · TRIPLICATE · REF: ${book.bookReference}`,
        PAGE_W / 2,
        boxY + boxH - 5,
        { align: 'center' },
      );
    }
  }
}

function drawFallbackCoverTypography(pdf: jsPDF) {
  pdf.setTextColor(218, 178, 66);
  pdf.setFont('times', 'bold');
  pdf.setFontSize(34);
  pdf.text('CERTIFICATE', PAGE_W / 2, 108, { align: 'center' });
  pdf.text('OF', PAGE_W / 2, 128, { align: 'center' });
  pdf.text('MARRIAGE', PAGE_W / 2, 148, { align: 'center' });
}

function drawIdentificationPage(
  pdf: jsPDF,
  book: ChurchBook,
  records: MarriageRecord[],
  totalBookPages: number,
) {
  const { isDraft, text: statusText } = getStatusBannerText(book);
  pdf.addPage();
  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, PAGE_W, PAGE_H, 'F');
  drawWatermark(pdf, isDraft);

  // Outer institutional double frame
  pdf.setDrawColor(102, 16, 30);
  pdf.setLineWidth(0.6);
  pdf.rect(MARGIN, MARGIN, CONTENT_W, PAGE_H - MARGIN * 2 - 6);
  pdf.setLineWidth(0.2);
  pdf.rect(MARGIN + 1.8, MARGIN + 1.8, CONTENT_W - 3.6, PAGE_H - MARGIN * 2 - 9.6);

  let y = 34;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.setTextColor(127, 23, 40);
  pdf.text('BOOK IDENTIFICATION & REGISTER PARTICULARS', PAGE_W / 2, y, {
    align: 'center',
  });

  y += 12;
  pdf.setFont('times', 'bold');
  pdf.setFontSize(22);
  pdf.setTextColor(28, 25, 23);
  pdf.text('CHRISTIAN MARRIAGE REGISTER', PAGE_W / 2, y, { align: 'center' });

  y += 7;
  pdf.setFont('times', 'italic');
  pdf.setFontSize(12);
  pdf.setTextColor(87, 83, 78);
  pdf.text(
    book.recordTemplate === 'church_only'
      ? '50-Entry Triplicate Parish Book · Church-Only Marriage Record'
      : '50-Entry Triplicate Draft Book · Reference Structure: Kenya Form MH7',
    PAGE_W / 2,
    y,
    { align: 'center' },
  );

  y += 7;
  pdf.setDrawColor(184, 147, 58);
  pdf.setLineWidth(0.4);
  pdf.line(PAGE_W / 2 - 35, y, PAGE_W / 2 + 35, y);

  // Status Notice box
  y += 12;
  pdf.setFillColor(isDraft ? 250 : 248, isDraft ? 244 : 247, isDraft ? 245 : 244);
  pdf.setDrawColor(isDraft ? 127 : 199, isDraft ? 23 : 191, isDraft ? 40 : 180);
  pdf.setLineWidth(0.35);
  pdf.rect(MARGIN + 10, y, CONTENT_W - 20, 28, 'FD');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.2);
  if (isDraft) {
    pdf.setTextColor(127, 23, 40);
  } else {
    pdf.setTextColor(70, 65, 60);
  }
  pdf.text(statusText, PAGE_W / 2, y + 8, { align: 'center' });
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.6);
  pdf.setTextColor(50, 44, 42);
  const disclaimer = isDraft
    ? 'This generated document is strictly an unofficial digital drafting tool for church administrative preparation and layout study. It is NOT an official Registrar-issued marriage book, bears no government seal, stamp, coat of arms, or statutory serial number, and MUST NOT be used for legal marriage registration without prior approval from the Office of the Registrar of Marriages.'
    : 'Prepared for internal church administrative working reference and record verification only. This document is NOT a Registrar-issued marriage book, bears no government seal, stamp, coat of arms, or statutory serial number, and is NOT valid for legal marriage registration.';
  pdf.text(pdf.splitTextToSize(disclaimer, CONTENT_W - 32), PAGE_W / 2, y + 14.5, {
    align: 'center',
  });

  // Details Table
  y += 38;
  const firstSerial = records[0]?.serialNumber || '';
  const lastSerial = records[records.length - 1]?.serialNumber || '';
  const serialRange =
    firstSerial || lastSerial
      ? `${formatDisplaySerial(firstSerial)}  to  ${formatDisplaySerial(lastSerial || firstSerial)}`
      : '— Not Yet Assigned —';

  const rows: [string, string][] = [
    ['Church Name', book.churchName || '— Not Specified —'],
    ['Denomination / Body', book.denomination || '— Not Specified —'],
    ['Physical Address', book.address || '— Not Specified —'],
    ['Postal Address', book.postalAddress || '— Not Specified —'],
    ['Town / City', book.town || '— Not Specified —'],
    ['Sub-County', book.subCounty || '— Not Specified —'],
    ['County (Republic of Kenya)', book.county || '— Not Specified —'],
    ['Authorised Marriage Officer', book.officerName || '— Not Specified —'],
    ['Officer Title / Role', book.officerTitle || '— Not Specified —'],
    ['Officer Registration / Ref', book.officerRegRef || '— None —'],
    ['Contact Telephone / Email', [book.officerPhone, book.officerEmail].filter(Boolean).join(' · ') || '— Not Specified —'],
    ['Internal Book Reference', book.bookReference || '— Optional —'],
    ...(getSafeInternalPrintRef(book)
      ? ([['Internal Filing / Printing Ref', getSafeInternalPrintRef(book)]] as [string, string][])
      : []),
    ['Serial Number Range', serialRange],
    ['Book Structure', '50 entries × 3 copies (Original, Duplicate, Triplicate) = 150 record pages'],
    [
      'Total PDF Pages',
      book.showIndexInBook
        ? `${totalBookPages} pages (Cover, Identification, 2-page Index, 150 Record Copies)`
        : `${totalBookPages} pages (Cover, Identification, 150 Record Copies — Index omitted)`,
    ],
  ];

  const rowH = 9.5;
  const labelW = 62;
  const tableX = MARGIN + 10;
  const tableW = CONTENT_W - 20;

  for (let i = 0; i < rows.length; i += 1) {
    const [label, val] = rows[i];
    pdf.setFillColor(i % 2 === 0 ? 250 : 255, i % 2 === 0 ? 248 : 255, i % 2 === 0 ? 244 : 255);
    pdf.rect(tableX, y, tableW, rowH, 'F');
    pdf.setDrawColor(214, 208, 196);
    pdf.setLineWidth(0.25);
    pdf.rect(tableX, y, labelW, rowH);
    pdf.rect(tableX + labelW, y, tableW - labelW, rowH);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(70, 65, 60);
    pdf.text(label, tableX + 3.5, y + 6.1);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(28, 25, 23);
    pdf.text(truncateToFit(pdf, val, tableW - labelW - 6), tableX + labelW + 3.5, y + 6.1);
    y += rowH;
  }

  // Blank verification block (no fabricated signatures/seals)
  y += 16;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.setTextColor(28, 25, 23);
  pdf.text('OFFICER CHECK & ACKNOWLEDGEMENT (BLANK FOR MANUAL REVIEW)', tableX, y);
  y += 14;
  pdf.setDrawColor(120, 113, 108);
  pdf.setLineWidth(0.3);
  pdf.line(tableX, y, tableX + 78, y);
  pdf.line(tableX + 94, y, tableX + tableW, y);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.2);
  pdf.setTextColor(100, 94, 88);
  pdf.text('Marriage Officer Signature (Blank)', tableX, y + 4.5);
  pdf.text('Date Reviewed (DD / MM / YYYY)', tableX + 94, y + 4.5);

  drawPageFooter(pdf, book, 2, totalBookPages, book.showPageNumbers);
}

function drawIndexPage(
  pdf: jsPDF,
  book: ChurchBook,
  records: MarriageRecord[],
  startSlot: number,
  endSlot: number,
  pageNumber: number,
  totalBookPages: number,
) {
  const { isDraft } = getStatusBannerText(book);
  pdf.addPage();
  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, PAGE_W, PAGE_H, 'F');
  drawWatermark(pdf, isDraft);

  let y = 20;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(127, 23, 40);
  pdf.text('TABLE OF CONTENTS · MARRIAGE REGISTER INDEX', MARGIN, y);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setTextColor(87, 83, 78);
  pdf.text(`Entries ${String(startSlot).padStart(2, '0')} – ${String(endSlot).padStart(2, '0')} of ${TOTAL_SLOTS}`, PAGE_W - MARGIN, y, {
    align: 'right',
  });

  y += 7;
  pdf.setFont('times', 'bold');
  pdf.setFontSize(16);
  pdf.setTextColor(28, 25, 23);
  pdf.text(book.churchName || 'Christian Marriage Register (Draft)', MARGIN, y);

  y += 6;
  const cols = [
    { key: 'slot', label: 'No.', w: 10, align: 'center' as const },
    { key: 'serial', label: 'Draft Serial', w: 26, align: 'left' as const },
    { key: 'date', label: 'Marriage Date', w: 24, align: 'left' as const },
    { key: 'groom', label: "Bridegroom's Name", w: 45, align: 'left' as const },
    { key: 'bride', label: "Bride's Name", w: 45, align: 'left' as const },
    { key: 'status', label: 'Status', w: 17, align: 'center' as const },
    { key: 'pages', label: 'Pages', w: 15, align: 'center' as const },
  ];

  // Header row
  const headerH = 8;
  let x = MARGIN;
  pdf.setFillColor(77, 10, 21);
  pdf.rect(MARGIN, y, CONTENT_W, headerH, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7);
  pdf.setTextColor(255, 255, 255);
  for (const col of cols) {
    const tx = col.align === 'center' ? x + col.w / 2 : x + 2;
    pdf.text(col.label, tx, y + 5.2, { align: col.align === 'center' ? 'center' : 'left' });
    x += col.w;
  }
  y += headerH;

  const rowH = 9.2;
  for (let slot = startSlot; slot <= endSlot; slot += 1) {
    const rec = records[slot - 1];
    const isAlt = (slot - startSlot) % 2 === 1;
    if (isAlt) {
      pdf.setFillColor(248, 246, 242);
      pdf.rect(MARGIN, y, CONTENT_W, rowH, 'F');
    }
    pdf.setDrawColor(214, 208, 196);
    pdf.setLineWidth(0.2);

    x = MARGIN;
    const vals = [
      String(slot).padStart(2, '0'),
      rec?.serialNumber || '—',
      rec?.dateOfMarriage || '—',
      rec?.groomFullName || '',
      rec?.brideFullName || '',
      rec?.status ? rec.status.toUpperCase() : 'EMPTY',
      getDynamicRecordPageRange(slot, book.showIndexInBook),
    ];

    pdf.setFontSize(7);
    for (let c = 0; c < cols.length; c += 1) {
      const col = cols[c];
      pdf.rect(x, y, col.w, rowH);
      if (c === 0 || c === 1 || c === 6) {
        pdf.setFont('courier', 'normal');
      } else if (c === 5) {
        pdf.setFont('helvetica', 'bold');
      } else {
        pdf.setFont('helvetica', 'normal');
      }

      if (c === 5) {
        if (vals[c] === 'COMPLETE') pdf.setTextColor(22, 101, 52);
        else if (vals[c] === 'DRAFT') pdf.setTextColor(146, 64, 14);
        else pdf.setTextColor(140, 134, 128);
      } else {
        pdf.setTextColor(28, 25, 23);
      }

      const text = truncateToFit(pdf, vals[c], col.w - 3.5);
      const tx = col.align === 'center' ? x + col.w / 2 : x + 2;
      pdf.text(text, tx, y + 5.8, { align: col.align === 'center' ? 'center' : 'left' });
      x += col.w;
    }
    y += rowH;
  }

  drawPageFooter(pdf, book, pageNumber, totalBookPages, book.showPageNumbers);
}

function drawFormCell(
  pdf: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  labelInline = true,
) {
  pdf.setDrawColor(40, 36, 34);
  pdf.setLineWidth(0.28);
  pdf.rect(x, y, w, h);

  pdf.setFont('times', 'bold');
  pdf.setFontSize(7.8);
  pdf.setTextColor(28, 25, 23);

  if (labelInline) {
    pdf.text(label, x + 2, y + 4.9);
    const labelW = pdf.getTextWidth(label) + 3;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.2);
    pdf.setTextColor(15, 23, 42);
    const fitVal = truncateToFit(pdf, value, Math.max(8, w - labelW - 2.5));
    pdf.text(fitVal, x + labelW, y + 4.9);
  } else {
    pdf.text(label, x + 2, y + 3.8);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.2);
    pdf.setTextColor(15, 23, 42);
    pdf.text(truncateToFit(pdf, value, w - 4), x + 2, y + 8.3);
  }
}

function drawMA1CopyPage(
  pdf: jsPDF,
  book: ChurchBook,
  record: MarriageRecord,
  _copyIndex: number, // 0, 1, 2
  pageNumber: number,
  totalPages: number,
) {
  if (pageNumber > 1) {
    pdf.addPage();
  }
  const { isDraft } = getStatusBannerText(book);

  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, PAGE_W, PAGE_H, 'F');
  drawWatermark(pdf, isDraft);

  // Form MH7 Top Header
  const topY = 19;
  pdf.setFont('times', 'bold');
  pdf.setFontSize(10.5);
  pdf.setTextColor(28, 25, 23);
  pdf.text('FORM MH7', MARGIN, topY);

  pdf.setFont('times', 'bold');
  pdf.setFontSize(9.5);
  pdf.text('r. 6(1)', PAGE_W - MARGIN, topY, { align: 'right' });

  pdf.setFont('courier', 'bold');
  pdf.setFontSize(14);
  pdf.setTextColor(28, 25, 23);
  pdf.text(formatDisplaySerial(record.serialNumber), PAGE_W - MARGIN, topY + 12, {
    align: 'right',
  });

  // Centered Headings (no fabricated coat of arms)
  pdf.setFont('times', 'normal');
  pdf.setFontSize(11.5);
  pdf.text('REPUBLIC OF KENYA', PAGE_W / 2, topY + 2.5, { align: 'center' });
  pdf.text('THE MARRIAGE ACT, 2014', PAGE_W / 2, topY + 11.5, { align: 'center' });

  pdf.setFont('times', 'bold');
  pdf.setFontSize(15);
  pdf.text('CERTIFICATE OF MARRIAGE', PAGE_W / 2, topY + 19, { align: 'center' });

  // Solemnised sentence (Form MH7 exact wording)
  let y = topY + 27;
  const placeText = record.placeOfMarriage || book.churchName || '............................';
  const subCountyText = record.subCounty || book.subCounty || '..................';
  const countyText = record.county || book.county || '..................';

  pdf.setFont('times', 'bold');
  pdf.setFontSize(8.8);
  pdf.setTextColor(28, 25, 23);
  const lineSummary = `Marriage solemnised at ${placeText} in ${subCountyText} Sub-county, ${countyText} County in the Republic of Kenya.`;
  pdf.text(truncateToFit(pdf, lineSummary, CONTENT_W), PAGE_W / 2, y, {
    align: 'center',
  });

  // Main Table (left 5.5mm margin exclusively for vertical "Groom's Parents" / "Bride's Parents")
  y += 3.5;
  const railW = 5.5;
  const tX = MARGIN + railW;
  const tW = CONTENT_W - railW; // 176.5mm
  const halfW = tW / 2;
  const quarterW = halfW / 2;

  pdf.setDrawColor(40, 36, 34);
  pdf.setLineWidth(0.28);

  // Row 1: Date of marriage | Marriage Entry No:
  const r1H = 9;
  drawFormCell(
    pdf,
    tX,
    y,
    halfW,
    r1H,
    'Date of marriage. ',
    formatDisplayDate(record.dateOfMarriage),
  );
  drawFormCell(
    pdf,
    tX + halfW,
    y,
    halfW,
    r1H,
    'Marriage Entry No: ',
    record.marriageEntryNo,
  );
  y += r1H;

  // Helper to draw Groom or Bride section identically to Form MH7
  const drawPartySection = (
    nameLabel: string,
    nameVal: string,
    ageVal: string,
    maritalVal: string,
    residenceVal: string,
    countyVal: string,
    subCountyVal: string,
    occVal: string,
    fatherName: string,
    fatherOcc: string,
    fatherRes: string,
    motherName: string,
    motherOcc: string,
    motherRes: string,
    parentRailLabel: string,
  ) => {
    // Tall Name cell (left) + Split Age/Marital (top-right) & blank sub-row (bottom-right)
    const splitTotalH = 20;
    const splitTopH = 12.5;
    const splitBotH = splitTotalH - splitTopH;

    pdf.setDrawColor(40, 36, 34);
    pdf.setLineWidth(0.28);
    pdf.rect(tX, y, halfW, splitTotalH);
    pdf.setFont('times', 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(28, 25, 23);
    pdf.text(nameLabel, tX + 2, y + 4.3);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(15, 23, 42);
    pdf.text(truncateToFit(pdf, nameVal.toUpperCase(), halfW - 4), tX + 2, y + 10.5);

    drawFormCell(pdf, tX + halfW, y, quarterW, splitTopH, 'Age:', ageVal, false);
    drawFormCell(pdf, tX + halfW + quarterW, y, quarterW, splitTopH, 'Marital status:', maritalVal.toUpperCase(), false);
    // Blank sub-row box on bottom-right matching Form MH7
    pdf.rect(tX + halfW, y + splitTopH, quarterW, splitBotH);
    pdf.rect(tX + halfW + quarterW, y + splitTopH, quarterW, splitBotH);
    y += splitTotalH;

    // Residence | County | Sub-county
    const resH = 13;
    drawFormCell(pdf, tX, y, halfW, resH, 'Residence at the time of marriage:', residenceVal, false);
    drawFormCell(pdf, tX + halfW, y, quarterW, resH, 'County:', countyVal.toUpperCase(), false);
    drawFormCell(pdf, tX + halfW + quarterW, y, quarterW, resH, 'Sub-county:', subCountyVal.toUpperCase(), false);
    y += resH;

    // Occupation full width
    const occH = 9;
    drawFormCell(pdf, tX, y, tW, occH, 'Occupation: ', occVal.toUpperCase(), true);
    y += occH;

    // 3 Parent rows with rotated label in left margin ONLY
    const parentStartY = y;
    const pRowH = 9;
    drawFormCell(pdf, tX, y, halfW, pRowH, "Father's name: ", fatherName.toUpperCase(), true);
    drawFormCell(pdf, tX + halfW, y, halfW, pRowH, "Mother's name: ", motherName.toUpperCase(), true);
    y += pRowH;

    drawFormCell(pdf, tX, y, halfW, pRowH, 'Occupation: ', fatherOcc.toUpperCase(), true);
    drawFormCell(pdf, tX + halfW, y, halfW, pRowH, 'Occupation: ', motherOcc.toUpperCase(), true);
    y += pRowH;

    drawFormCell(pdf, tX, y, halfW, pRowH, 'Residence: ', fatherRes.toUpperCase(), true);
    drawFormCell(pdf, tX + halfW, y, halfW, pRowH, 'Residence: ', motherRes.toUpperCase(), true);
    y += pRowH;

    const parentBlockH = y - parentStartY;
    pdf.setFont('times', 'bold');
    pdf.setFontSize(7.2);
    pdf.setTextColor(28, 25, 23);
    pdf.text(parentRailLabel, MARGIN + 3.5, parentStartY + parentBlockH / 2, {
      align: 'center',
      angle: 90,
    });

    // Strong horizontal divider line
    pdf.setDrawColor(40, 36, 34);
    pdf.setLineWidth(0.5);
    pdf.line(tX, y, tX + tW, y);
  };

  drawPartySection(
    "Bridegroom's name:",
    record.groomFullName,
    record.groomAge,
    record.groomMaritalStatus,
    record.groomResidence,
    record.groomCounty,
    record.groomSubCounty,
    record.groomOccupation,
    record.groomFatherName,
    record.groomFatherOccupation,
    record.groomFatherResidence,
    record.groomMotherName,
    record.groomMotherOccupation,
    record.groomMotherResidence,
    "Groom's Parents",
  );

  drawPartySection(
    "Bride's name:",
    record.brideFullName,
    record.brideAge,
    record.brideMaritalStatus,
    record.brideResidence,
    record.brideCounty,
    record.brideSubCounty,
    record.brideOccupation,
    record.brideFatherName,
    record.brideFatherOccupation,
    record.brideFatherResidence,
    record.brideMotherName,
    record.brideMotherOccupation,
    record.brideMotherResidence,
    "Bride's Parents",
  );

  // Lower Solemnization Box attached directly beneath Bride's Parents
  const boxH = 48;
  pdf.setDrawColor(40, 36, 34);
  pdf.setLineWidth(0.32);
  pdf.rect(tX, y, tW, boxH);

  let sy = y + 9;
  pdf.setFont('times', 'bold');
  pdf.setFontSize(8.2);
  pdf.setTextColor(28, 25, 23);
  pdf.text('Married in the', tX + 3, sy);

  pdf.setDrawColor(90, 84, 78);
  pdf.setLineWidth(0.2);
  pdf.line(tX + 23, sy + 0.9, tX + 76, sy + 0.9);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.8);
  pdf.text(
    truncateToFit(pdf, (record.marriedIn || record.placeOfMarriage || book.churchName).toUpperCase(), 51),
    tX + 24,
    sy - 0.5,
  );

  pdf.setFont('times', 'bold');
  pdf.setFontSize(8);
  pdf.text("By Registrar's Certificate/Special License No.", tX + 78, sy);
  pdf.line(tX + 137, sy + 0.9, tX + tW - 3, sy + 0.9);
  pdf.setFont('courier', 'normal');
  pdf.setFontSize(7.8);
  pdf.text(truncateToFit(pdf, record.licenseNo, 34), tX + 138, sy - 0.5);

  sy += 10.5;
  pdf.setFont('times', 'bold');
  pdf.setFontSize(8.2);
  pdf.text('by', tX + 82, sy);
  pdf.line(tX + 88, sy + 0.9, tX + tW - 5, sy + 0.9);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.2);
  pdf.text(
    truncateToFit(pdf, (record.officerName || book.officerName).toUpperCase(), 80),
    tX + 90,
    sy - 0.5,
  );

  // Bracketed solemnized between / in the presence of
  sy += 10;
  pdf.setFont('times', 'bold');
  pdf.setFontSize(7.8);
  pdf.text('This marriage was', tX + 3, sy + 1);
  pdf.text('solemnized', tX + 3, sy + 5);
  pdf.text('between', tX + 3, sy + 9);

  // Left square bracket pair
  pdf.setDrawColor(40, 36, 34);
  pdf.setLineWidth(0.4);
  const lbX = tX + 27;
  const lbEnd = tX + 86;
  pdf.line(lbX, sy - 2, lbX + 1.8, sy - 2);
  pdf.line(lbX, sy - 2, lbX, sy + 12.5);
  pdf.line(lbX, sy + 12.5, lbX + 1.8, sy + 12.5);

  pdf.line(lbEnd, sy - 2, lbEnd - 1.8, sy - 2);
  pdf.line(lbEnd, sy - 2, lbEnd, sy + 12.5);
  pdf.line(lbEnd, sy + 12.5, lbEnd - 1.8, sy + 12.5);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setDrawColor(100, 94, 88);
  pdf.setLineWidth(0.2);
  pdf.text(truncateToFit(pdf, record.groomFullName.toUpperCase(), 54), lbX + 3, sy + 1.5);
  pdf.line(lbX + 2.5, sy + 2.8, lbEnd - 2.5, sy + 2.8);
  pdf.text(truncateToFit(pdf, record.brideFullName.toUpperCase(), 54), lbX + 3, sy + 9.5);
  pdf.line(lbX + 2.5, sy + 10.8, lbEnd - 2.5, sy + 10.8);

  pdf.setFont('times', 'bold');
  pdf.setFontSize(7.8);
  pdf.text('(in the', tX + 93, sy + 1);
  pdf.text('presence', tX + 91.5, sy + 5);
  pdf.text('of)', tX + 95.5, sy + 9);

  // Right square bracket pair
  pdf.setDrawColor(40, 36, 34);
  pdf.setLineWidth(0.4);
  const rbX = tX + 107;
  const rbEnd = tX + tW - 4;
  pdf.line(rbX, sy - 2, rbX + 1.8, sy - 2);
  pdf.line(rbX, sy - 2, rbX, sy + 12.5);
  pdf.line(rbX, sy + 12.5, rbX + 1.8, sy + 12.5);

  pdf.line(rbEnd, sy - 2, rbEnd - 1.8, sy - 2);
  pdf.line(rbEnd, sy - 2, rbEnd, sy + 12.5);
  pdf.line(rbEnd, sy + 12.5, rbEnd - 1.8, sy + 12.5);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setDrawColor(100, 94, 88);
  pdf.setLineWidth(0.2);
  pdf.text(truncateToFit(pdf, record.witness1Name.toUpperCase(), 60), rbX + 3, sy + 1.5);
  pdf.line(rbX + 2.5, sy + 2.8, rbEnd - 2.5, sy + 2.8);
  pdf.text(truncateToFit(pdf, record.witness2Name.toUpperCase(), 60), rbX + 3, sy + 9.5);
  pdf.line(rbX + 2.5, sy + 10.8, rbEnd - 2.5, sy + 10.8);

  // Blank Signatures & Dates below table
  y += boxH + 6;
  const sigBoxW = (tW - 5) / 2;
  const sigH = 12.5;
  const sigPairs: [string, string, string, string][] = [
    ["Bridegroom's Signature", record.groomSignatureDate, "Bride's Signature", record.brideSignatureDate],
    ['Witness 1 Signature', record.witness1SignatureDate, 'Witness 2 Signature', record.witness2SignatureDate],
  ];

  for (const [lLabel, lDate, rLabel, rDate] of sigPairs) {
    pdf.setDrawColor(180, 172, 162);
    pdf.setLineWidth(0.22);
    pdf.rect(tX, y, sigBoxW, sigH);
    pdf.rect(tX + sigBoxW + 5, y, sigBoxW, sigH);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(6.5);
    pdf.setTextColor(87, 83, 78);
    pdf.text(lLabel, tX + 2, y + 3.6);
    pdf.text(`Date: ${lDate || '___________'}`, tX + sigBoxW - 2.5, y + 3.6, { align: 'right' });

    pdf.text(rLabel, tX + sigBoxW + 7, y + 3.6);
    pdf.text(`Date: ${rDate || '___________'}`, tX + tW - 2.5, y + 3.6, { align: 'right' });

    pdf.setDrawColor(140, 134, 126);
    pdf.line(tX + 2.5, y + 10, tX + sigBoxW - 2.5, y + 10);
    pdf.line(tX + sigBoxW + 7.5, y + 10, tX + tW - 2.5, y + 10);
    y += sigH + 2.5;
  }

  // Officer signature box
  pdf.setDrawColor(180, 172, 162);
  pdf.setLineWidth(0.22);
  pdf.rect(tX, y, tW, 12.5);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(6.5);
  pdf.setTextColor(87, 83, 78);
  pdf.text(
    `Marriage Officer Signature (${record.officerName || book.officerName || '______________________'})`,
    tX + 2,
    y + 3.6,
  );
  pdf.text(`Date: ${record.officerSignatureDate || '___________'}`, tX + tW - 2.5, y + 3.6, {
    align: 'right',
  });
  pdf.line(tX + 2.5, y + 10, tX + 115, y + 10);

  const churchMeta = [
    book.churchName,
    book.denomination,
    book.address,
    book.postalAddress,
    book.town,
    book.county ? `${book.county} County` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  if (churchMeta) {
    pdf.setFontSize(6.6);
    pdf.setTextColor(87, 83, 78);
    pdf.text(truncateToFit(pdf, `Church: ${churchMeta}`, tW), tX, y + 16.5);
  }

  drawPageFooter(pdf, book, pageNumber, totalPages, false);
}

function drawChurchRecordCopyPage(
  pdf: jsPDF,
  book: ChurchBook,
  record: MarriageRecord,
  copyIndex: number,
  pageNumber: number,
  totalPages: number,
  logoDataUrl: string | null,
) {
  if (pageNumber > 1) {
    pdf.addPage();
  }
  const copyMeta = COPY_LABELS[copyIndex] ?? COPY_LABELS[0];
  const printRef = getSafeInternalPrintRef(book);

  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, PAGE_W, PAGE_H, 'F');

  // Outer burgundy & antique gold parish frame
  pdf.setDrawColor(77, 10, 21);
  pdf.setLineWidth(0.7);
  pdf.rect(MARGIN, MARGIN, CONTENT_W, PAGE_H - MARGIN * 2 - 7);
  pdf.setDrawColor(184, 147, 58);
  pdf.setLineWidth(0.25);
  pdf.rect(MARGIN + 1.8, MARGIN + 1.8, CONTENT_W - 3.6, PAGE_H - MARGIN * 2 - 10.6);

  const innerX = MARGIN + 7;
  const innerW = CONTENT_W - 14;
  let y = MARGIN + 9;

  // Optional uploaded church logo centered above header
  if (logoDataUrl) {
    try {
      const fmt = getImageFormat(logoDataUrl);
      pdf.addImage(logoDataUrl, fmt, PAGE_W / 2 - 8, y, 16, 16, undefined, 'FAST');
      y += 19;
    } catch {
      // Skip invalid logo cleanly
    }
  }

  if (book.denomination.trim()) {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.2);
    pdf.setTextColor(127, 23, 40);
    pdf.text(book.denomination.toUpperCase(), PAGE_W / 2, y + 3, { align: 'center' });
    y += 5.5;
  }

  pdf.setFont('times', 'bold');
  pdf.setFontSize(17);
  pdf.setTextColor(28, 25, 23);
  pdf.text(
    truncateToFit(pdf, book.churchName.trim() || 'Church Parish Marriage Register', innerW),
    PAGE_W / 2,
    y + 5.5,
    { align: 'center' },
  );
  y += 8.5;

  const addressLine = [
    book.address,
    book.postalAddress,
    book.town,
    book.county ? `${book.county} County` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  if (addressLine) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(87, 83, 78);
    pdf.text(truncateToFit(pdf, addressLine, innerW), PAGE_W / 2, y + 2.5, { align: 'center' });
    y += 4.5;
  }

  const contactLine = [book.officerPhone, book.officerEmail].filter(Boolean).join(' · ');
  if (contactLine) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.2);
    pdf.setTextColor(120, 113, 108);
    pdf.text(truncateToFit(pdf, contactLine, innerW), PAGE_W / 2, y + 2, { align: 'center' });
    y += 4;
  }

  y += 2;
  pdf.setDrawColor(184, 147, 58);
  pdf.setLineWidth(0.35);
  pdf.line(PAGE_W / 2 - 26, y, PAGE_W / 2 + 26, y);
  y += 7;

  pdf.setFont('times', 'bold');
  pdf.setFontSize(15);
  pdf.setTextColor(77, 10, 21);
  pdf.text('CHURCH MARRIAGE RECORD', PAGE_W / 2, y, { align: 'center' });
  y += 5;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.2);
  pdf.setTextColor(87, 83, 78);
  pdf.text(
    `INTERNAL PARISH REGISTER  ·  ENTRY ${String(record.slotNumber).padStart(2, '0')} OF ${TOTAL_SLOTS}  ·  ${copyMeta.title} (${copyIndex + 1} OF 3)`,
    PAGE_W / 2,
    y,
    { align: 'center' },
  );
  y += 6;

  // Metadata strip (4 columns)
  const metaH = 12;
  const metaCols = [
    ['REGISTER ENTRY', `${String(record.slotNumber).padStart(2, '0')} / ${TOTAL_SLOTS}`],
    [
      'RECORD REFERENCE',
      record.serialNumber.trim() ? formatDisplaySerial(record.serialNumber) : '—',
    ],
    ['DATE OF MARRIAGE', formatDisplayDate(record.dateOfMarriage) || '—'],
    ['PARISH ENTRY REF', record.marriageEntryNo || '—'],
  ];
  const mcW = innerW / 4;
  pdf.setFillColor(250, 248, 244);
  pdf.setDrawColor(214, 208, 196);
  pdf.setLineWidth(0.25);
  pdf.rect(innerX, y, innerW, metaH, 'FD');
  for (let i = 0; i < metaCols.length; i += 1) {
    const cx = innerX + i * mcW;
    if (i > 0) pdf.line(cx, y, cx, y + metaH);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(5.8);
    pdf.setTextColor(120, 113, 108);
    pdf.text(metaCols[i][0], cx + 2.5, y + 4.1);
    pdf.setFont(i === 2 ? 'helvetica' : 'courier', 'bold');
    pdf.setFontSize(7.6);
    pdf.setTextColor(28, 25, 23);
    pdf.text(truncateToFit(pdf, metaCols[i][1], mcW - 4.5), cx + 2.5, y + 9);
  }
  y += metaH + 5;

  // Two-column spouse particulars
  const gap = 5;
  const colW = (innerW - gap) / 2;

  const drawSpouseCard = (
    x: number,
    startY: number,
    title: string,
    fields: [string, string][],
    fatherText: string,
    motherText: string,
  ): number => {
    let cy = startY;
    pdf.setFillColor(77, 10, 21);
    pdf.rect(x, cy, colW, 7.2, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.4);
    pdf.setTextColor(255, 255, 255);
    pdf.text(title, x + 3, cy + 4.9);
    cy += 7.2;

    const cardStart = cy;
    pdf.setDrawColor(214, 208, 196);
    pdf.setLineWidth(0.22);

    const drawField = (lbl: string, val: string, h = 10.2) => {
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(5.8);
      pdf.setTextColor(120, 113, 108);
      pdf.text(lbl, x + 3, cy + 3.6);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor(28, 25, 23);
      pdf.text(truncateToFit(pdf, val, colW - 6), x + 3, cy + 8.1);
      cy += h;
      pdf.setDrawColor(229, 224, 216);
      pdf.line(x + 2, cy, x + colW - 2, cy);
    };

    for (const [lbl, val] of fields) {
      drawField(lbl, val);
    }

    // Parents subsection
    cy += 2;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(6);
    pdf.setTextColor(127, 23, 40);
    pdf.text('PARENTS / GUARDIANS', x + 3, cy + 3);
    cy += 4.2;
    drawField('FATHER', fatherText, 10.5);
    drawField('MOTHER', motherText, 10.5);

    pdf.setDrawColor(214, 208, 196);
    pdf.rect(x, cardStart, colW, cy - cardStart);
    return cy;
  };

  const gEnd = drawSpouseCard(
    innerX,
    y,
    "BRIDEGROOM'S PARTICULARS",
    [
      ['FULL NAME', record.groomFullName.toUpperCase()],
      ['AGE / MARITAL STATUS', [record.groomAge, record.groomMaritalStatus.toUpperCase()].filter(Boolean).join(' · ')],
      ['OCCUPATION', record.groomOccupation.toUpperCase()],
      ['RESIDENCE', record.groomResidence],
      ['COUNTY / SUB-COUNTY', [record.groomCounty.toUpperCase(), record.groomSubCounty.toUpperCase()].filter(Boolean).join(' · ')],
    ],
    [record.groomFatherName.toUpperCase(), record.groomFatherOccupation, record.groomFatherResidence]
      .filter(Boolean)
      .join(' · '),
    [record.groomMotherName.toUpperCase(), record.groomMotherOccupation, record.groomMotherResidence]
      .filter(Boolean)
      .join(' · '),
  );

  const bEnd = drawSpouseCard(
    innerX + colW + gap,
    y,
    "BRIDE'S PARTICULARS",
    [
      ['FULL NAME', record.brideFullName.toUpperCase()],
      ['AGE / MARITAL STATUS', [record.brideAge, record.brideMaritalStatus.toUpperCase()].filter(Boolean).join(' · ')],
      ['OCCUPATION', record.brideOccupation.toUpperCase()],
      ['RESIDENCE', record.brideResidence],
      ['COUNTY / SUB-COUNTY', [record.brideCounty.toUpperCase(), record.brideSubCounty.toUpperCase()].filter(Boolean).join(' · ')],
    ],
    [record.brideFatherName.toUpperCase(), record.brideFatherOccupation, record.brideFatherResidence]
      .filter(Boolean)
      .join(' · '),
    [record.brideMotherName.toUpperCase(), record.brideMotherOccupation, record.brideMotherResidence]
      .filter(Boolean)
      .join(' · '),
  );

  y = Math.max(gEnd, bEnd) + 5;

  // Ceremony & Witnesses block
  const cerH = 38;
  pdf.setFillColor(250, 248, 244);
  pdf.setDrawColor(214, 208, 196);
  pdf.setLineWidth(0.25);
  pdf.rect(innerX, y, innerW, cerH, 'FD');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(6.8);
  pdf.setTextColor(77, 10, 21);
  pdf.text('CEREMONY & WITNESSES', innerX + 3, y + 5.2);
  pdf.setDrawColor(214, 208, 196);
  pdf.line(innerX + 3, y + 7, innerX + innerW - 3, y + 7);

  const drawInlineCol = (x: number, yy: number, w: number, lbl: string, val: string) => {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(5.7);
    pdf.setTextColor(120, 113, 108);
    pdf.text(lbl, x, yy);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.6);
    pdf.setTextColor(28, 25, 23);
    pdf.text(truncateToFit(pdf, val || '—', w), x, yy + 4.3);
  };

  const t3 = (innerW - 8) / 3;
  drawInlineCol(
    innerX + 3,
    y + 11.2,
    t3 - 2,
    'PLACE OF SOLEMNIZATION',
    record.placeOfMarriage || record.marriedIn || book.churchName,
  );
  drawInlineCol(
    innerX + 3 + t3,
    y + 11.2,
    t3 - 2,
    'LOCATION',
    [record.subCounty || book.subCounty, record.county || book.county].filter(Boolean).join(', '),
  );
  drawInlineCol(
    innerX + 3 + t3 * 2,
    y + 11.2,
    t3 - 2,
    'CHURCH / LICENSE NOTE',
    record.licenseNo,
  );

  const t2 = (innerW - 6) / 2;
  drawInlineCol(
    innerX + 3,
    y + 21.2,
    t2 - 2,
    'WITNESS 1',
    [record.witness1Name.toUpperCase(), record.witness1Particulars].filter(Boolean).join(' · '),
  );
  drawInlineCol(
    innerX + 3 + t2,
    y + 21.2,
    t2 - 2,
    'WITNESS 2',
    [record.witness2Name.toUpperCase(), record.witness2Particulars].filter(Boolean).join(' · '),
  );

  drawInlineCol(
    innerX + 3,
    y + 30.8,
    innerW - 6,
    'OFFICIATING MINISTER / AUTHORISED OFFICER',
    [record.officerName || book.officerName, record.officerDetails || book.officerTitle]
      .filter(Boolean)
      .join(' — '),
  );

  y += cerH + 6;

  // Blank Manual Signatures
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(6.5);
  pdf.setTextColor(87, 83, 78);
  pdf.text('ACKNOWLEDGEMENTS & SIGNATURES (BLANK FOR MANUAL EXECUTION)', innerX, y);
  y += 3;

  const sigPairs: [string, string, string, string][] = [
    ["Bridegroom's Signature", record.groomSignatureDate, "Bride's Signature", record.brideSignatureDate],
    ['Witness 1 Signature', record.witness1SignatureDate, 'Witness 2 Signature', record.witness2SignatureDate],
  ];
  const sigBoxW = (innerW - 4) / 2;
  const sigBoxH = 14.5;

  for (const [l1, d1, l2, d2] of sigPairs) {
    for (let s = 0; s < 2; s += 1) {
      const bx = innerX + (s === 0 ? 0 : sigBoxW + 4);
      const lbl = s === 0 ? l1 : l2;
      const dt = s === 0 ? d1 : d2;
      pdf.setDrawColor(196, 189, 178);
      pdf.setLineWidth(0.22);
      pdf.rect(bx, y, sigBoxW, sigBoxH);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(6.4);
      pdf.setTextColor(87, 83, 78);
      pdf.text(lbl, bx + 2.5, y + 4);
      pdf.text(`Date: ${dt || '___________'}`, bx + sigBoxW - 2.5, y + 4, { align: 'right' });
      pdf.setDrawColor(120, 113, 108);
      pdf.line(bx + 2.5, y + 11.8, bx + sigBoxW - 2.5, y + 11.8);
    }
    y += sigBoxH + 2.8;
  }

  // Officiating Minister Signature
  pdf.setDrawColor(196, 189, 178);
  pdf.setLineWidth(0.22);
  pdf.rect(innerX, y, innerW, sigBoxH);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(6.4);
  pdf.setTextColor(87, 83, 78);
  pdf.text(
    `Officiating Minister Signature (${record.officerName || book.officerName || '______________________'})`,
    innerX + 2.5,
    y + 4,
  );
  pdf.text(`Date: ${record.officerSignatureDate || '___________'}`, innerX + innerW - 2.5, y + 4, {
    align: 'right',
  });
  pdf.setDrawColor(120, 113, 108);
  pdf.line(innerX + 2.5, y + 11.8, innerX + 112, y + 11.8);

  // Clean Church-Only Footer
  const fy = PAGE_H - 9;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(6.6);
  pdf.setTextColor(87, 83, 78);
  const leftFooter = [
    book.churchName || 'Church Parish Register',
    book.bookReference,
    printRef ? `Ref: ${printRef}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  pdf.text(truncateToFit(pdf, leftFooter, 115), MARGIN, fy);
  pdf.text(
    `${copyMeta.shortLabel} Copy · Entry ${String(record.slotNumber).padStart(2, '0')}`,
    book.showPageNumbers ? PAGE_W - MARGIN - 28 : PAGE_W - MARGIN,
    fy,
    { align: 'right' },
  );
  if (book.showPageNumbers) {
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Page ${pageNumber} of ${totalPages}`, PAGE_W - MARGIN, fy, { align: 'right' });
  }
}

export async function generateFullBookPdf(
  book: ChurchBook,
  records: MarriageRecord[],
  logoDataUrl: string | null,
  onProgress?: (percent: number, label: string) => void,
): Promise<void> {
  const { isDraft } = getStatusBannerText(book);
  const totalBookPages = getTotalBookPages(book.showIndexInBook);

  onProgress?.(5, 'Loading book cover asset...');
  const coverDataUrl = await loadImageAsDataUrl(COVER_IMAGE_PATH);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.setProperties({
    title: `${book.churchName || 'Kenya Christian Marriage Book'} — ${
      isDraft ? 'UNOFFICIAL DRAFT' : 'INTERNAL WORKING COPY'
    }`,
    subject: '50-Entry Triplicate Marriage Register (Form MH7 Reference Study)',
    creator: 'Kenya Christian Marriage Book Digital Register',
  });

  onProgress?.(10, 'Generating cover page...');
  drawCoverPage(pdf, book, coverDataUrl, logoDataUrl);

  onProgress?.(14, 'Generating identification page...');
  drawIdentificationPage(pdf, book, records, totalBookPages);

  if (book.showIndexInBook) {
    onProgress?.(18, 'Generating marriage index (entries 1–25)...');
    drawIndexPage(pdf, book, records, 1, 25, 3, totalBookPages);

    onProgress?.(22, 'Generating marriage index (entries 26–50)...');
    drawIndexPage(pdf, book, records, 26, 50, 4, totalBookPages);
  }

  const isChurchOnly = book.recordTemplate === 'church_only';

  for (let i = 0; i < TOTAL_SLOTS; i += 1) {
    const rec = records[i];
    const startPage = getDynamicRecordStartPage(rec.slotNumber, book.showIndexInBook);
    for (let copyIdx = 0; copyIdx < 3; copyIdx += 1) {
      if (isChurchOnly) {
        drawChurchRecordCopyPage(
          pdf,
          book,
          rec,
          copyIdx,
          startPage + copyIdx,
          totalBookPages,
          logoDataUrl,
        );
      } else {
        drawMA1CopyPage(
          pdf,
          book,
          rec,
          copyIdx,
          startPage + copyIdx,
          totalBookPages,
        );
      }
    }
    if ((i + 1) % 5 === 0 || i === TOTAL_SLOTS - 1) {
      const pct = 22 + Math.round(((i + 1) / TOTAL_SLOTS) * 74);
      onProgress?.(pct, `Building entry ${i + 1} of ${TOTAL_SLOTS} (triplicate copies)...`);
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  onProgress?.(98, 'Finalizing PDF download...');
  const safeName = (book.bookReference || book.churchName || 'BOOK')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 36);
  const tag = isChurchOnly
    ? 'CHURCH_RECORD'
    : isDraft
      ? 'UNOFFICIAL_DRAFT'
      : 'INTERNAL_WORKING_COPY';
  pdf.save(`Church_Marriage_Book_${safeName}_${tag}_${totalBookPages}pp.pdf`);
  onProgress?.(100, 'Complete');
}

export async function generateSingleRecordPdf(
  book: ChurchBook,
  record: MarriageRecord,
  logoDataUrl: string | null = null,
): Promise<void> {
  const { isDraft } = getStatusBannerText(book);
  const isChurchOnly = book.recordTemplate === 'church_only';
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.setProperties({
    title: isChurchOnly
      ? `Church Marriage Record Entry ${record.slotNumber} (${record.serialNumber || 'Unassigned'})`
      : `Marriage Record Slot ${record.slotNumber} (${record.serialNumber || 'Unassigned'}) — ${
          isDraft ? 'UNOFFICIAL DRAFT' : 'INTERNAL WORKING COPY'
        }`,
    subject: isChurchOnly ? 'Internal Parish Marriage Record' : 'Triplicate Form MH7 Reference Study',
  });

  for (let copyIdx = 0; copyIdx < 3; copyIdx += 1) {
    if (isChurchOnly) {
      drawChurchRecordCopyPage(pdf, book, record, copyIdx, copyIdx + 1, 3, logoDataUrl);
    } else {
      drawMA1CopyPage(pdf, book, record, copyIdx, copyIdx + 1, 3);
    }
  }

  const safeSerial = (record.serialNumber || `slot_${record.slotNumber}`)
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 32);
  const tag = isChurchOnly ? 'CHURCH_RECORD' : isDraft ? 'DRAFT' : 'WORKING_COPY';
  pdf.save(`Marriage_Record_${String(record.slotNumber).padStart(2, '0')}_${safeSerial}_${tag}_3pp.pdf`);
}

export async function generateAdminReportPdf(
  book: ChurchBook,
  records: MarriageRecord[],
  validation: BookValidationReport,
): Promise<void> {
  const { isDraft, text: statusText } = getStatusBannerText(book);
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const LW = 297;
  const LH = 210;
  const LM = 12;
  const LCW = LW - LM * 2; // 273mm

  pdf.setProperties({
    title: `${book.churchName || 'Kenya Christian Marriage Book'} — Administrative Summary Report`,
    subject: '50-Entry Marriage Book Completion & Validation Report',
  });

  const drawReportHeader = (pageNo: number) => {
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, LW, LH, 'F');

    pdf.setFillColor(77, 10, 21);
    pdf.rect(LM, 10, LCW, 14, 'F');
    pdf.setFont('times', 'bold');
    pdf.setFontSize(13);
    pdf.setTextColor(246, 226, 162);
    pdf.text('ADMINISTRATIVE REGISTER REPORT — 50-ENTRY MARRIAGE BOOK', LM + 4, 18.5);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(235, 220, 195);
    pdf.text(`Generated: ${new Date().toLocaleString('en-GB')}`, LW - LM - 4, 18.5, {
      align: 'right',
    });

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(6.8);
    if (isDraft) {
      pdf.setTextColor(127, 23, 40);
    } else {
      pdf.setTextColor(87, 83, 78);
    }
    pdf.text(statusText, LM, LH - 7);
    const reportPrintRef = getSafeInternalPrintRef(book);
    if (reportPrintRef) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(6.6);
      pdf.setTextColor(100, 94, 88);
      pdf.text(
        truncateToFit(pdf, `Internal Filing/Print Ref: ${reportPrintRef}`, 105),
        LW / 2 + 10,
        LH - 7,
        { align: 'center' },
      );
    }
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(80, 74, 70);
    pdf.text(`Page ${pageNo}`, LW - LM, LH - 7, { align: 'right' });
  };

  drawReportHeader(1);

  let y = 30;
  // Church & Summary Block
  pdf.setDrawColor(214, 208, 196);
  pdf.setFillColor(248, 246, 242);
  pdf.rect(LM, y, LCW, 18, 'FD');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.5);
  pdf.setTextColor(28, 25, 23);
  pdf.text(book.churchName || 'Church Name Not Configured', LM + 4, y + 6.5);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.5);
  pdf.setTextColor(87, 83, 78);
  const metaLine = [
    book.denomination,
    book.address,
    book.postalAddress,
    book.town,
    book.county ? `${book.county} County` : '',
    book.officerName ? `Officer: ${book.officerName}` : '',
    getSafeInternalPrintRef(book) ? `Ref: ${getSafeInternalPrintRef(book)}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  pdf.text(truncateToFit(pdf, metaLine || 'Configure church details in settings.', 175), LM + 4, y + 12.5);

  const summaryStats = [
    ['Complete', `${validation.completeCount} / 50`],
    ['Draft', `${validation.draftCount}`],
    ['Empty', `${validation.emptyCount}`],
    ['Duplicates', `${validation.duplicateSerialGroups.length}`],
  ];
  let sx = LW - LM - 88;
  for (const [label, val] of summaryStats) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(6.5);
    pdf.setTextColor(100, 94, 88);
    pdf.text(label.toUpperCase(), sx + 10, y + 6, { align: 'center' });
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10.5);
    pdf.setTextColor(28, 25, 23);
    pdf.text(val, sx + 10, y + 12.5, { align: 'center' });
    sx += 22;
  }

  y += 23;

  const cols = [
    { label: 'Slot', w: 11, align: 'center' as const },
    { label: 'Serial No.', w: 28, align: 'left' as const },
    { label: 'Date', w: 22, align: 'left' as const },
    { label: "Bridegroom's Name", w: 50, align: 'left' as const },
    { label: "Bride's Name", w: 50, align: 'left' as const },
    { label: 'Status', w: 20, align: 'center' as const },
    { label: '%', w: 11, align: 'center' as const },
    { label: 'Missing / Issues', w: 81, align: 'left' as const },
  ];

  const drawTableHeader = (topY: number) => {
    let tx = LM;
    pdf.setFillColor(240, 235, 227);
    pdf.setDrawColor(199, 191, 180);
    pdf.rect(LM, topY, LCW, 7.5, 'FD');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.2);
    pdf.setTextColor(50, 44, 42);
    for (const col of cols) {
      pdf.text(
        col.label,
        col.align === 'center' ? tx + col.w / 2 : tx + 2,
        topY + 5,
        { align: col.align === 'center' ? 'center' : 'left' },
      );
      tx += col.w;
    }
    return topY + 7.5;
  };

  y = drawTableHeader(y);
  let pageNo = 1;
  const rowH = 6.6;

  for (let i = 0; i < records.length; i += 1) {
    if (y + rowH > LH - 14) {
      pdf.addPage();
      pageNo += 1;
      drawReportHeader(pageNo);
      y = drawTableHeader(29);
    }

    const rec = records[i];
    const v = validation.records[i];
    const isAlt = i % 2 === 1;
    if (isAlt) {
      pdf.setFillColor(250, 248, 244);
      pdf.rect(LM, y, LCW, rowH, 'F');
    }
    pdf.setDrawColor(220, 214, 205);
    pdf.setLineWidth(0.18);

    const issues = [
      ...(v?.hasDuplicateSerial ? [`DUPLICATE (${v.duplicateWithSlots.join(',')})`] : []),
      ...(v?.missingRequired ?? []),
    ].join(', ');

    const rowVals = [
      String(rec.slotNumber).padStart(2, '0'),
      rec.serialNumber || '—',
      rec.dateOfMarriage || '—',
      rec.groomFullName || '—',
      rec.brideFullName || '—',
      rec.status.toUpperCase(),
      `${v?.completionPercent ?? 0}%`,
      issues || (rec.status === 'empty' ? 'Blank slot' : 'Ready'),
    ];

    let tx = LM;
    pdf.setFontSize(6.6);
    for (let c = 0; c < cols.length; c += 1) {
      const col = cols[c];
      pdf.rect(tx, y, col.w, rowH);
      if (c === 0 || c === 1 || c === 6) {
        pdf.setFont('courier', 'normal');
      } else if (c === 5) {
        pdf.setFont('helvetica', 'bold');
      } else {
        pdf.setFont('helvetica', 'normal');
      }

      if (c === 5) {
        if (rec.status === 'complete') pdf.setTextColor(22, 101, 52);
        else if (rec.status === 'draft') pdf.setTextColor(146, 64, 14);
        else pdf.setTextColor(140, 134, 128);
      } else if (c === 7 && v?.hasDuplicateSerial) {
        pdf.setTextColor(153, 27, 27);
      } else {
        pdf.setTextColor(28, 25, 23);
      }

      pdf.text(
        truncateToFit(pdf, rowVals[c], col.w - 3),
        col.align === 'center' ? tx + col.w / 2 : tx + 2,
        y + 4.4,
        { align: col.align === 'center' ? 'center' : 'left' },
      );
      tx += col.w;
    }
    y += rowH;
  }

  const safeName = (book.bookReference || book.churchName || 'BOOK')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 32);
  const dateStamp = new Date().toISOString().slice(0, 10);
  pdf.save(`Kenya_Marriage_Book_Admin_Report_${safeName}_${dateStamp}.pdf`);
}
