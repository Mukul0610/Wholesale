import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, ScrollView, RefreshControl, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../api';
import { BUYER_ROLE, STORAGE_KEYS } from '../constants';
import { colors, commonStyles, statusColor } from '../theme';

interface Product {
    id: string; name: string; description: string; price: number; minOrder: number; unit: string;
    stock: number; image: string | null;
    category: { id: string; name: string; icon?: string };
    seller: { id: string; name: string };
}

interface Category {
    id: string; name: string; icon: string;
}

interface CartItem {
    product: Product; quantity: number;
}

interface Order {
    id: string; status: string; total: number; createdAt: string;
    items: { id: string; quantity: number; price: number; product: Product }[];
}

// ==== BROWSE PRODUCTS ====
export function BrowseScreen({ navigation }: { navigation: any }) {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [search, setSearch] = useState('');
    const [selectedCat, setSelectedCat] = useState('');
    const [refreshing, setRefreshing] = useState(false);
    const [cart, setCart] = useState<CartItem[]>([]);

    const fetchProducts = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (search) params.set('search', search);
            if (selectedCat) params.set('category', selectedCat);
            const data = await api.get(`/api/products?${params}`);
            setProducts(data.products);
        } catch (err: any) {
            Alert.alert('Error', err.message);
        }
    }, [search, selectedCat]);

    const loadCart = useCallback(async () => {
        const saved = await AsyncStorage.getItem(STORAGE_KEYS.cart);
        if (saved) setCart(JSON.parse(saved));
    }, []);

    useEffect(() => {
        api.get('/api/categories').then(d => setCategories(d.categories)).catch(() => { });
        fetchProducts();
        loadCart();
        const unsubscribe = navigation.addListener('focus', loadCart);
        return unsubscribe;
    }, [fetchProducts, loadCart, navigation]);

    const addToCart = async (product: Product) => {
        const updated = [...cart];
        const idx = updated.findIndex(i => i.product.id === product.id);
        if (idx >= 0) {
            updated[idx].quantity += product.minOrder;
        } else {
            updated.push({ product, quantity: product.minOrder });
        }
        setCart(updated);
        await AsyncStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(updated));
        Alert.alert('Added', `${product.name} added to cart`);
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchProducts();
        setRefreshing(false);
    };

    const renderProduct = ({ item }: { item: Product }) => (
        <TouchableOpacity style={[commonStyles.card, { flex: 1, margin: 6, maxWidth: '48%' }]}
            onPress={() => navigation.navigate('ProductDetail', { product: item })}>
            <View style={{ backgroundColor: colors.bgSecondary, borderRadius: 12, height: 120, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <Text style={{ fontSize: 40 }}>{item.category?.icon || '📦'}</Text>
            </View>
            <Text style={{ color: colors.accentSecondary, fontSize: 11, fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 }}>
                {item.category?.name}
            </Text>
            <Text style={{ color: colors.textPrimary, fontWeight: '600', fontSize: 15, marginBottom: 4 }} numberOfLines={2}>
                {item.name}
            </Text>
            <Text style={{ color: colors.accentPrimary, fontWeight: '800', fontSize: 18 }}>
                ₹{item.price.toLocaleString()}
                <Text style={{ fontSize: 12, fontWeight: '400', color: colors.textMuted }}>/{item.unit}</Text>
            </Text>
            <View style={[commonStyles.spaceBetween, { marginTop: 8 }]}>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>Min: {item.minOrder}</Text>
                <Text style={{ color: item.stock > 0 ? colors.success : colors.danger, fontSize: 12 }}>
                    {item.stock > 0 ? `Stock: ${item.stock}` : 'Out of stock'}
                </Text>
            </View>
            {item.stock > 0 && (
                <TouchableOpacity style={[commonStyles.btnPrimary, { marginTop: 10, paddingVertical: 10 }]}
                    onPress={() => addToCart(item)}>
                    <Text style={[commonStyles.btnText, { fontSize: 13 }]}>🛒 Add to Cart</Text>
                </TouchableOpacity>
            )}
        </TouchableOpacity>
    );

    return (
        <View style={commonStyles.container}>
            <View style={{ padding: 16 }}>
                <View style={commonStyles.spaceBetween}>
                    <Text style={[commonStyles.title, { fontSize: 22 }]}>🛍️ Browse Products</Text>
                    <TouchableOpacity onPress={() => navigation.navigate('Cart')} style={commonStyles.row}>
                        <Text style={{ fontSize: 22 }}>🛒</Text>
                        {cart.length > 0 && (
                            <View style={{ backgroundColor: colors.accentPrimary, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2, marginLeft: 4 }}>
                                <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{cart.length}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>
                <TextInput style={[commonStyles.input, { marginTop: 12 }]} placeholder="🔍 Search products..."
                    placeholderTextColor={colors.textMuted} value={search} onChangeText={setSearch} onSubmitEditing={fetchProducts} />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 44, paddingHorizontal: 10, marginBottom: 8 }}>
                <TouchableOpacity onPress={() => setSelectedCat('')}
                    style={{
                        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginHorizontal: 4,
                        backgroundColor: selectedCat === '' ? 'rgba(108,92,231,0.2)' : colors.bgCard, borderWidth: 1,
                        borderColor: selectedCat === '' ? colors.accentPrimary : colors.border
                    }}>
                    <Text style={{ color: selectedCat === '' ? colors.accentSecondary : colors.textSecondary, fontSize: 13 }}>All</Text>
                </TouchableOpacity>
                {categories.map(cat => (
                    <TouchableOpacity key={cat.id} onPress={() => setSelectedCat(cat.id)}
                        style={{
                            paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginHorizontal: 4,
                            backgroundColor: selectedCat === cat.id ? 'rgba(108,92,231,0.2)' : colors.bgCard, borderWidth: 1,
                            borderColor: selectedCat === cat.id ? colors.accentPrimary : colors.border
                        }}>
                        <Text style={{ color: selectedCat === cat.id ? colors.accentSecondary : colors.textSecondary, fontSize: 13 }}>
                            {cat.icon} {cat.name}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            <FlatList data={products} renderItem={renderProduct} keyExtractor={item => item.id}
                numColumns={2} contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: 20 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accentPrimary} />}
                ListEmptyComponent={
                    <View style={commonStyles.emptyState}>
                        <Text style={commonStyles.emptyIcon}>📦</Text>
                        <Text style={commonStyles.emptyText}>No products found</Text>
                    </View>
                }
            />
        </View>
    );
}

// ==== CART SCREEN ====
export function CartScreen({ navigation }: { navigation: any }) {
    const [cart, setCart] = useState<CartItem[]>([]);

    useEffect(() => {
        const load = async () => {
            const saved = await AsyncStorage.getItem(STORAGE_KEYS.cart);
            if (saved) setCart(JSON.parse(saved));
        };
        load();
        const unsubscribe = navigation.addListener('focus', load);
        return unsubscribe;
    }, [navigation]);

    const updateCart = async (newCart: CartItem[]) => {
        setCart(newCart);
        await AsyncStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(newCart));
    };

    const updateQty = (productId: string, delta: number) => {
        const updated = cart.map(item => {
            if (item.product.id === productId) {
                const newQty = item.quantity + delta;
                if (newQty < item.product.minOrder) return item;
                return { ...item, quantity: newQty };
            }
            return item;
        });
        updateCart(updated);
    };

    const remove = (productId: string) => {
        updateCart(cart.filter(item => item.product.id !== productId));
    };

    const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

    const placeOrder = async () => {
        try {
            await api.post('/api/orders', {
                items: cart.map(item => ({ productId: item.product.id, quantity: item.quantity })),
            });
            await AsyncStorage.removeItem(STORAGE_KEYS.cart);
            setCart([]);
            Alert.alert('Success', 'Order placed successfully!');
            navigation.navigate('Orders');
        } catch (err: any) {
            Alert.alert('Error', err.message);
        }
    };

    return (
        <View style={commonStyles.container}>
            <View style={{ padding: 16 }}>
                <Text style={[commonStyles.title, { fontSize: 22 }]}>🛒 Cart</Text>
            </View>

            {cart.length === 0 ? (
                <View style={commonStyles.emptyState}>
                    <Text style={commonStyles.emptyIcon}>🛒</Text>
                    <Text style={commonStyles.emptyText}>Your cart is empty</Text>
                    <TouchableOpacity style={[commonStyles.btnPrimary, { marginTop: 16 }]}
                        onPress={() => navigation.navigate('Browse')}>
                        <Text style={commonStyles.btnText}>Browse Products</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <ScrollView style={{ flex: 1, padding: 16 }}>
                    {cart.map(item => (
                        <View key={item.product.id} style={[commonStyles.card, { flexDirection: 'row', gap: 12 }]}>
                            <View style={{ backgroundColor: colors.bgSecondary, width: 60, height: 60, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}>
                                <Text style={{ fontSize: 28 }}>{item.product.category?.icon || '📦'}</Text>
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={{ color: colors.textPrimary, fontWeight: '600', marginBottom: 4 }} numberOfLines={1}>
                                    {item.product.name}
                                </Text>
                                <Text style={{ color: colors.accentSecondary, fontWeight: '600' }}>
                                    ₹{item.product.price.toLocaleString()}/{item.product.unit}
                                </Text>
                                <View style={[commonStyles.row, { gap: 12, marginTop: 8 }]}>
                                    <TouchableOpacity onPress={() => updateQty(item.product.id, -1)}
                                        style={{ width: 30, height: 30, backgroundColor: colors.bgPrimary, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border }}>
                                        <Text style={{ color: colors.textPrimary, fontSize: 16 }}>−</Text>
                                    </TouchableOpacity>
                                    <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{item.quantity}</Text>
                                    <TouchableOpacity onPress={() => updateQty(item.product.id, 1)}
                                        style={{ width: 30, height: 30, backgroundColor: colors.bgPrimary, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border }}>
                                        <Text style={{ color: colors.textPrimary, fontSize: 16 }}>+</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                                <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 16 }}>
                                    ₹{(item.product.price * item.quantity).toLocaleString()}
                                </Text>
                                <TouchableOpacity onPress={() => remove(item.product.id)} style={{ marginTop: 8 }}>
                                    <Text style={{ color: colors.danger }}>🗑️</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))}

                    <View style={[commonStyles.card, { marginTop: 12 }]}>
                        <View style={commonStyles.spaceBetween}>
                            <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700' }}>Total</Text>
                            <Text style={{ color: colors.accentSecondary, fontSize: 22, fontWeight: '800' }}>
                                ₹{total.toLocaleString()}
                            </Text>
                        </View>
                        <TouchableOpacity style={[commonStyles.btnPrimary, { marginTop: 16 }]} onPress={placeOrder}>
                            <Text style={commonStyles.btnText}>Place Order</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            )}
        </View>
    );
}

