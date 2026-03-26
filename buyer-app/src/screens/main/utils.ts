import { UI_STRINGS, formatUiString } from '../../constants';

export function getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }
    return UI_STRINGS.common.requestFailedMessage;
}

export function formatCurrency(amount: number): string {
    return formatUiString(UI_STRINGS.main.common.currencyTemplate, {
        amount: amount.toLocaleString(),
    });
}

export function formatCurrencyPerUnit(amount: number, unit: string): string {
    return formatUiString(UI_STRINGS.main.common.currencyPerUnitTemplate, {
        amount: amount.toLocaleString(),
        unit,
    });
}
