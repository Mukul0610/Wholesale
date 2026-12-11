import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Alert,
    FlatList,
    RefreshControl,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { api } from '../../api';
import { API_ENDPOINTS, UI_STRINGS, formatUiString } from '../../constants';
import { colors, commonStyles } from '../../theme';
import type {
    AppNavigation,
    CartItem,
    CategoriesResponse,
    Category,
    Product,
    ProductsResponse,
    ProductVariant,
} from '../../types';
import { AddToCartModal } from './AddToCartModal';
import { BrowseProductCard } from './BrowseProductCard';
import { addItemToStoredCart, loadStoredCart } from './cartStorage';
import {
    filterAndSortProductsByPrice,
    getDefaultVariant,
    getEffectiveUnit,
    getErrorMessage,
    type PriceSortOrder,
} from './utils';

type BrowseScreenProps = {
    navigation: AppNavigation;
};

const BUYER_MAIN_UI = UI_STRINGS.main;

function getNextSortOrder(current: PriceSortOrder): PriceSortOrder {
    if (current === 'default') return 'asc';
    if (current === 'asc') return 'desc';
    return 'default';
}

function getSortLabel(order: PriceSortOrder): string {
    if (order === 'asc') return BUYER_MAIN_UI.browse.sortPriceAsc;
    if (order === 'desc') return BUYER_MAIN_UI.browse.sortPriceDesc;
    return BUYER_MAIN_UI.browse.sortDefault;
}

