'use client';

import { useState } from 'react';
import { UI_STRINGS } from '@/lib/constants';
import { getTodayIsoDate, type BillLineItem } from '@/lib/billUtils';
import { downloadBill, shareBillOnWhatsApp } from '@/lib/billExport';
import { PrintableBill } from '@/components/PrintableBill';

const BILL_UI = UI_STRINGS.bill;

function createEmptyItem(index: number): BillLineItem {
    return {
        id: `item-${Date.now()}-${index}`,
        itemName: '',
        pairs: 1,
        rate: 0,
    };
}

export default function PrintableBillPage(): React.JSX.Element {
    const [customerName, setCustomerName] = useState('');
    const [date, setDate] = useState(getTodayIsoDate);
    const [items, setItems] = useState<BillLineItem[]>([createEmptyItem(1)]);

    const updateItem = (id: string, patch: Partial<BillLineItem>): void => {
        setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    };

    const addRow = (): void => {
        setItems((prev) => [...prev, createEmptyItem(prev.length + 1)]);
    };

    const removeRow = (id: string): void => {
        setItems((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev));
    };

    const billData = {
        customerName,
        date,
        items,
    };

    const handlePrint = (): void => {
        window.print();
    };

    const handleDownload = (): void => {
        downloadBill(billData);
    };

    const handleWhatsAppShare = (): void => {
        shareBillOnWhatsApp(billData);
    };

    return (
        <main className="container fade-in">
            <div className="flex-between mb-3 bill-no-print">
                <div>
                    <h1 className="page-title">{BILL_UI.builderTitle}</h1>
                    <p className="page-subtitle">{BILL_UI.builderSubtitle}</p>
                </div>
                <div className="d-flex gap-1 items-center" style={{ flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-success" onClick={handleWhatsAppShare}>
                        {BILL_UI.whatsappButton}
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={handleDownload}>
                        {BILL_UI.downloadButton}
                    </button>
                    <button type="button" className="btn btn-primary" onClick={handlePrint}>
                        {BILL_UI.printButton}
                    </button>
                </div>
            </div>

            <div className="bill-page-grid">
                <section className="card bill-no-print">
                    <div className="form-group">
                        <label className="form-label" htmlFor="bill-customer-name">
                            {BILL_UI.customerNameLabel}
                        </label>
                        <input
                            id="bill-customer-name"
                            type="text"
                            className="form-input"
                            placeholder={BILL_UI.customerPlaceholder}
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="bill-date">
                            {BILL_UI.dateLabel}
                        </label>
                        <input
                            id="bill-date"
                            type="date"
                            className="form-input"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">{BILL_UI.colItemName}</label>
                        {items.map((item) => (
                            <div key={item.id} className="bill-item-editor-row">
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder={BILL_UI.itemNamePlaceholder}
                                    value={item.itemName}
                                    onChange={(e) => updateItem(item.id, { itemName: e.target.value })}
                                />
                                <input
                                    type="number"
                                    min={1}
                                    className="form-input"
                                    placeholder={BILL_UI.pairsPlaceholder}
                                    value={item.pairs === 0 ? '' : String(item.pairs)}
                                    onChange={(e) => updateItem(item.id, { pairs: Number(e.target.value) || 0 })}
                                />
                                <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    className="form-input"
                                    placeholder={BILL_UI.ratePlaceholder}
                                    value={item.rate === 0 ? '' : String(item.rate)}
                                    onChange={(e) => updateItem(item.id, { rate: Number(e.target.value) || 0 })}
                                />
                                <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => removeRow(item.id)}
                                    disabled={items.length <= 1}
                                >
                                    {BILL_UI.removeRow}
                                </button>
                            </div>
                        ))}
                        <button type="button" className="btn btn-secondary btn-sm mt-1" onClick={addRow}>
                            {BILL_UI.addItemRow}
                        </button>
                    </div>
                </section>

                <PrintableBill bill={billData} />
            </div>
        </main>
    );
}
