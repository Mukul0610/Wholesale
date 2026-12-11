import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { UI_STRINGS, formatUiString } from '../../constants';
import { colors, commonStyles } from '../../theme';
import type { AppNavigation, Product, ProductVariant } from '../../types';
import { AddToCartModal } from './AddToCartModal';
import { addItemToStoredCart, loadStoredCart } from './cartStorage';
import {
    formatCurrencyPerUnit,
    getDefaultVariant,
    getEffectiveMinOrder,
    getEffectivePrice,
    getEffectiveUnit,
} from './utils';

const DETAIL_UI = UI_STRINGS.main.productDetail;
const BROWSE_UI = UI_STRINGS.main.browse;

type ProductDetailScreenProps = {
    navigation: AppNavigation;
    route?: {
        params?: {
            product?: Product;
            selectedVariantId?: string;
        };
    };
};

function getVariantSizesText(variant: ProductVariant): string | null {
    if (variant.sizeStart && variant.sizeEnd) {
        return `${variant.sizeStart} - ${variant.sizeEnd}`;
    }
    if (Array.isArray(variant.sizes) && variant.sizes.length > 0) {
        return variant.sizes.join(', ');
    }
    return null;
}

function resolveInitialVariant(
    product: Product | undefined,
    variants: ProductVariant[],
    preferredId?: string,
): ProductVariant | null {
    if (!product) {
        return null;
    }
    const matched = preferredId ? variants.find((v) => v.id === preferredId) : undefined;
    return matched ?? getDefaultVariant(product);
}

function VariationCard(props: {
    variant: ProductVariant;
    product: Product;
    isSelected: boolean;
    onSelect: () => void;
}): React.JSX.Element {
    const price = getEffectivePrice(props.product, props.variant);
    const unit = getEffectiveUnit(props.product, props.variant);
    const minOrder = getEffectiveMinOrder(props.product, props.variant);
    const sizesText = getVariantSizesText(props.variant);

    return (
        <TouchableOpacity
            testID={`variation-option-${props.variant.id}`}
            onPress={props.onSelect}
            style={[
                commonStyles.card,
                {
                    borderColor: props.isSelected ? colors.accentPrimary : colors.border,
                    backgroundColor: props.isSelected ? 'rgba(108, 92, 231, 0.14)' : colors.bgCard,
                    marginBottom: 10,
                },
            ]}
        >
            <View style={commonStyles.spaceBetween}>
                <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 15 }}>
                    {props.variant.name}
                </Text>
                {props.isSelected && (
                    <Text
                        style={[
                            commonStyles.badge,
                            { backgroundColor: colors.accentPrimary, color: '#fff' },
                        ]}
                    >
                        {DETAIL_UI.selectedBadge}
                    </Text>
                )}
            </View>
            <Text style={{ color: colors.accentPrimary, fontWeight: '800', fontSize: 16, marginTop: 6 }}>
                {props.product.priceVisible === false
                    ? BROWSE_UI.priceLocked
                    : formatCurrencyPerUnit(price, unit)}
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4 }}>
                {formatUiString(DETAIL_UI.minOrderTemplate, { count: minOrder, unit })}
            </Text>
            {sizesText && (
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>
                    {formatUiString(DETAIL_UI.sizesTemplate, { sizes: sizesText })}
                </Text>
            )}
        </TouchableOpacity>
    );
}

function ProductSummaryCard(props: {
    product: Product;
    displayPrice: number;
    displayUnit: string;
    displayMinOrder: number;
}): React.JSX.Element {
    const { product, displayPrice, displayUnit, displayMinOrder } = props;
    const isLocked = product.priceVisible === false;

    return (
        <View style={commonStyles.card}>
            <Text
                testID="detail-top-price"
                style={{ color: colors.accentPrimary, fontWeight: '800', fontSize: 24, marginBottom: 6 }}
            >
                {isLocked ? BROWSE_UI.priceLocked : formatCurrencyPerUnit(displayPrice, displayUnit)}
            </Text>
            <Text style={[commonStyles.title, { fontSize: 22, marginBottom: 4 }]}>{product.name}</Text>
            <Text style={{ color: colors.accentSecondary, fontSize: 12, fontWeight: '600', marginBottom: 8 }}>
                {product.category?.name}
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                {formatUiString(DETAIL_UI.minOrderTemplate, { count: displayMinOrder, unit: displayUnit })}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 4 }}>
                {formatUiString(DETAIL_UI.sellerTemplate, { name: product.seller?.name || '' })}
            </Text>
            {product.description ? (
                <View style={{ marginTop: 12 }}>
                    <Text style={{ color: colors.textPrimary, fontWeight: '700', marginBottom: 4 }}>
                        {DETAIL_UI.descriptionTitle}
                    </Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 14 }}>{product.description}</Text>
                </View>
            ) : null}
        </View>
    );
}

