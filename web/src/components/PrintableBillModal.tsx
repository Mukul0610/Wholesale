'use client';

import { UI_STRINGS } from '@/lib/constants';
import type { BillData } from '@/lib/billUtils';
import { downloadBill, shareBillOnWhatsApp } from '@/lib/billExport';
import { PrintableBill } from './PrintableBill';

const BILL_UI = UI_STRINGS.bill;

type PrintableBillModalProps = {
    bill: BillData | null;
    onClose: () => void;
};

export function PrintableBillModal({ bill, onClose }: PrintableBillModalProps): React.JSX.Element | null {
    if (!bill) {
        return null;
    }

    const handlePrint = (): void => {
        window.print();
    };

    const handleDownload = (): void => {
        downloadBill(bill);
    };

    const handleWhatsAppShare = (): void => {
        shareBillOnWhatsApp(bill);
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal bill-modal" onClick={(e) => e.stopPropagation()}>
                <div className="bill-actions-bar bill-no-print">
                    <button type="button" className="btn btn-success btn-sm" onClick={handleWhatsAppShare}>
                        {BILL_UI.whatsappButton}
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownload}>
                        {BILL_UI.downloadButton}
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={handlePrint}>
                        {BILL_UI.printButton}
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                        {BILL_UI.closeButton}
                    </button>
                </div>
                <PrintableBill bill={bill} />
            </div>
        </div>
    );
}
