import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../api';
import { API_ENDPOINTS, STORAGE_KEYS, UI_STRINGS, formatUiString } from '../../constants';
import { colors, commonStyles } from '../../theme';
import type { AppNavigation, CartItem } from '../../types';
import {
    calculateCartonTotalQuantity,
    formatCurrency,
    formatCurrencyPerUnit,
    getCartItemCartons,
    getCartItemKey,
    getCartItemMinOrder,
    getCartItemUnitPrice,
    getEffectiveUnit,
    getErrorMessage,
} from './utils';

type CartScreenProps = {
    navigation: AppNavigation;
};

const BUYER_MAIN_UI = UI_STRINGS.main;

export function CartScreen({ navigation }: CartScreenProps): React.JSX.Element {
    const [cart, setCart] = useState<CartItem[]>([]);

    useEffect(() => {
        const load = async (): Promise<void> => {
            const saved = await AsyncStorage.getItem(STORAGE_KEYS.cart);
            if (saved) {
                setCart(JSON.parse(saved) as CartItem[]);
            }
        };

        void load();
        const unsubscribe = navigation.addListener?.('focus', (): void => {
            void load();
        });
        const noop = (): void => undefined;
        return unsubscribe || noop;
    }, [navigation]);

    const updateCart = async (newCart: CartItem[]): Promise<void> => {
        setCart(newCart);
        await AsyncStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(newCart));
    };

        const updateCartons = (itemKey: string, deltaCartons: number): void => {
            const updated = cart.map((item) => {
                    if (getCartItemKey(item) !== itemKey) {
                        return item;
                    }

                        const minOrder = getCartItemMinOrder(item);
                        const currentCartons = getCartItemCartons(item);
                        const nextCartons = currentCartons + deltaCartons;
                        if (nextCartons < 1) {
                            return item;
                        }

                        return {
                            ...item,
                            cartons: nextCartons,
                            minOrder,
                            quantity: calculateCartonTotalQuantity(nextCartons, minOrder),
                        };
                    });

            void updateCart(updated);
        };

            const remove = (itemKey: string): void => {
                void updateCart(cart.filter((item) => getCartItemKey(item) !== itemKey));
            };

            const hasLockedPrice = cart.some((item) => item.product.priceVisible === false);
            const total = hasLockedPrice
                ? 0
                : cart.reduce((sum, item) => sum + getCartItemUnitPrice(item) * item.quantity, 0);

            const placeOrder = async (): Promise<void> => {
                if (hasLockedPrice) {
                    return;
                }
                try {
                    await api.post<{ id: string }>(API_ENDPOINTS.resources.orders, {
                        items: cart.map((item) => ({
                            productId: item.product.id,
                            quantity: item.quantity,
                            ...(item.variant?.id ? { variantId: item.variant.id } : {}),
                            ...(item.remarks ? { remarks: item.remarks } : {}),
                        })),
                    });

                    await AsyncStorage.removeItem(STORAGE_KEYS.cart);
                    setCart([]);
                    Alert.alert(BUYER_MAIN_UI.cart.successTitle, BUYER_MAIN_UI.cart.orderPlaced);
                    navigation.navigate('Orders');
                } catch (error: unknown) {
                    Alert.alert(UI_STRINGS.common.alertErrorTitle, getErrorMessage(error));
                }
            };

            return (
                <View style={commonStyles.container}>
                    <View style={{ padding: 16 }}>
                        <Text style={[commonStyles.title, { fontSize: 22 }]}>{BUYER_MAIN_UI.cart.title}</Text>
                    </View>

                    {cart.length === 0 ? (
                        <View style={commonStyles.emptyState}>
                            <Text style={commonStyles.emptyIcon}>{BUYER_MAIN_UI.icons.cart}</Text>
                            <Text style={commonStyles.emptyText}>{BUYER_MAIN_UI.cart.emptyTitle}</Text>
                            <TouchableOpacity
                                style={[commonStyles.btnPrimary, { marginTop: 16 }]}
                                onPress={() => navigation.navigate('Browse')}
                            >
                                <Text style={commonStyles.btnText}>{BUYER_MAIN_UI.cart.browseProducts}</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <ScrollView style={{ flex: 1, padding: 16 }}>
                                            {cart.map((item) => {
                                                const itemKey = getCartItemKey(item);
                                                const unitPrice = getCartItemUnitPrice(item);
                                                const minOrder = getCartItemMinOrder(item);
                                                const cartons = getCartItemCartons(item);
                                                const unit = getEffectiveUnit(item.product, item.variant);

                                                return (
                                                    <View key={itemKey} style={[commonStyles.card, { flexDirection: 'row', gap: 12 }]}>
                                                        <View
                                                            style={{
                                                                backgroundColor: colors.bgSecondary,
                                                                width: 60,
                                                                height: 60,
                                                                borderRadius: 12,
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                            }}
                                                        >
                                    <Text style={{ fontSize: 28 }}>
                                                                {item.product.category?.icon || BUYER_MAIN_UI.icons.products}
                                                            </Text>
                                                        </View>
                                                        <View style={{ flex: 1 }}>
                                                            <Text
                                                                style={{ color: colors.textPrimary, fontWeight: '600', marginBottom: 2 }}
                                                                numberOfLines={1}
                                                            >
                                                                    {item.product.name}
                                                                </Text>
                                                                {item.variant && (
                                                                    <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 2 }}>
                                                                        {formatUiString(BUYER_MAIN_UI.cart.variationTemplate, {
                                                                            name: item.variant.name,
                                                                        })}
                                                                    </Text>
                                    )}
                                                                <Text style={{ color: colors.accentSecondary, fontWeight: '600' }}>
                                                                    {item.product.priceVisible === false
                                                                        ? BUYER_MAIN_UI.cart.lockedPriceLabel
                                                                        : formatCurrencyPerUnit(unitPrice, unit)}
                                                                </Text>
                                                                        <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>
                                                                            {formatUiString(BUYER_MAIN_UI.cart.cartonBreakdownTemplate, {
                                                                                cartons,
                                                                                minOrder,
                                                                                total: item.quantity,
                                                                                unit,
                                                                            })}
                                                                        </Text>
                                                                        {item.remarks ? (
                                                                            <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4 }}>
                                                                                {formatUiString(BUYER_MAIN_UI.cart.remarksTemplate, {
                                                                                    remarks: item.remarks,
                                                                                })}
                                                                            </Text>
                                                                        ) : null}
                                                                        <View style={[commonStyles.row, { gap: 12, marginTop: 8 }]}>
                                                                            <TouchableOpacity
                                                                                onPress={() => updateCartons(itemKey, -1)}
                                                                                style={{
                                                                                    width: 30,
                                                                                    height: 30,
                                                                                    backgroundColor: colors.bgPrimary,
                                                                                    borderRadius: 8,
                                                                                    alignItems: 'center',
                                                                                    justifyContent: 'center',
                                                                                    borderWidth: 1,
                                                                                    borderColor: colors.border,
                                                                                }}
                                                                            >
                                                                                <Text style={{ color: colors.textPrimary, fontSize: 16 }}>
                                                                                    {BUYER_MAIN_UI.cart.decrement}
                                                                                </Text>
                                                                            </TouchableOpacity>
                                                                            <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>
                                                                                {item.quantity}
                                                                            </Text>
                                                                            <TouchableOpacity
                                                                                onPress={() => updateCartons(itemKey, 1)}
                                                                                style={{
                                                                                    width: 30,
                                                                                    height: 30,
                                                                                    backgroundColor: colors.bgPrimary,
                                                                                    borderRadius: 8,
                                                                                    alignItems: 'center',
                                                                                    justifyContent: 'center',
                                                                                    borderWidth: 1,
                                                                                    borderColor: colors.border,
                                                                                }}
                                                                            >
                                                                                <Text style={{ color: colors.textPrimary, fontSize: 16 }}>
                                                                                    {BUYER_MAIN_UI.cart.increment}
                                                                                </Text>
                                                                            </TouchableOpacity>
                                                                        </View>
                                                                    </View>
                                                                    <View style={{ alignItems: 'flex-end' }}>
                                                                        <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 16 }}>
                                                                            {item.product.priceVisible === false
                                                                                ? BUYER_MAIN_UI.cart.lockedTotalPlaceholder
                                                                                : formatCurrency(unitPrice * item.quantity)}
                                                                        </Text>
                                                                        <TouchableOpacity onPress={() => remove(itemKey)} style={{ marginTop: 8 }}>
                                                                            <Text style={{ color: colors.danger }}>{BUYER_MAIN_UI.cart.removeIcon}</Text>
                                                                        </TouchableOpacity>
                                                                    </View>
                                                                </View>
                                                        );
                    })}

                                                        <View style={[commonStyles.card, { marginTop: 12 }]}>
                                                            <View style={commonStyles.spaceBetween}>
                                                                <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700' }}>
                                                                    {BUYER_MAIN_UI.cart.totalLabel}
                                                                </Text>
                                                                <Text style={{ color: colors.accentSecondary, fontSize: 22, fontWeight: '800' }}>
                                                                    {hasLockedPrice
                                                                        ? BUYER_MAIN_UI.cart.lockedTotalPlaceholder
                                                                        : formatCurrency(total)}
                                                                </Text>
                                                            </View>
                                                            <TouchableOpacity
                                                                style={[commonStyles.btnPrimary, { marginTop: 16 }, hasLockedPrice && { opacity: 0.55 }]}
                                                                onPress={() => {
                                                                    void placeOrder();
                                                                }}
                                                                disabled={hasLockedPrice}
                                                            >
                                                                <Text style={commonStyles.btnText}>{BUYER_MAIN_UI.cart.placeOrder}</Text>
                                                            </TouchableOpacity>
                                                            {hasLockedPrice && (
                                                                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 10 }}>
                                                                    {BUYER_MAIN_UI.cart.lockedItemsCheckoutMessage}
                                                                </Text>
                                                            )}
                                                        </View>
                                                    </ScrollView>
                                                )
                                            }
        </View>
                                    );
}
