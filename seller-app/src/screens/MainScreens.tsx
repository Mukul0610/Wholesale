import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, ScrollView, RefreshControl, Alert, Modal } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../api';
import { API_ENDPOINTS, STORAGE_KEYS, UI_STRINGS, formatUiString } from '../constants';
import type { Category, Order, Product } from '../types';
import { colors, commonStyles, statusColor } from '../theme';

const SELLER_MAIN_UI = UI_STRINGS.main;

// ==== DASHBOARD / PRODUCTS ====
export function ProductsScreen({ navigation }: { navigation: any }) {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [editId, setEditId] = useState<string | null>(null);
    const [form, setForm] = useState({
        name: '', description: '', price: '', minOrder: '1', unit: 'piece', stock: '0', categoryId: '', image: '',
    });
    const [orders, setOrders] = useState<Order[]>([]);

    const fetchData = useCallback(async () => {
        try {
            const [prodData, catData, ordData] = await Promise.all([
                api.get(`${API_ENDPOINTS.resources.products}?sellerId=me`),
                api.get(API_ENDPOINTS.resources.categories),
                api.get(API_ENDPOINTS.resources.orders),
            ]);
            setProducts(prodData.products);
            setCategories(catData.categories);
            setOrders(ordData.orders);
        } catch { }
    }, []);

    useEffect(() => {
        fetchData();
        const unsubscribe = navigation.addListener('focus', fetchData);
        return unsubscribe;
    }, [fetchData, navigation]);

    const onRefresh = async () => { setRefreshing(true); await fetchData(); setRefreshing(false); };

    const openAdd = () => {
        setEditId(null);
        setForm({ name: '', description: '', price: '', minOrder: '1', unit: 'piece', stock: '0', categoryId: '', image: '' });
        setShowModal(true);
    };

    const openEdit = (p: Product) => {
        setEditId(p.id);
        setForm({
            name: p.name, description: p.description, price: String(p.price), minOrder: String(p.minOrder),
            unit: p.unit, stock: String(p.stock), categoryId: p.category.id, image: p.image || ''
        });
        setShowModal(true);
    };

    const handleSave = async () => {
        try {
            if (editId) {
                await api.put(`${API_ENDPOINTS.resources.products}/${editId}`, form);
            } else {
                await api.post(API_ENDPOINTS.resources.products, form);
            }
            setShowModal(false);
            fetchData();
            Alert.alert(
                SELLER_MAIN_UI.products.successTitle,
                editId ? SELLER_MAIN_UI.products.productUpdated : SELLER_MAIN_UI.products.productCreated,
            );
        } catch (err: any) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, err.message);
        }
    };

    const handleDelete = (id: string) => {
        Alert.alert(SELLER_MAIN_UI.products.deleteTitle, SELLER_MAIN_UI.products.deleteConfirm, [
            { text: SELLER_MAIN_UI.products.cancelAction, style: 'cancel' },
            {
                text: SELLER_MAIN_UI.products.deleteAction, style: 'destructive', onPress: async () => {
                    try { await api.delete(`${API_ENDPOINTS.resources.products}/${id}`); fetchData(); } catch { }
                }
            },
        ]);
    };

    const revenue = orders.reduce((s, o) => s + o.total, 0);
    const totalStock = products.reduce((s, p) => s + p.stock, 0);

    return (
        <View style={commonStyles.container}>
            <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accentPrimary} />}>
                <View style={{ padding: 16 }}>
                    <View style={commonStyles.spaceBetween}>
                        <Text style={[commonStyles.title, { fontSize: 22 }]}>{SELLER_MAIN_UI.products.title}</Text>
                        <TouchableOpacity style={[commonStyles.btnPrimary, { paddingVertical: 10, paddingHorizontal: 16 }]}
                            onPress={openAdd}>
                            <Text style={[commonStyles.btnText, { fontSize: 13 }]}>{SELLER_MAIN_UI.products.addButton}</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Stats */}
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 16, marginBottom: 16 }}>
                        {[
                            { icon: '📦', value: products.length, label: SELLER_MAIN_UI.products.statsProducts },
                            { icon: '📋', value: orders.length, label: SELLER_MAIN_UI.products.statsOrders },
                            { icon: '💰', value: `₹${revenue.toLocaleString()}`, label: SELLER_MAIN_UI.products.statsRevenue },
                            { icon: '📊', value: totalStock, label: SELLER_MAIN_UI.products.statsStock },
                        ].map((stat, i) => (
                            <View key={i} style={[commonStyles.card, { marginRight: 12, minWidth: 130, marginBottom: 0 }]}>
                                <Text style={{ fontSize: 20, marginBottom: 4 }}>{stat.icon}</Text>
                                <Text style={{ color: colors.accentSecondary, fontSize: 20, fontWeight: '800' }}>{stat.value}</Text>
                                <Text style={{ color: colors.textMuted, fontSize: 12 }}>{stat.label}</Text>
                            </View>
                        ))}
                    </ScrollView>

                    {/* Product List */}
                    {products.length === 0 ? (
                        <View style={commonStyles.emptyState}>
                            <Text style={commonStyles.emptyIcon}>📦</Text>
                            <Text style={commonStyles.emptyText}>{SELLER_MAIN_UI.products.noProducts}</Text>
                        </View>
                    ) : (
                        products.map(product => (
                            <View key={product.id} style={[commonStyles.card, { flexDirection: 'row', gap: 12 }]}>
                                <View style={{
                                    backgroundColor: colors.bgSecondary, width: 60, height: 60, borderRadius: 12,
                                    alignItems: 'center', justifyContent: 'center'
                                }}>
                                    <Text style={{ fontSize: 28 }}>{product.category?.icon || SELLER_MAIN_UI.products.fallbackCategoryIcon}</Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ color: colors.textPrimary, fontWeight: '600', marginBottom: 2 }} numberOfLines={1}>
                                        {product.name}
                                    </Text>
                                    <Text style={{ color: colors.accentSecondary, fontWeight: '700', fontSize: 16 }}>
                                        ₹{product.price.toLocaleString()}/{product.unit}
                                    </Text>
                                    <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
                                        {formatUiString(SELLER_MAIN_UI.products.stockAndMinTemplate, { stock: product.stock, minOrder: product.minOrder })}
                                    </Text>
                                </View>
                                <View style={{ gap: 8 }}>
                                    <TouchableOpacity style={[commonStyles.btnSecondary, { paddingVertical: 6, paddingHorizontal: 12 }]}
                                        onPress={() => openEdit(product)}>
                                        <Text style={{ color: colors.textPrimary, fontSize: 12 }}>{SELLER_MAIN_UI.products.editButton}</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => handleDelete(product.id)}
                                        style={{ paddingVertical: 6, alignItems: 'center' }}>
                                        <Text style={{ color: colors.danger, fontSize: 12 }}>{SELLER_MAIN_UI.products.deleteButton}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))
                    )}
                </View>
            </ScrollView>

            {/* Add/Edit Modal */}
            <Modal visible={showModal} animationType="slide" transparent>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' }}>
                    <View style={{ backgroundColor: colors.bgCard, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '85%' }}>
                        <ScrollView>
                            <Text style={[commonStyles.title, { fontSize: 20, marginBottom: 16 }]}>
                                {editId ? SELLER_MAIN_UI.products.modalTitleEdit : SELLER_MAIN_UI.products.modalTitleNew}
                            </Text>
                            <TextInput style={commonStyles.input} placeholder={SELLER_MAIN_UI.products.productNamePlaceholder} placeholderTextColor={colors.textMuted}
                                value={form.name} onChangeText={v => setForm({ ...form, name: v })} />
                            <TextInput style={[commonStyles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                                placeholder={SELLER_MAIN_UI.products.descriptionPlaceholder} placeholderTextColor={colors.textMuted} multiline
                                value={form.description} onChangeText={v => setForm({ ...form, description: v })} />
                            <View style={{ flexDirection: 'row', gap: 12 }}>
                                <TextInput style={[commonStyles.input, { flex: 1 }]} placeholder={SELLER_MAIN_UI.products.pricePlaceholder} placeholderTextColor={colors.textMuted}
                                    value={form.price} onChangeText={v => setForm({ ...form, price: v })} keyboardType="numeric" />
                                <TextInput style={[commonStyles.input, { flex: 1 }]} placeholder={SELLER_MAIN_UI.products.minOrderPlaceholder} placeholderTextColor={colors.textMuted}
                                    value={form.minOrder} onChangeText={v => setForm({ ...form, minOrder: v })} keyboardType="numeric" />
                            </View>
                            <View style={{ flexDirection: 'row', gap: 12 }}>
                                <TextInput style={[commonStyles.input, { flex: 1 }]} placeholder={SELLER_MAIN_UI.products.stockPlaceholder} placeholderTextColor={colors.textMuted}
                                    value={form.stock} onChangeText={v => setForm({ ...form, stock: v })} keyboardType="numeric" />
                                <TextInput style={[commonStyles.input, { flex: 1 }]} placeholder={SELLER_MAIN_UI.products.unitPlaceholder} placeholderTextColor={colors.textMuted}
                                    value={form.unit} onChangeText={v => setForm({ ...form, unit: v })} />
                            </View>

                            <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 8 }}>{SELLER_MAIN_UI.products.categoryLabel}</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                                {categories.map(cat => (
                                    <TouchableOpacity key={cat.id} onPress={() => setForm({ ...form, categoryId: cat.id })}
                                        style={{
                                            paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8,
                                            backgroundColor: form.categoryId === cat.id ? 'rgba(108,92,231,0.2)' : colors.bgPrimary,
                                            borderWidth: 1, borderColor: form.categoryId === cat.id ? colors.accentPrimary : colors.border
                                        }}>
                                        <Text style={{ color: form.categoryId === cat.id ? colors.accentSecondary : colors.textSecondary, fontSize: 13 }}>
                                            {formatUiString(SELLER_MAIN_UI.products.formCategoryTemplate, { icon: cat.icon, name: cat.name })}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>

                            <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                                <TouchableOpacity style={[commonStyles.btnPrimary, { flex: 1 }]} onPress={handleSave}>
                                    <Text style={commonStyles.btnText}>{editId ? SELLER_MAIN_UI.products.saveButton : SELLER_MAIN_UI.products.createButton}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={[commonStyles.btnSecondary, { flex: 1 }]} onPress={() => setShowModal(false)}>
                                    <Text style={commonStyles.btnTextSecondary}>{SELLER_MAIN_UI.products.cancelButton}</Text>
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

// ==== ORDERS SCREEN ====
export function OrdersScreen() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [refreshing, setRefreshing] = useState(false);

    const fetchOrders = useCallback(async () => {
        try {
            const data = await api.get(API_ENDPOINTS.resources.orders);
            setOrders(data.orders);
        } catch { }
    }, []);

    useEffect(() => { fetchOrders(); }, [fetchOrders]);

    const onRefresh = async () => { setRefreshing(true); await fetchOrders(); setRefreshing(false); };

    const updateStatus = (orderId: string, status: string) => {
        Alert.alert(SELLER_MAIN_UI.orders.updateTitle, formatUiString(SELLER_MAIN_UI.orders.updatePromptTemplate, { status }), [
            { text: SELLER_MAIN_UI.orders.cancelAction, style: 'cancel' },
            {
                text: SELLER_MAIN_UI.orders.yesAction, onPress: async () => {
                    try { await api.put(`${API_ENDPOINTS.resources.orders}/${orderId}`, { status }); fetchOrders(); } catch { }
                }
            },
        ]);
    };

    return (
        <View style={commonStyles.container}>
            <View style={{ padding: 16 }}>
                <Text style={[commonStyles.title, { fontSize: 22 }]}>{SELLER_MAIN_UI.orders.title}</Text>
            </View>

            <FlatList data={orders} keyExtractor={item => item.id}
                contentContainerStyle={{ paddingHorizontal: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accentPrimary} />}
                ListEmptyComponent={
                    <View style={commonStyles.emptyState}>
                        <Text style={commonStyles.emptyIcon}>📋</Text>
                        <Text style={commonStyles.emptyText}>{SELLER_MAIN_UI.orders.emptyTitle}</Text>
                    </View>
                }
                renderItem={({ item: order }) => {
                    const sc = statusColor(order.status);
                    return (
                        <View style={commonStyles.card}>
                            <View style={commonStyles.spaceBetween}>
                                <View>
                                    <Text style={{ color: colors.textMuted, fontSize: 11, fontFamily: 'monospace' }}>
                                        #{order.id.slice(0, 8)}
                                    </Text>
                                    <Text style={{ color: colors.textPrimary, fontWeight: '600', marginTop: 4 }}>
                                        {order.buyer?.name}
                                    </Text>
                                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>{order.buyer?.email}</Text>
                                </View>
                                <View style={{ alignItems: 'flex-end' }}>
                                    <View style={[commonStyles.badge as any, { backgroundColor: sc.bg, marginBottom: 4 }]}>
                                        <Text style={{ color: sc.text, fontSize: 11, fontWeight: '600' }}>{order.status}</Text>
                                    </View>
                                    <Text style={{ color: colors.accentSecondary, fontWeight: '700', fontSize: 16 }}>
                                        ₹{order.total.toLocaleString()}
                                    </Text>
                                </View>
                            </View>

                            <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
                                {order.items.map(item => (
                                    <Text key={item.id} style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 2 }}>
                                        {formatUiString(SELLER_MAIN_UI.orders.itemLineTemplate, {
                                            name: item.product.name,
                                            quantity: item.quantity,
                                            total: (item.price * item.quantity).toLocaleString(),
                                        })}
                                    </Text>
                                ))}
                            </View>

                            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                                {order.status === 'PENDING' && (
                                    <TouchableOpacity style={{ backgroundColor: colors.success, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 }}
                                        onPress={() => updateStatus(order.id, 'CONFIRMED')}>
                                        <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>{SELLER_MAIN_UI.orders.confirmAction}</Text>
                                    </TouchableOpacity>
                                )}
                                {order.status === 'CONFIRMED' && (
                                    <TouchableOpacity style={{ backgroundColor: colors.accentPrimary, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 }}
                                        onPress={() => updateStatus(order.id, 'SHIPPED')}>
                                        <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>{SELLER_MAIN_UI.orders.shipAction}</Text>
                                    </TouchableOpacity>
                                )}
                                {order.status === 'SHIPPED' && (
                                    <TouchableOpacity style={{ backgroundColor: colors.success, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 }}
                                        onPress={() => updateStatus(order.id, 'DELIVERED')}>
                                        <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>{SELLER_MAIN_UI.orders.deliveredAction}</Text>
                                    </TouchableOpacity>
                                )}
                                {['PENDING', 'CONFIRMED'].includes(order.status) && (
                                    <TouchableOpacity style={{ backgroundColor: 'rgba(225,112,85,0.2)', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 8 }}
                                        onPress={() => updateStatus(order.id, 'CANCELLED')}>
                                        <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '600' }}>{SELLER_MAIN_UI.orders.cancelOrderAction}</Text>
                                    </TouchableOpacity>
                                )}
                            </View>

                            <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 8 }}>
                                {new Date(order.createdAt).toLocaleDateString()}
                            </Text>
                        </View>
                    );
                }}
            />
        </View>
    );
}

