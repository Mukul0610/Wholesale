import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../../constants';
import type { CartItem, Product, ProductVariant } from '../../types';
import {
    calculateCartonTotalQuantity,
    getCartItemCartons,
    getCartItemKey,
    getEffectiveMinOrder,
    getEffectivePrice,
} from './utils';

export type AddCartItemParams = {
    product: Product;
    variant?: ProductVariant | null;
    cartons: number;
    remarks: string;
};

export async function loadStoredCart(): Promise<CartItem[]> {
    const saved = await AsyncStorage.getItem(STORAGE_KEYS.cart);
    if (!saved) {
        return [];
    }
    return JSON.parse(saved) as CartItem[];
}

export async function saveStoredCart(items: CartItem[]): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(items));
}

export async function addItemToStoredCart(
    currentCart: CartItem[],
    params: AddCartItemParams,
): Promise<{ updatedCart: CartItem[]; addedQuantity: number }> {
    const minOrder = getEffectiveMinOrder(params.product, params.variant);
    const unitPrice = getEffectivePrice(params.product, params.variant);
    const addedQuantity = calculateCartonTotalQuantity(params.cartons, minOrder);
    const trimmedRemarks = params.remarks.trim();
    const targetKey = getCartItemKey({ product: params.product, variant: params.variant ?? null });

    const updated = [...currentCart];
    const idx = updated.findIndex((item) => getCartItemKey(item) === targetKey);

    if (idx >= 0) {
        const existing = updated[idx];
        const nextCartons = getCartItemCartons(existing) + params.cartons;
        const nextQuantity = calculateCartonTotalQuantity(nextCartons, minOrder);
        updated[idx] = {
            ...existing,
            variant: params.variant ?? existing.variant ?? null,
            cartons: nextCartons,
            minOrder,
            unitPrice,
            quantity: nextQuantity,
            remarks: trimmedRemarks || existing.remarks,
        };
    } else {
        const nextItem: CartItem = {
            product: params.product,
            variant: params.variant ?? null,
            cartons: params.cartons,
            minOrder,
            unitPrice,
            quantity: addedQuantity,
        };
        if (trimmedRemarks) {
            nextItem.remarks = trimmedRemarks;
        }
        updated.push(nextItem);
    }

    await saveStoredCart(updated);
    return { updatedCart: updated, addedQuantity };
}
