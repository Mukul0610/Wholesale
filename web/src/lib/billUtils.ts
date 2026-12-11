import type { Order } from './types';

export interface BillLineItem {
    id: string;
    itemName: string;
    pairs: number;
    rate: number;
}

export interface BillData {
    billNumber?: string;
    customerName: string;
    customerPhone?: string | null;
    date: string; // YYYY-MM-DD or ISO string
    items: BillLineItem[];
}

export const SHOP_BILL_HEADER = {
    name: 'New Rai Footwear',
    address: 'Pagara Road, Sagar (M.P.)',
} as const;

const ONES = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
];

const TENS = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
];

const WEEKDAYS = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
];

function twoDigitsToWords(n: number): string {
    if (n < 20) {
        return ONES[n];
    }
    const ten = Math.floor(n / 10);
    const one = n % 10;
    return one > 0 ? `${TENS[ten]} ${ONES[one]}` : TENS[ten];
}

function threeDigitsToWords(n: number): string {
    const hundred = Math.floor(n / 100);
    const rest = n % 100;
    const parts: string[] = [];
    if (hundred > 0) {
        parts.push(`${ONES[hundred]} Hundred`);
    }
    if (rest > 0) {
        parts.push(twoDigitsToWords(rest));
    }
    return parts.join(' ');
}

function integerToIndianWords(num: number): string {
    if (num === 0) {
        return 'Zero';
    }

    const parts: string[] = [];
    const crore = Math.floor(num / 10000000);
    const lakh = Math.floor((num % 10000000) / 100000);
    const thousand = Math.floor((num % 100000) / 1000);
    const remainder = num % 1000;

    if (crore > 0) {
        parts.push(`${integerToIndianWords(crore)} Crore`);
    }
    if (lakh > 0) {
        parts.push(`${twoDigitsToWords(lakh)} Lakh`);
    }
    if (thousand > 0) {
        parts.push(`${twoDigitsToWords(thousand)} Thousand`);
    }
    if (remainder > 0) {
        parts.push(threeDigitsToWords(remainder));
    }

    return parts.join(' ');
}

export function amountToIndianWords(amount: number): string {
    if (!Number.isFinite(amount) || amount <= 0) {
        return 'Rupees Zero Only';
    }

    const rounded = Math.round(amount * 100) / 100;
    const rupees = Math.floor(rounded);
    const paise = Math.round((rounded - rupees) * 100);

    const rupeeWords = integerToIndianWords(rupees);
    if (paise > 0) {
        return `Rupees ${rupeeWords} and ${twoDigitsToWords(paise)} Paise Only`;
    }
    return `Rupees ${rupeeWords} Only`;
}

export function parseBillDate(dateInput: string): Date {
    const trimmed = dateInput.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        const [year, month, day] = trimmed.split('-').map(Number);
        return new Date(year, month - 1, day);
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export function formatBillDateAndDay(dateInput: string): { formattedDate: string; dayName: string } {
    const date = parseBillDate(dateInput);
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = String(date.getFullYear());
    return {
        formattedDate: `${dd}/${mm}/${yyyy}`,
        dayName: WEEKDAYS[date.getDay()] ?? '',
    };
}

export function getTodayIsoDate(): string {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

export function computeBillTotals(items: BillLineItem[]): { totalPairs: number; grandTotal: number } {
    let totalPairs = 0;
    let grandTotal = 0;

    for (const item of items) {
        const pairs = Number.isFinite(item.pairs) && item.pairs > 0 ? item.pairs : 0;
        const rate = Number.isFinite(item.rate) && item.rate > 0 ? item.rate : 0;
        totalPairs += pairs;
        grandTotal += pairs * rate;
    }

    return {
        totalPairs,
        grandTotal: Math.round(grandTotal * 100) / 100,
    };
}

export function orderToBillData(order: Order): BillData {
    return {
        billNumber: order.id.slice(0, 8).toUpperCase(),
        customerName: order.buyer?.name || '',
        customerPhone: order.buyer?.phone || null,
        date: order.createdAt,
        items: order.items.map((item) => ({
            id: item.id,
            itemName: item.product?.name || '',
            pairs: item.quantity,
            rate: item.price,
        })),
    };
}
