import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { UI_STRINGS, formatUiString } from '../../constants';
import { colors, commonStyles } from '../../theme';
import type { Product, ProductVariant } from '../../types';
import {
    formatCurrencyPerUnit,
    getEffectiveMinOrder,
    getEffectivePrice,
    getEffectiveUnit,
} from './utils';

const BUYER_MAIN_UI = UI_STRINGS.main;

type BrowseProductCardProps = {
    item: Product;
    onOpenProduct: (product: Product, variant?: ProductVariant) => void;
    onRequestAddToCart: (product: Product, variant?: ProductVariant) => void;
};

export function BrowseProductCard({
    item,
    onOpenProduct,
    onRequestAddToCart,
}: BrowseProductCardProps): React.JSX.Element {
    const variants = Array.isArray(item.variants) ? item.variants : [];
    const firstVariant = variants[0];
    const displayPrice = getEffectivePrice(item, firstVariant);
    const displayUnit = getEffectiveUnit(item, firstVariant);
    const displayMinOrder = getEffectiveMinOrder(item, firstVariant);
    const isLocked = item.priceVisible === false;

    return (
        <TouchableOpacity
            style={[commonStyles.card, { flex: 1, margin: 6, maxWidth: '48%' }]}
            onPress={() => onOpenProduct(item, firstVariant)}
        >
            <View style={{ marginBottom: 8 }}>
                {isLocked ? (
                    <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '600' }}>
                        {BUYER_MAIN_UI.browse.priceLocked}
                    </Text>
                ) : (
                    <Text
                        testID={`product-top-price-${item.id}`}
                        style={{ color: colors.accentPrimary, fontWeight: '800', fontSize: 18 }}
                    >
                        {formatCurrencyPerUnit(displayPrice, displayUnit)}
                    </Text>
                )}
            </View>

            <View
                style={{
                    backgroundColor: colors.bgSecondary,
                    borderRadius: 12,
                    height: 110,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 10,
                }}
            >
                <Text style={{ fontSize: 38 }}>{item.category?.icon || BUYER_MAIN_UI.icons.products}</Text>
            </View>

            <Text
                style={{
                    color: colors.accentSecondary,
                    fontSize: 11,
                    fontWeight: '600',
                    textTransform: 'uppercase',
                    marginBottom: 4,
                }}
            >
                {item.category?.name}
            </Text>

            <Text
                style={{ color: colors.textPrimary, fontWeight: '600', fontSize: 15, marginBottom: 6 }}
                numberOfLines={2}
            >
                {item.name}
            </Text>

            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                {formatUiString(BUYER_MAIN_UI.browse.minTemplate, { count: displayMinOrder })}
            </Text>

            {variants.length > 0 && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {variants.slice(0, 3).map((variant) => (
                        <TouchableOpacity
                            key={variant.id}
                            testID={`card-variant-${item.id}-${variant.id}`}
                            onPress={() => onOpenProduct(item, variant)}
                            style={{
                                paddingHorizontal: 8,
                                paddingVertical: 4,
                                borderRadius: 12,
                                backgroundColor: colors.bgSecondary,
                                borderWidth: 1,
                                borderColor: colors.border,
                            }}
                        >
                            <Text style={{ color: colors.accentSecondary, fontSize: 11, fontWeight: '600' }}>
                                {variant.name}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            <TouchableOpacity
                style={[
                    commonStyles.btnPrimary,
                    { marginTop: 10, paddingVertical: 10 },
                    isLocked && { opacity: 0.55 },
                ]}
                onPress={() => {
                    if (isLocked) {
                        return;
                    }
                    onRequestAddToCart(item, firstVariant);
                }}
                disabled={isLocked}
            >
                <Text style={[commonStyles.btnText, { fontSize: 13 }]}>
                    {isLocked ? BUYER_MAIN_UI.browse.requestAccess : BUYER_MAIN_UI.browse.addToCart}
                </Text>
            </TouchableOpacity>
        </TouchableOpacity>
    );
}
