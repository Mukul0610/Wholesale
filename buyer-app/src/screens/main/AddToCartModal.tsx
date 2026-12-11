import React, { useEffect, useState } from 'react';
import { Modal, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { UI_STRINGS, formatUiString } from '../../constants';
import { colors, commonStyles } from '../../theme';
import type { Product, ProductVariant } from '../../types';
import {
    calculateCartonTotalQuantity,
    formatCurrencyPerUnit,
    getEffectiveMinOrder,
    getEffectivePrice,
    getEffectiveUnit,
    parseNaturalNumber,
} from './utils';

const MODAL_UI = UI_STRINGS.main.addToCartModal;
const CART_UI = UI_STRINGS.main.cart;

type AddToCartModalProps = {
    visible: boolean;
    product: Product | null;
    variant: ProductVariant | null;
    onClose: () => void;
    onConfirm: (cartons: number, remarks: string) => void;
};

function sanitizeNaturalInput(value: string): string {
    const digitsOnly = value.replace(/[^0-9]/g, '');
    return digitsOnly.replace(/^0+/, '');
}

export function AddToCartModal({
    visible,
    product,
    variant,
    onClose,
    onConfirm,
}: AddToCartModalProps): React.JSX.Element | null {
    const [cartonInput, setCartonInput] = useState('1');
    const [remarks, setRemarks] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (visible) {
            setCartonInput('1');
            setRemarks('');
            setError('');
        }
    }, [visible, product?.id, variant?.id]);

    if (!visible || !product) {
        return null;
    }

    const minOrder = getEffectiveMinOrder(product, variant);
    const unitPrice = getEffectivePrice(product, variant);
    const unit = getEffectiveUnit(product, variant);
    const parsedCartons = parseNaturalNumber(cartonInput);
    const totalQuantity = parsedCartons ? calculateCartonTotalQuantity(parsedCartons, minOrder) : 0;
    const estimatedTotal = totalQuantity * unitPrice;

    const adjustCartons = (delta: number): void => {
        const current = parsedCartons ?? 1;
        const next = Math.max(1, current + delta);
        setCartonInput(String(next));
        setError('');
    };

    const handleConfirm = (): void => {
        const validCartons = parseNaturalNumber(cartonInput);
        if (!validCartons) {
            setError(MODAL_UI.naturalNumberError);
            return;
        }
        onConfirm(validCartons, remarks.trim());
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View
                style={{
                    flex: 1,
                    backgroundColor: 'rgba(0, 0, 0, 0.72)',
                    justifyContent: 'center',
                    padding: 20,
                }}
            >
                <View style={[commonStyles.card, { marginBottom: 0 }]}>
                    <Text style={[commonStyles.title, { fontSize: 20 }]}>{MODAL_UI.title}</Text>
                    <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 16 }}>
                        {product.name}
                    </Text>
                    {variant && (
                        <Text style={{ color: colors.accentSecondary, fontSize: 13, marginTop: 2 }}>
                            {variant.name}
                        </Text>
                    )}
                    <Text style={{ color: colors.accentPrimary, fontWeight: '800', fontSize: 18, marginTop: 6 }}>
                        {formatCurrencyPerUnit(unitPrice, unit)}
                    </Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4, marginBottom: 14 }}>
                        {formatUiString(MODAL_UI.minOrderInfoTemplate, { minOrder, unit })}
                    </Text>

                    <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 6 }}>
                        {MODAL_UI.cartonLabel}
                    </Text>
                    <View style={[commonStyles.row, { gap: 10, marginBottom: 10 }]}>
                        <TouchableOpacity
                            testID="carton-decrement"
                            onPress={() => adjustCartons(-1)}
                            style={[commonStyles.btnSecondary, { paddingHorizontal: 16, paddingVertical: 10 }]}
                        >
                            <Text style={commonStyles.btnTextSecondary}>{CART_UI.decrement}</Text>
                        </TouchableOpacity>
                        <TextInput
                            testID="carton-quantity-input"
                            style={[commonStyles.input, { flex: 1, marginBottom: 0, textAlign: 'center' }]}
                            keyboardType="number-pad"
                            placeholder={MODAL_UI.cartonPlaceholder}
                            placeholderTextColor={colors.textMuted}
                            value={cartonInput}
                            onChangeText={(text) => {
                                setCartonInput(sanitizeNaturalInput(text));
                                setError('');
                            }}
                        />
                        <TouchableOpacity
                            testID="carton-increment"
                            onPress={() => adjustCartons(1)}
                            style={[commonStyles.btnSecondary, { paddingHorizontal: 16, paddingVertical: 10 }]}
                        >
                            <Text style={commonStyles.btnTextSecondary}>{CART_UI.increment}</Text>
                        </TouchableOpacity>
                    </View>

                    {error.length > 0 && <Text style={commonStyles.errorText}>{error}</Text>}

                    {parsedCartons !== null && (
                        <View
                            style={{
                                backgroundColor: colors.bgSecondary,
                                borderRadius: 12,
                                padding: 12,
                                marginBottom: 12,
                                borderWidth: 1,
                                borderColor: colors.border,
                            }}
                        >
                            <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 14 }}>
                                {formatUiString(MODAL_UI.totalQuantityTemplate, {
                                    cartons: parsedCartons,
                                    minOrder,
                                    total: totalQuantity,
                                    unit,
                                })}
                            </Text>
                            <Text style={{ color: colors.accentSecondary, fontWeight: '700', fontSize: 14, marginTop: 4 }}>
                                {formatUiString(MODAL_UI.estimatedTotalTemplate, {
                                    amount: estimatedTotal.toLocaleString(),
                                })}
                            </Text>
                        </View>
                    )}

                    <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 6 }}>
                        {MODAL_UI.remarksLabel}
                    </Text>
                    <TextInput
                        testID="cart-remarks-input"
                        style={[commonStyles.input, { minHeight: 72, textAlignVertical: 'top' }]}
                        multiline
                        placeholder={MODAL_UI.remarksPlaceholder}
                        placeholderTextColor={colors.textMuted}
                        value={remarks}
                        onChangeText={setRemarks}
                    />

                    <View style={[commonStyles.row, { gap: 10, marginTop: 6 }]}>
                        <TouchableOpacity
                            style={[commonStyles.btnSecondary, { flex: 1 }]}
                            onPress={onClose}
                        >
                            <Text style={commonStyles.btnTextSecondary}>{MODAL_UI.cancel}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            testID="confirm-add-to-cart"
                            style={[commonStyles.btnPrimary, { flex: 1 }]}
                            onPress={handleConfirm}
                        >
                            <Text style={commonStyles.btnText}>{MODAL_UI.confirm}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}