export function ProductDetailScreen({ navigation, route }: ProductDetailScreenProps): React.JSX.Element {
    const product = route?.params?.product;
    const variants = useMemo(() => (Array.isArray(product?.variants) ? product.variants : []), [product]);
    const initialVariant = useMemo(
        () => resolveInitialVariant(product, variants, route?.params?.selectedVariantId),
        [product, route?.params?.selectedVariantId, variants],
    );

    const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(initialVariant);
    const [modalVisible, setModalVisible] = useState(false);

    if (!product) {
        return (
            <View style={commonStyles.container}>
                <View style={commonStyles.emptyState}>
                    <Text style={commonStyles.emptyText}>{BROWSE_UI.noProducts}</Text>
                </View>
            </View>
        );
    }

    const activeVariant = selectedVariant ?? initialVariant;
    const displayPrice = getEffectivePrice(product, activeVariant);
    const displayUnit = getEffectiveUnit(product, activeVariant);
    const displayMinOrder = getEffectiveMinOrder(product, activeVariant);
    const isLocked = product.priceVisible === false;

    const handleConfirmAddToCart = async (cartons: number, remarks: string): Promise<void> => {
        const currentCart = await loadStoredCart();
        const { addedQuantity } = await addItemToStoredCart(currentCart, {
            product,
            variant: activeVariant,
            cartons,
            remarks,
        });
        setModalVisible(false);
        const itemLabel = activeVariant ? `${product.name} (${activeVariant.name})` : product.name;
        Alert.alert(
            BROWSE_UI.cartAddedTitle,
            formatUiString(BROWSE_UI.cartAddedTemplate, {
                name: itemLabel,
                quantity: addedQuantity,
                unit: displayUnit,
            }),
        );
    };

    return (
        <View style={commonStyles.container}>
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
                <View style={[commonStyles.spaceBetween, { marginBottom: 14 }]}>
                    <TouchableOpacity onPress={() => navigation.goBack?.()}>
                        <Text style={{ color: colors.accentSecondary, fontWeight: '700', fontSize: 15 }}>
                            {DETAIL_UI.back}
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => navigation.navigate('Cart')}>
                        <Text style={{ fontSize: 22 }}>{UI_STRINGS.main.icons.cart}</Text>
                    </TouchableOpacity>
                </View>

                <ProductSummaryCard
                    product={product}
                    displayPrice={displayPrice}
                    displayUnit={displayUnit}
                    displayMinOrder={displayMinOrder}
                />

                {variants.length > 0 && (
                    <View style={{ marginTop: 4 }}>
                        <Text style={[commonStyles.title, { fontSize: 18 }]}>{DETAIL_UI.variationsTitle}</Text>
                        {variants.map((variant) => (
                            <VariationCard
                                key={variant.id}
                                variant={variant}
                                product={product}
                                isSelected={activeVariant?.id === variant.id}
                                onSelect={() => setSelectedVariant(variant)}
                            />
                        ))}
                    </View>
                )}

                <TouchableOpacity
                    testID="detail-add-to-cart"
                    style={[commonStyles.btnPrimary, { marginTop: 12 }, isLocked && { opacity: 0.55 }]}
                    disabled={isLocked}
                    onPress={() => setModalVisible(true)}
                >
                    <Text style={commonStyles.btnText}>
                        {isLocked ? BROWSE_UI.requestAccess : DETAIL_UI.addToCart}
                    </Text>
                </TouchableOpacity>
            </ScrollView>

            <AddToCartModal
                visible={modalVisible}
                product={product}
                variant={activeVariant}
                onClose={() => setModalVisible(false)}
                onConfirm={(cartons, remarks) => {
                    void handleConfirmAddToCart(cartons, remarks);
                }}
            />
        </View>
    );
}