// ==== ORDERS SCREEN ====
export function OrdersScreen() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [refreshing, setRefreshing] = useState(false);

    const fetchOrders = useCallback(async () => {
        try {
            const data = await api.get('/api/orders');
            setOrders(data.orders);
        } catch { }
    }, []);

    useEffect(() => { fetchOrders(); }, [fetchOrders]);

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchOrders();
        setRefreshing(false);
    };

    return (
        <View style={commonStyles.container}>
            <View style={{ padding: 16 }}>
                <Text style={[commonStyles.title, { fontSize: 22 }]}>📋 My Orders</Text>
            </View>

            <FlatList data={orders} keyExtractor={item => item.id}
                contentContainerStyle={{ paddingHorizontal: 16 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accentPrimary} />}
                ListEmptyComponent={
                    <View style={commonStyles.emptyState}>
                        <Text style={commonStyles.emptyIcon}>📋</Text>
                        <Text style={commonStyles.emptyText}>No orders yet</Text>
                    </View>
                }
                renderItem={({ item: order }) => {
                    const sc = statusColor(order.status);
                    return (
                        <View style={commonStyles.card}>
                            <View style={commonStyles.spaceBetween}>
                                <Text style={{ color: colors.textMuted, fontSize: 12, fontFamily: 'monospace' }}>
                                    #{order.id.slice(0, 8)}
                                </Text>
                                <View style={[commonStyles.badge as any, { backgroundColor: sc.bg }]}>
                                    <Text style={{ color: sc.text, fontSize: 11, fontWeight: '600' }}>{order.status}</Text>
                                </View>
                            </View>
                            <View style={{ marginTop: 12 }}>
                                {order.items.map(item => (
                                    <Text key={item.id} style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 4 }}>
                                        {item.product.name} × {item.quantity}
                                    </Text>
                                ))}
                            </View>
                            <View style={[commonStyles.spaceBetween, { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }]}>
                                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                                    {new Date(order.createdAt).toLocaleDateString()}
                                </Text>
                                <Text style={{ color: colors.accentSecondary, fontWeight: '700', fontSize: 16 }}>
                                    ₹{order.total.toLocaleString()}
                                </Text>
                            </View>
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
        await AsyncStorage.multiRemove([STORAGE_KEYS.token, STORAGE_KEYS.user, STORAGE_KEYS.cart]);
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
                        <Text style={{ fontSize: 32, color: '#fff' }}>🛒</Text>
                    </View>
                    <Text style={[commonStyles.title, { textAlign: 'center' }]}>{user?.name || 'User'}</Text>
                    <Text style={commonStyles.subtitle}>{user?.email}</Text>
                    <View style={{ backgroundColor: 'rgba(0,184,148,0.2)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 }}>
                        <Text style={{ color: colors.success, fontWeight: '600', fontSize: 12 }}>{BUYER_ROLE}</Text>
                    </View>
                </View>

                <TouchableOpacity style={[commonStyles.btnSecondary, { marginBottom: 12 }]} onPress={handleLogout}>
                    <Text style={[commonStyles.btnTextSecondary, { color: colors.danger }]}>Logout</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}