// ==== PROFILE SCREEN ====
export function ProfileScreen({ navigation }: { navigation: any }) {
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        AsyncStorage.getItem(STORAGE_KEYS.user).then(u => { if (u) setUser(JSON.parse(u)); });
    }, []);

    const handleLogout = async () => {
        await AsyncStorage.multiRemove([STORAGE_KEYS.token, STORAGE_KEYS.user]);
        navigation.replace('Login');
    };

    return (
        <View style={commonStyles.container}>
            <View style={{ padding: 24, paddingTop: 60 }}>
                <View style={{ alignItems: 'center', marginBottom: 32 }}>
                    <View style={{
                        width: 80, height: 80, borderRadius: 40, backgroundColor: colors.accentPrimary,
                        alignItems: 'center', justifyContent: 'center', marginBottom: 16
                    }}>
                        <Text style={{ fontSize: 32, color: '#fff' }}>{SELLER_MAIN_UI.profile.avatarIcon}</Text>
                    </View>
                    <Text style={[commonStyles.title, { textAlign: 'center' }]}>{user?.name || SELLER_MAIN_UI.profile.fallbackName}</Text>
                    <Text style={commonStyles.subtitle}>{user?.email}</Text>
                    <View style={{ backgroundColor: 'rgba(108,92,231,0.2)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 }}>
                        <Text style={{ color: colors.accentSecondary, fontWeight: '600', fontSize: 12 }}>{SELLER_MAIN_UI.profile.roleBadge}</Text>
                    </View>
                </View>

                <TouchableOpacity style={[commonStyles.btnSecondary, { marginBottom: 12 }]} onPress={handleLogout}>
                    <Text style={[commonStyles.btnTextSecondary, { color: colors.danger }]}>{SELLER_MAIN_UI.profile.logout}</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}
