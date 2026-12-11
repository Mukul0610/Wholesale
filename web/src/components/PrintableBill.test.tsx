// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PrintableBill } from './PrintableBill';
import { PrintableBillModal } from './PrintableBillModal';

describe('PrintableBill', () => {
    const sampleBill = {
        billNumber: 'INV-101',
        customerName: 'Sharma Footwear',
        date: '2026-12-11',
        items: [
            { id: '1', itemName: 'Leather Chelsea Boot', pairs: 12, rate: 450 },
            { id: '2', itemName: 'Sports Runner', pairs: 6, rate: 300 },
        ],
    };

    it('renders shop header, customer, date/day, items, grand total, and grand total in words', () => {
        render(<PrintableBill bill={sampleBill} />);

        expect(screen.getByText('New Rai Footwear')).toBeTruthy();
        expect(screen.getByText('Pagara Road, Sagar (M.P.)')).toBeTruthy();
        expect(screen.getByText('Sharma Footwear')).toBeTruthy();
        expect(screen.getByText('11/12/2026')).toBeTruthy();
        expect(screen.getByText('Friday')).toBeTruthy();
        expect(screen.getByText('Leather Chelsea Boot')).toBeTruthy();
        expect(screen.getByText('Sports Runner')).toBeTruthy();
        expect(screen.getByText('₹7,200')).toBeTruthy();
        expect(screen.getByText('Rupees Seven Thousand Two Hundred Only')).toBeTruthy();
    });

    it('triggers print, WhatsApp share, and download from PrintableBillModal', () => {
        const printSpy = vi.spyOn(window, 'print').mockImplementation(() => undefined);
        const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
        const onClose = vi.fn();

        render(<PrintableBillModal bill={sampleBill} onClose={onClose} />);
        fireEvent.click(screen.getByRole('button', { name: 'Print Bill' }));
        expect(printSpy).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByRole('button', { name: 'Share on WhatsApp' }));
        expect(openSpy).toHaveBeenCalledWith(
            expect.stringContaining('https://wa.me/'),
            '_blank',
            'noopener,noreferrer',
        );

        expect(screen.getByRole('button', { name: 'Download PDF' })).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(onClose).toHaveBeenCalledTimes(1);

        printSpy.mockRestore();
        openSpy.mockRestore();
    });
});
