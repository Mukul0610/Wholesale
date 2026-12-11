'use client';

import { UI_STRINGS } from '@/lib/constants';
import {
    amountToIndianWords,
    computeBillTotals,
    formatBillDateAndDay,
    type BillData,
} from '@/lib/billUtils';

const BILL_UI = UI_STRINGS.bill;

function formatAmount(value: number): string {
    return `${BILL_UI.currencyPrefix}${value.toLocaleString('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;
}

export function PrintableBill({ bill }: { bill: BillData }): React.JSX.Element {
    const { formattedDate, dayName } = formatBillDateAndDay(bill.date);
    const { totalPairs, grandTotal } = computeBillTotals(bill.items);
    const grandTotalInWords = amountToIndianWords(grandTotal);
    const customerDisplay = bill.customerName.trim() || BILL_UI.emptyCustomerFallback;

    return (
        <section className="bill-sheet" aria-label={BILL_UI.shopName}>
            <header className="bill-header">
                <div className="bill-tag">{BILL_UI.billTitle}</div>
                <h1 className="bill-shop-name">{BILL_UI.shopName}</h1>
                <p className="bill-shop-address">{BILL_UI.shopAddress}</p>
            </header>

            <div className="bill-meta">
                <div className="bill-meta-left">
                    <div>
                        <span className="bill-meta-label">{BILL_UI.customerNameLabel}</span>
                        <span className="bill-meta-value">{customerDisplay}</span>
                    </div>
                    {bill.billNumber ? (
                        <div className="mt-1">
                            <span className="bill-meta-label">{BILL_UI.billNoLabel}</span>
                            <span className="bill-meta-value">{bill.billNumber}</span>
                        </div>
                    ) : null}
                </div>

                <div className="bill-meta-right">
                    <div>
                        <span className="bill-meta-label">{BILL_UI.dateLabel}</span>
                        <span className="bill-meta-value">{formattedDate}</span>
                    </div>
                    <div>
                        <span className="bill-meta-label">{BILL_UI.dayLabel}</span>
                        <span className="bill-meta-value">{dayName}</span>
                    </div>
                </div>
            </div>

            <table className="bill-table">
                <thead>
                    <tr>
                        <th className="sr-col">{BILL_UI.colSrNo}</th>
                        <th>{BILL_UI.colItemName}</th>
                        <th className="num-col">{BILL_UI.colPairs}</th>
                        <th className="num-col">{BILL_UI.colRate}</th>
                        <th className="num-col">{BILL_UI.colTotal}</th>
                    </tr>
                </thead>
                <tbody>
                    {bill.items.map((item, index) => {
                        const pairs = Number.isFinite(item.pairs) && item.pairs > 0 ? item.pairs : 0;
                        const rate = Number.isFinite(item.rate) && item.rate > 0 ? item.rate : 0;
                        const lineTotal = pairs * rate;

                        return (
                            <tr key={item.id}>
                                <td className="sr-col">{index + 1}</td>
                                <td>{item.itemName}</td>
                                <td className="num-col">{pairs}</td>
                                <td className="num-col">{formatAmount(rate)}</td>
                                <td className="num-col">{formatAmount(lineTotal)}</td>
                            </tr>
                        );
                    })}
                </tbody>
                <tfoot>
                    <tr>
                        <td colSpan={2}>{BILL_UI.grandTotalLabel}</td>
                        <td className="num-col">{totalPairs}</td>
                        <td />
                        <td className="num-col">{formatAmount(grandTotal)}</td>
                    </tr>
                </tfoot>
            </table>

            <div className="bill-words-box">
                <span className="bill-words-label">{BILL_UI.grandTotalWordsLabel}</span>
                <span className="bill-words-value">{grandTotalInWords}</span>
            </div>

            <footer className="bill-footer">
                <div>{BILL_UI.thankYouNote}</div>
                <div className="bill-signature">
                    <div className="bill-signature-line">{BILL_UI.signatureLabel}</div>
                </div>
            </footer>
        </section>
    );
}
