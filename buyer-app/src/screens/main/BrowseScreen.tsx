import React, { useCallback, useEffect, useState } from 'react';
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
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../api';
import { API_ENDPOINTS, STORAGE_KEYS, UI_STRINGS, formatUiString } from '../../constants';
import { colors, commonStyles } from '../../theme';
import type { AppNavigation, CartItem, CategoriesResponse, Category, Product, ProductsResponse } from '../../types';
import { formatCurrencyPerUnit, getErrorMessage } from './utils';

type BrowseScreenProps = {
    navigation: AppNavigation;
};

const BUYER_MAIN_UI = UI_STRINGS.main;

export function BrowseScreen({ navigation }: BrowseScreenProps): React.JSX.Element {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [search, setSearch] = useState('');
    const [selectedCat, setSelectedCat] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const [cart, setCart] = useState<CartItem[]>([]);

    const fetchProducts = useCallback(async (): Promise<void> => {
        try {
            const params = new URLSearchParams();
            if (search) {
                params.set('search', search);
            }
            if (selectedCat) {
                params.set('category', selectedCat);
            }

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
        const saved = await AsyncStorage.getItem(STORAGE_KEYS.cart);
        if (saved) {
            setCart(JSON.parse(saved) as CartItem[]);
        }
    }, []);

    useEffect(() => {
        api.get<CategoriesResponse>(API_ENDPOINTS.resources.categories)
            .then((data) => {
                setCategories(data.categories);
            })
            .catch(() => {
                setCategories([]);
            });

        void fetchProducts();
        void loadCart();

        const unsubscribe = navigation.addListener?.('focus', (): void => {
            void loadCart();
        });
        const noop = (): void => undefined;
        return unsubscribe || noop;
    }, [fetchProducts, loadCart, navigation]);

    const addToCart = async (product: Product): Promise<void> => {
        const updated = [...cart];
        const idx = updated.findIndex((item) => item.product.id === product.id);

        if (idx >= 0) {
            updated[idx].quantity += product.minOrder;
        } else {
            updated.push({ product, quantity: product.minOrder });
        }

        setCart(updated);
        await AsyncStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(updated));
        Alert.alert(
            BUYER_MAIN_UI.browse.cartAddedTitle,
            formatUiString(BUYER_MAIN_UI.browse.cartAddedTemplate, { name: product.name }),
        );
    };

    const onRefresh = async (): Promise<void> => {
        setRefreshing(true);
        await fetchProducts();
        setRefreshing(false);
    };

    const renderProduct = ({ item }: { item: Product }): React.JSX.Element => (
        <TouchableOpacity
            style={[commonStyles.card, { flex: 1, margin: 6, maxWidth: '48%' }]}
            onPress={() => navigation.navigate('ProductDetail', { product: item })}
        >
            <View
                style={{
                    backgroundColor: colors.bgSecondary,
                    borderRadius: 12,
                    height: 120,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                }}
            >
                <Text style={{ fontSize: 40 }}>{item.category?.icon || BUYER_MAIN_UI.icons.products}</Text>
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
                style={{ color: colors.textPrimary, fontWeight: '600', fontSize: 15, marginBottom: 4 }}
                numberOfLines={2}
            >
                {item.name}
            </Text>
            {item.priceVisible === false ? (
                <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '600' }}>
                    {BUYER_MAIN_UI.browse.priceLocked}
                </Text>
            ) : (
                <Text style={{ color: colors.accentPrimary, fontWeight: '800', fontSize: 18 }}>
                    {formatCurrencyPerUnit(item.price, item.unit)}
                </Text>
            )}
            <View style={[commonStyles.spaceBetween, { marginTop: 8 }]}>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {formatUiString(BUYER_MAIN_UI.browse.minTemplate, { count: item.minOrder })}
                </Text>
                <Text style={{ color: item.stock > 0 ? colors.success : colors.danger, fontSize: 12 }}>
                    {item.stock > 0
                        ? formatUiString(BUYER_MAIN_UI.browse.stockTemplate, { count: item.stock })
                        : BUYER_MAIN_UI.browse.outOfStock}
                </Text>
            </View>
            {item.stock > 0 && (
                <TouchableOpacity
                    style={[
                        commonStyles.btnPrimary,
                        { marginTop: 10, paddingVertical: 10 },
                        item.priceVisible === false && { opacity: 0.55 },
                    ]}
                    onPress={() => {
                        if (item.priceVisible === false) {
                            return;
                        }
                        void addToCart(item);
                    }}
                    disabled={item.priceVisible === false}
                >
                    <Text style={[commonStyles.btnText, { fontSize: 13 }]}>
                        {item.priceVisible === false
                            ? BUYER_MAIN_UI.browse.requestAccess
                            : BUYER_MAIN_UI.browse.addToCart}
                    </Text>
                </TouchableOpacity>
            )}
        </TouchableOpacity>
    );

    return (
        <View style={commonStyles.container}>
            <View style={{ padding: 16 }}>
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
                    style={[commonStyles.input, { marginTop: 12 }]}
                    placeholder={BUYER_MAIN_UI.browse.searchPlaceholder}
                    placeholderTextColor={colors.textMuted}
                    value={search}
                    onChangeText={setSearch}
                    onSubmitEditing={() => {
                        void fetchProducts();
                    }}
                />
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
                data={products}
                renderItem={renderProduct}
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
        </View>
    );
}
