import { describe, expect, it } from 'vitest';
import {
    amountToIndianWords,
    computeBillTotals,
    formatBillDateAndDay,
    orderToBillData,
} from './billUtils';

describe('billUtils', () => {
    it('converts amounts to Indian Rupees in words', () => {
        expect(amountToIndianWords(0)).toBe('Rupees Zero Only');
        expect(amountToIndianWords(85)).toBe('Rupees Eighty Five Only');
        expect(amountToIndianWords(1250)).toBe('Rupees One Thousand Two Hundred Fifty Only');
        expect(amountToIndianWords(145600)).toBe('Rupees One Lakh Forty Five Thousand Six Hundred Only');
        expect(amountToIndianWords(1250.5)).toBe('Rupees One Thousand Two Hundred Fifty and Fifty Paise Only');
    });

    it('formats YYYY-MM-DD dates with day of week', () => {
        const result = formatBillDateAndDay('2026-12-11');
        expect(result.formattedDate).toBe('11/12/2026');
        expect(result.dayName).toBe('Friday');
    });

    it('computes total pairs and grand total', () => {
        const totals = computeBillTotals([
            { id: '1', itemName: 'Boot', pairs: 10, rate: 250 },
            { id: '2', itemName: 'Sandal', pairs: 5, rate: 120 },
        ]);
        expect(totals).toEqual({ totalPairs: 15, grandTotal: 3100 });
    });

    it('maps an Order into BillData', () => {
        const bill = orderToBillData({
            id: 'ord123456789',
            status: 'CONFIRMED',
            total: 2400,
            createdAt: '2026-12-11T10:00:00.000Z',
            buyer: { id: 'b1', name: 'Ravi Traders', email: 'ravi@example.com' },
            items: [
                {
                    id: 'i1',
                    quantity: 12,
                    price: 200,
                    product: {
                        id: 'p1',
                        name: 'Classic Loafer',
                        description: '',
                        price: 200,
                        minOrder: 6,
                        unit: 'pair',
                        stock: 50,
                        image: null,
                        category: { id: 'c1', name: 'Shoes' },
                        seller: { id: 's1', name: 'New Rai' },
                    },
                },
            ],
        });

        expect(bill.billNumber).toBe('ORD12345');
        expect(bill.customerName).toBe('Ravi Traders');
        expect(bill.items).toEqual([
            { id: 'i1', itemName: 'Classic Loafer', pairs: 12, rate: 200 },
        ]);
    });
});
