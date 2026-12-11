import { jsPDF } from 'jspdf';
import {
    SHOP_BILL_HEADER,
    amountToIndianWords,
    computeBillTotals,
    formatBillDateAndDay,
    type BillData,
} from './billUtils';

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN_X = 14;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const PAGE_BOTTOM_LIMIT = PAGE_HEIGHT - 22;
const COL_WIDTHS = [14, 88, 22, 26, 32] as const;

function formatInr(amount: number): string {
    return `₹${amount.toLocaleString('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;
}

function formatPdfRs(amount: number): string {
    return `Rs. ${amount.toLocaleString('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;
}

export function buildWhatsAppBillText(bill: BillData): string {
    const { formattedDate, dayName } = formatBillDateAndDay(bill.date);
    const { totalPairs, grandTotal } = computeBillTotals(bill.items);
    const words = amountToIndianWords(grandTotal);
    const customer = bill.customerName.trim() || '-';

    const lines: string[] = [
        `*${SHOP_BILL_HEADER.name}*`,
        SHOP_BILL_HEADER.address,
        '--------------------------------',
        `Name of Customer :- ${customer}`,
        `Date: ${formattedDate} (${dayName})`,
    ];

    if (bill.billNumber) {
        lines.push(`Bill No.: ${bill.billNumber}`);
    }

    lines.push('--------------------------------');

    bill.items.forEach((item, index) => {
        const pairs = Number.isFinite(item.pairs) && item.pairs > 0 ? item.pairs : 0;
        const rate = Number.isFinite(item.rate) && item.rate > 0 ? item.rate : 0;
        const total = pairs * rate;
        lines.push(`${index + 1}. ${item.itemName || 'Item'} — ${pairs} pairs × ${formatInr(rate)} = ${formatInr(total)}`);
    });

    lines.push('--------------------------------');
    lines.push(`Total Pairs: ${totalPairs}`);
    lines.push(`*Grand Total: ${formatInr(grandTotal)}*`);
    lines.push(`Grand Total in Words: ${words}`);

    return lines.join('\n');
}

function normalizeWhatsAppPhone(phone?: string | null): string {
    if (!phone) {
        return '';
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 10) {
        return `91${digits}`;
    }
    return digits;
}

export function buildWhatsAppShareUrl(bill: BillData, phone?: string | null): string {
    const text = encodeURIComponent(buildWhatsAppBillText(bill));
    const targetPhone = normalizeWhatsAppPhone(phone ?? bill.customerPhone);
    if (targetPhone) {
        return `https://wa.me/${targetPhone}?text=${text}`;
    }
    return `https://wa.me/?text=${text}`;
}

export function shareBillOnWhatsApp(bill: BillData, phone?: string | null): void {
    const url = buildWhatsAppShareUrl(bill, phone);
    window.open(url, '_blank', 'noopener,noreferrer');
}

export function buildBillFilename(bill: BillData, extension: 'pdf' = 'pdf'): string {
    const { formattedDate } = formatBillDateAndDay(bill.date);
    const safeDate = formattedDate.replace(/\//g, '-');
    const safeCustomer = (bill.customerName.trim() || 'customer')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return `new-rai-footwear-bill-${safeCustomer || 'customer'}-${safeDate}.${extension}`;
}

function getColumnEdges(): number[] {
    const edges = [MARGIN_X];
    for (const w of COL_WIDTHS) {
        edges.push(edges[edges.length - 1] + w);
    }
    return edges;
}

function drawPageHeader(doc: jsPDF, bill: BillData, isContinuation: boolean): number {
    const { formattedDate, dayName } = formatBillDateAndDay(bill.date);
    doc.setDrawColor(15, 23, 42);
    doc.setTextColor(15, 23, 42);

    if (isContinuation) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text(`${SHOP_BILL_HEADER.name} (${SHOP_BILL_HEADER.address}) - Continued`, MARGIN_X, 16);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text(`Date: ${formattedDate} (${dayName})`, PAGE_WIDTH - MARGIN_X, 16, { align: 'right' });
        doc.setLineWidth(0.4);
        doc.line(MARGIN_X, 19, PAGE_WIDTH - MARGIN_X, 19);
        return 24;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('CASH / CREDIT BILL', PAGE_WIDTH / 2, 16, { align: 'center' });

    doc.setFontSize(18);
    doc.text(SHOP_BILL_HEADER.name, PAGE_WIDTH / 2, 24, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(SHOP_BILL_HEADER.address, PAGE_WIDTH / 2, 30, { align: 'center' });

    doc.setLineWidth(0.5);
    doc.line(MARGIN_X, 34, PAGE_WIDTH - MARGIN_X, 34);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    const customerDisplay = bill.customerName.trim() || '____________________';
    doc.text(`Name of Customer :- ${customerDisplay}`, MARGIN_X, 42);
    if (bill.billNumber) {
        doc.text(`Bill No.: ${bill.billNumber}`, MARGIN_X, 48);
    }

    doc.text(`Date: ${formattedDate}`, PAGE_WIDTH - MARGIN_X, 42, { align: 'right' });
    doc.text(`Day: ${dayName}`, PAGE_WIDTH - MARGIN_X, 48, { align: 'right' });

    return 54;
}

function drawTableHeader(doc: jsPDF, y: number, colX: number[]): number {
    const headerHeight = 9;
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.35);
    doc.rect(colX[0], y, CONTENT_WIDTH, headerHeight, 'FD');

    for (let i = 1; i < 5; i += 1) {
        doc.line(colX[i], y, colX[i], y + headerHeight);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    const textY = y + 6;
    doc.text('S.No.', (colX[0] + colX[1]) / 2, textY, { align: 'center' });
    doc.text('ITEM NAME', colX[1] + 2.5, textY);
    doc.text('PAIRS', colX[3] - 2.5, textY, { align: 'right' });
    doc.text('RATE', colX[4] - 2.5, textY, { align: 'right' });
    doc.text('TOTAL', colX[5] - 2.5, textY, { align: 'right' });

    return y + headerHeight;
}

function drawBillSummaryFooter(doc: jsPDF, bill: BillData, startY: number, colX: number[]): void {
    const { totalPairs, grandTotal } = computeBillTotals(bill.items);
    const words = amountToIndianWords(grandTotal);
    const wordsLines = doc.splitTextToSize(`Grand Total in Words: ${words}`, CONTENT_WIDTH - 6) as string[];
    const wordsBoxHeight = Math.max(11, wordsLines.length * 5.2 + 5);
    const neededHeight = 10 + 4 + wordsBoxHeight + 24;

    let y = startY;
    if (y + neededHeight > PAGE_BOTTOM_LIMIT) {
        doc.addPage();
        y = drawPageHeader(doc, bill, true);
    }

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.35);
    doc.rect(colX[0], y, CONTENT_WIDTH, 10, 'FD');
    doc.line(colX[2], y, colX[2], y + 10);
    doc.line(colX[3], y, colX[3], y + 10);
    doc.line(colX[4], y, colX[4], y + 10);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Grand Total', colX[0] + 3, y + 6.5);
    doc.text(String(totalPairs), colX[3] - 2.5, y + 6.5, { align: 'right' });
    doc.text(formatPdfRs(grandTotal), colX[5] - 2.5, y + 6.5, { align: 'right' });

    y += 14;
    doc.setFillColor(248, 250, 252);
    doc.rect(colX[0], y, CONTENT_WIDTH, wordsBoxHeight, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(wordsLines, colX[0] + 3, y + 6);

    const sigY = y + wordsBoxHeight + 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Thank you for your business!', colX[0], sigY);
    doc.setFont('helvetica', 'bold');
    doc.line(colX[5] - 46, sigY - 5, colX[5], sigY - 5);
    doc.text('Authorized Signature', colX[5], sigY, { align: 'right' });
}

function addPageNumbers(doc: jsPDF): void {
    const totalPages = doc.getNumberOfPages();
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    for (let page = 1; page <= totalPages; page += 1) {
        doc.setPage(page);
        doc.text(`Page ${page} of ${totalPages}`, PAGE_WIDTH / 2, PAGE_HEIGHT - 10, { align: 'center' });
    }
}

export function createBillPdf(bill: BillData): jsPDF {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const colX = getColumnEdges();

    let y = drawPageHeader(doc, bill, false);
    y = drawTableHeader(doc, y, colX);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);

    bill.items.forEach((item, index) => {
        const pairs = Number.isFinite(item.pairs) && item.pairs > 0 ? item.pairs : 0;
        const rate = Number.isFinite(item.rate) && item.rate > 0 ? item.rate : 0;
        const total = pairs * rate;
        const nameLines = doc.splitTextToSize(item.itemName || '-', COL_WIDTHS[1] - 5) as string[];
        const rowHeight = Math.max(8.5, nameLines.length * 4.8 + 3.5);

        if (y + rowHeight > PAGE_BOTTOM_LIMIT) {
            doc.addPage();
            y = drawPageHeader(doc, bill, true);
            y = drawTableHeader(doc, y, colX);
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9.5);
        }

        doc.setDrawColor(15, 23, 42);
        doc.setLineWidth(0.25);
        doc.rect(colX[0], y, CONTENT_WIDTH, rowHeight);
        for (let i = 1; i < 5; i += 1) {
            doc.line(colX[i], y, colX[i], y + rowHeight);
        }

        const textY = y + 5.5;
        doc.text(String(index + 1), (colX[0] + colX[1]) / 2, textY, { align: 'center' });
        doc.text(nameLines, colX[1] + 2.5, textY);
        doc.text(String(pairs), colX[3] - 2.5, textY, { align: 'right' });
        doc.text(formatPdfRs(rate), colX[4] - 2.5, textY, { align: 'right' });
        doc.text(formatPdfRs(total), colX[5] - 2.5, textY, { align: 'right' });
        y += rowHeight;
    });

    drawBillSummaryFooter(doc, bill, y, colX);
    addPageNumbers(doc);
    return doc;
}

export function downloadBill(bill: BillData): void {
    const doc = createBillPdf(bill);
    doc.save(buildBillFilename(bill, 'pdf'));
}
