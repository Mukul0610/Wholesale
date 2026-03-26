import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { api } from '../../api';
import { API_ENDPOINTS, UI_STRINGS } from '../../constants';
import { colors, commonStyles } from '../../theme';
import type {
    AppNavigation,
    CategoriesResponse,
    Category,
    Order,
    OrdersResponse,
    Product,
    ProductsResponse,
} from '../../types';
import {
    INITIAL_PRODUCT_FORM,
    SELLER_MAIN_UI,
    type ProductForm,
    formatCurrency,
    getErrorMessage,
} from './utils';
import { ProductCard, ProductModal, ProductStatsCards } from './ProductsScreenParts';

type ProductsScreenProps = {
    navigation: AppNavigation;
};

type ProductStats = {
    icon: string;
    value: string | number;
    label: string;
};

function toEditForm(product: Product): ProductForm {
    return {
        name: product.name,
        description: product.description,
        price: String(product.price),
        minOrder: String(product.minOrder),
        unit: product.unit,
        stock: String(product.stock),
        categoryId: product.category.id,
        image: product.image || '',
    };
}

export function ProductsScreen({ navigation }: ProductsScreenProps): React.JSX.Element {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [editId, setEditId] = useState<string | null>(null);
    const [form, setForm] = useState<ProductForm>(INITIAL_PRODUCT_FORM);

    const fetchData = useCallback(async (): Promise<void> => {
        try {
            const [productsData, categoriesData, ordersData] = await Promise.all([
                api.get<ProductsResponse>(`${API_ENDPOINTS.resources.products}?sellerId=me`),
                api.get<CategoriesResponse>(API_ENDPOINTS.resources.categories),
                api.get<OrdersResponse>(API_ENDPOINTS.resources.orders),
            ]);

            setProducts(productsData.products);
            setCategories(categoriesData.categories);
            setOrders(ordersData.orders);
        } catch {
            setProducts([]);
            setCategories([]);
            setOrders([]);
        }
    }, []);

    useEffect(() => {
        void fetchData();
        const unsubscribe = navigation.addListener?.('focus', (): void => {
            void fetchData();
        });
        const noop = (): void => undefined;
        return unsubscribe || noop;
    }, [fetchData, navigation]);

    const onRefresh = async (): Promise<void> => {
        setRefreshing(true);
        await fetchData();
        setRefreshing(false);
    };

    const openAdd = (): void => {
        setEditId(null);
        setForm(INITIAL_PRODUCT_FORM);
        setShowModal(true);
    };

    const openEdit = (product: Product): void => {
        setEditId(product.id);
        setForm(toEditForm(product));
        setShowModal(true);
    };

    const updateForm = <T extends keyof ProductForm>(key: T, value: ProductForm[T]): void => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const handleSave = async (): Promise<void> => {
        try {
            if (editId) {
                await api.put<Product>(`${API_ENDPOINTS.resources.products}/${editId}`, form);
            } else {
                await api.post<Product>(API_ENDPOINTS.resources.products, form);
            }

            setShowModal(false);
            await fetchData();
            Alert.alert(
                SELLER_MAIN_UI.products.successTitle,
                editId
                    ? SELLER_MAIN_UI.products.productUpdated
                    : SELLER_MAIN_UI.products.productCreated,
            );
        } catch (error: unknown) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, getErrorMessage(error));
        }
    };

    const handleDelete = (id: string): void => {
        Alert.alert(SELLER_MAIN_UI.products.deleteTitle, SELLER_MAIN_UI.products.deleteConfirm, [
            { text: SELLER_MAIN_UI.products.cancelAction, style: 'cancel' },
            {
                text: SELLER_MAIN_UI.products.deleteAction,
                style: 'destructive',
                onPress: async (): Promise<void> => {
                    try {
                        await api.delete<Product>(`${API_ENDPOINTS.resources.products}/${id}`);
                        await fetchData();
                    } catch {
                        return;
                    }
                },
            },
        ]);
    };

    const revenue = orders.reduce((sum, order) => sum + order.total, 0);
    const totalStock = products.reduce((sum, product) => sum + product.stock, 0);
    const stats: ProductStats[] = [
        { icon: '📦', value: products.length, label: SELLER_MAIN_UI.products.statsProducts },
        { icon: '📋', value: orders.length, label: SELLER_MAIN_UI.products.statsOrders },
        { icon: '💰', value: formatCurrency(revenue), label: SELLER_MAIN_UI.products.statsRevenue },
        { icon: '📊', value: totalStock, label: SELLER_MAIN_UI.products.statsStock },
    ];

    return (
        <View style={commonStyles.container}>
            <ScrollView
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => {
                            void onRefresh();
                        }}
                        tintColor={colors.accentPrimary}
                    />
                }
            >
                <View style={{ padding: 16 }}>
                    <View style={commonStyles.spaceBetween}>
                        <Text style={[commonStyles.title, { fontSize: 22 }]}>
                            {SELLER_MAIN_UI.products.title}
                        </Text>
                        <TouchableOpacity
                            style={[commonStyles.btnPrimary, { paddingVertical: 10, paddingHorizontal: 16 }]}
                            onPress={openAdd}
                        >
                            <Text style={[commonStyles.btnText, { fontSize: 13 }]}>
                                {SELLER_MAIN_UI.products.addButton}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    <ProductStatsCards stats={stats} />

                    {products.length === 0 ? (
                        <View style={commonStyles.emptyState}>
                            <Text style={commonStyles.emptyIcon}>📦</Text>
                            <Text style={commonStyles.emptyText}>{SELLER_MAIN_UI.products.noProducts}</Text>
                        </View>
                    ) : (
                        products.map((product) => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                onEdit={openEdit}
                                onDelete={handleDelete}
                            />
                        ))
                    )}
                </View>
            </ScrollView>

            <ProductModal
                visible={showModal}
                editId={editId}
                categories={categories}
                form={form}
                onChange={updateForm}
                onSave={() => {
                    void handleSave();
                }}
                onCancel={() => setShowModal(false)}
            />
        </View>
    );
}
