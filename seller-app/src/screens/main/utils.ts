import { UI_STRINGS, formatUiString } from '../../constants';

export const SELLER_MAIN_UI = UI_STRINGS.main;

export type ProductForm = {
    name: string;
    description: string;
    price: string;
    minOrder: string;
    unit: string;
    stock: string;
    categoryId: string;
    image: string;
};

export const INITIAL_PRODUCT_FORM: ProductForm = {
    name: '',
    description: '',
    price: '',
    minOrder: '1',
    unit: 'piece',
    stock: '0',
    categoryId: '',
    image: '',
};

export function getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }
    return UI_STRINGS.common.alertErrorTitle;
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