export function BrowseScreen({ navigation }: BrowseScreenProps): React.JSX.Element {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [search, setSearch] = useState('');
    const [selectedCat, setSelectedCat] = useState('');
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [priceSort, setPriceSort] = useState<PriceSortOrder>('default');
    const [refreshing, setRefreshing] = useState(false);
    const [cart, setCart] = useState<CartItem[]>([]);
    const [activeProduct, setActiveProduct] = useState<Product | null>(null);
    const [activeVariant, setActiveVariant] = useState<ProductVariant | null>(null);

    const fetchProducts = useCallback(async (): Promise<void> => {
        try {
            const params = new URLSearchParams();
            if (search) params.set('search', search);
            if (selectedCat) params.set('category', selectedCat);

            const query = params.toString();
            const url = query
                ? `${API_ENDPOINTS.resources.products}?${query}`
                : API_ENDPOINTS.resources.products;
            const data = await api.get<ProductsResponse>(url);
            setProducts(data.products);
        } catch (error: unknown) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, getErrorMessage(error));
        }
    }, [search, selectedCat]);

    const loadCart = useCallback(async (): Promise<void> => {
        const stored = await loadStoredCart();
        setCart(stored);
    }, []);

    useEffect(() => {
        api.get<CategoriesResponse>(API_ENDPOINTS.resources.categories)
            .then((data) => setCategories(data.categories))
            .catch(() => setCategories([]));

        void fetchProducts();
        void loadCart();

        const unsubscribe = navigation.addListener?.('focus', (): void => {
            void loadCart();
        });
        const noop = (): void => undefined;
        return unsubscribe || noop;
    }, [fetchProducts, loadCart, navigation]);

        const visibleProducts = useMemo(
            () => filterAndSortProductsByPrice(products, minPrice, maxPrice, priceSort),
            [products, minPrice, maxPrice, priceSort],
        );

            const handleConfirmAddToCart = async (cartons: number, remarks: string): Promise<void> => {
                if (!activeProduct) {
                    return;
                }
                const { updatedCart, addedQuantity } = await addItemToStoredCart(cart, {
                    product: activeProduct,
                    variant: activeVariant,
                    cartons,
                    remarks,
                });
                setCart(updatedCart);
                const unit = getEffectiveUnit(activeProduct, activeVariant);
                const itemName = activeVariant ? `${activeProduct.name} (${activeVariant.name})` : activeProduct.name;
                setActiveProduct(null);
                setActiveVariant(null);
                Alert.alert(
                    BUYER_MAIN_UI.browse.cartAddedTitle,
                    formatUiString(BUYER_MAIN_UI.browse.cartAddedTemplate, {
                        name: itemName,
                        quantity: addedQuantity,
                        unit,
                    }),
                );
            };

            const onRefresh = async (): Promise<void> => {
                setRefreshing(true);
                await fetchProducts();
                setRefreshing(false);
            };

            return (
                <View style={commonStyles.container}>
                        <View style={{ padding: 16, paddingBottom: 8 }}>
                            <View style={commonStyles.spaceBetween}>
                                <Text style={[commonStyles.title, { fontSize: 22 }]}>{BUYER_MAIN_UI.browse.title}</Text>
                                <TouchableOpacity onPress={() => navigation.navigate('Cart')} style={commonStyles.row}>
                                    <Text style={{ fontSize: 22 }}>{BUYER_MAIN_UI.icons.cart}</Text>
                                    {cart.length > 0 && (
                                        <View
                                            style={{
                                                backgroundColor: colors.accentPrimary,
                                                borderRadius: 10,
                                                paddingHorizontal: 6,
                                                paddingVertical: 2,
                                                marginLeft: 4,
                                            }}
                                        >
                                            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{cart.length}</Text>
                                        </View>
                                    )}
                                </TouchableOpacity>
                            </View>

                            <TextInput
                                style={[commonStyles.input, { marginTop: 10, marginBottom: 8 }]}
                                placeholder={BUYER_MAIN_UI.browse.searchPlaceholder}
                                placeholderTextColor={colors.textMuted}
                                value={search}
                                onChangeText={setSearch}
                                onSubmitEditing={() => {
                                    void fetchProducts();
                                }}
                            />

                            <View style={[commonStyles.row, { gap: 8, marginBottom: 6 }]}>
                                <TextInput
                                    testID="price-filter-min"
                                    style={[commonStyles.input, { flex: 1, marginBottom: 0, paddingVertical: 8, fontSize: 13 }]}
                                    keyboardType="numeric"
                                    placeholder={BUYER_MAIN_UI.browse.minPricePlaceholder}
                                    placeholderTextColor={colors.textMuted}
                                    value={minPrice}
                                    onChangeText={(text) => setMinPrice(text.replace(/[^0-9.]/g, ''))}
                                />
                                <TextInput
                                    testID="price-filter-max"
                                    style={[commonStyles.input, { flex: 1, marginBottom: 0, paddingVertical: 8, fontSize: 13 }]}
                                    keyboardType="numeric"
                                    placeholder={BUYER_MAIN_UI.browse.maxPricePlaceholder}
                                    placeholderTextColor={colors.textMuted}
                                    value={maxPrice}
                                    onChangeText={(text) => setMaxPrice(text.replace(/[^0-9.]/g, ''))}
                                />
                                <TouchableOpacity
                                    testID="price-sort-toggle"
                                    onPress={() => setPriceSort((prev) => getNextSortOrder(prev))}
                                    style={[commonStyles.btnSecondary, { paddingHorizontal: 10, paddingVertical: 9 }]}
                                >
                                    <Text style={{ color: colors.accentSecondary, fontSize: 12, fontWeight: '700' }}>
                                        {getSortLabel(priceSort)}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            style={{ maxHeight: 44, paddingHorizontal: 10, marginBottom: 8 }}
                        >
                            <TouchableOpacity
                                onPress={() => setSelectedCat('')}
                                style={{
                                    paddingHorizontal: 14,
                                    paddingVertical: 8,
                                    borderRadius: 20,
                                    marginHorizontal: 4,
                                    backgroundColor: selectedCat === '' ? 'rgba(108,92,231,0.2)' : colors.bgCard,
                                    borderWidth: 1,
                                    borderColor: selectedCat === '' ? colors.accentPrimary : colors.border,
                                }}
                            >
                                <Text
                                    style={{
                                        color: selectedCat === '' ? colors.accentSecondary : colors.textSecondary,
                                        fontSize: 13,
                                    }}
                                >
                                    {BUYER_MAIN_UI.browse.allCategory}
                                </Text>
                            </TouchableOpacity>
                            {categories.map((category) => (
                                <TouchableOpacity
                                    key={category.id}
                                    onPress={() => setSelectedCat(category.id)}
                                    style={{
                                        paddingHorizontal: 14,
                                        paddingVertical: 8,
                                        borderRadius: 20,
                                        marginHorizontal: 4,
                                        backgroundColor:
                                            selectedCat === category.id ? 'rgba(108,92,231,0.2)' : colors.bgCard,
                                        borderWidth: 1,
                                        borderColor: selectedCat === category.id ? colors.accentPrimary : colors.border,
                                    }}
                                >
                                    <Text
                                        style={{
                                            color:
                                                selectedCat === category.id
                                                    ? colors.accentSecondary
                                                    : colors.textSecondary,
                                            fontSize: 13,
                                        }}
                                    >
                                        {category.icon} {category.name}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>

                        <FlatList
                            data={visibleProducts}
                            renderItem={({ item }) => (
                                <BrowseProductCard
                                    item={item}
                                    onOpenProduct={(product, variant) =>
                                        navigation.navigate('ProductDetail', {
                                            product,
                                            ...(variant ? { selectedVariantId: variant.id } : {}),
                                        })
                                    }
                                    onRequestAddToCart={(product, variant) => {
                                        setActiveProduct(product);
                                        setActiveVariant(variant ?? getDefaultVariant(product));
                                    }}
                                />
                            )}
                            keyExtractor={(item) => item.id}
                            numColumns={2}
                            contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: 20 }}
                            refreshControl={
                                <RefreshControl
                                    refreshing={refreshing}
                                    onRefresh={() => {
                                        void onRefresh();
                                    }}
                                    tintColor={colors.accentPrimary}
                                />
                            }
                            ListEmptyComponent={
                                <View style={commonStyles.emptyState}>
                                    <Text style={commonStyles.emptyIcon}>{BUYER_MAIN_UI.icons.products}</Text>
                                    <Text style={commonStyles.emptyText}>{BUYER_MAIN_UI.browse.noProducts}</Text>
                                </View>
                            }
                        />

                        <AddToCartModal
                            visible={activeProduct !== null}
                            product={activeProduct}
                            variant={activeVariant}
                            onClose={() => {
                                setActiveProduct(null);
                                setActiveVariant(null);
                            }}
                            onConfirm={(cartons, remarks) => {
                                void handleConfirmAddToCart(cartons, remarks);
                            }}
                        />
                    </View>
                    );
}
