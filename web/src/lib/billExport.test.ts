import { describe, expect, it } from 'vitest';
import {
    buildBillFilename,
    buildWhatsAppBillText,
    buildWhatsAppShareUrl,
    createBillPdf,
} from './billExport';

describe('billExport', () => {
    const sampleBill = {
        billNumber: 'INV-101',
        customerName: 'Sharma Footwear',
        customerPhone: '9876543210',
        date: '2026-12-11',
        items: [
            { id: '1', itemName: 'Leather Chelsea Boot', pairs: 12, rate: 450 },
            { id: '2', itemName: 'Sports Runner', pairs: 6, rate: 300 },
        ],
    };

    it('formats a complete WhatsApp bill message', () => {
        const text = buildWhatsAppBillText(sampleBill);
        expect(text).toContain('*New Rai Footwear*');
        expect(text).toContain('Pagara Road, Sagar (M.P.)');
        expect(text).toContain('Name of Customer :- Sharma Footwear');
        expect(text).toContain('Date: 11/12/2026 (Friday)');
        expect(text).toContain('Leather Chelsea Boot — 12 pairs × ₹450 = ₹5,400');
        expect(text).toContain('*Grand Total: ₹7,200*');
        expect(text).toContain('Grand Total in Words: Rupees Seven Thousand Two Hundred Only');
    });

    it('builds WhatsApp share URL with India country code when 10-digit phone is present', () => {
        const urlWithPhone = buildWhatsAppShareUrl(sampleBill);
        expect(urlWithPhone.startsWith('https://wa.me/919876543210?text=')).toBe(true);

        const urlWithoutPhone = buildWhatsAppShareUrl({ ...sampleBill, customerPhone: null });
        expect(urlWithoutPhone.startsWith('https://wa.me/?text=')).toBe(true);
    });

    it('builds a clean downloadable PDF filename', () => {
        expect(buildBillFilename(sampleBill, 'pdf')).toBe('new-rai-footwear-bill-sharma-footwear-11-12-2026.pdf');
    });

    it('creates a single-page PDF for short bills and multi-page PDF for long bills', () => {
        const shortPdf = createBillPdf(sampleBill);
        expect(shortPdf.getNumberOfPages()).toBe(1);

        const manyItems = Array.from({ length: 45 }, (_, idx) => ({
            id: `row-${idx + 1}`,
            itemName: `Wholesale Footwear Item #${idx + 1}`,
            pairs: 10,
            rate: 250,
        }));
        const longPdf = createBillPdf({ ...sampleBill, items: manyItems });
        expect(longPdf.getNumberOfPages()).toBeGreaterThan(1);
    });
});
