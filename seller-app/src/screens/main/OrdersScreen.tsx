import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { api } from '../../api';
import { API_ENDPOINTS, formatUiString } from '../../constants';
import { colors, commonStyles, statusColor } from '../../theme';
import type { Order, OrdersResponse } from '../../types';
import { SELLER_MAIN_UI, formatCurrency } from './utils';

function OrderItemLines({ order }: { order: Order }): React.JSX.Element {
    return (
        <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
            {order.items.map((item) => (
                <Text key={item.id} style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 2 }}>
                    {formatUiString(SELLER_MAIN_UI.orders.itemLineTemplate, {
                        name: item.product.name,
                        quantity: item.quantity,
                        total: (item.price * item.quantity).toLocaleString(),
                    })}
                </Text>
            ))}
        </View>
    );
}

function OrderStatusActions({
    order,
    onUpdate,
}: {
    order: Order;
    onUpdate: (orderId: string, status: string) => void;
}): React.JSX.Element {
    return (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            {order.status === 'PENDING' && (
                <TouchableOpacity
                    style={{
                        backgroundColor: colors.success,
                        paddingHorizontal: 14,
                        paddingVertical: 6,
                        borderRadius: 8,
                    }}
                    onPress={() => onUpdate(order.id, 'CONFIRMED')}
                >
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>
                        {SELLER_MAIN_UI.orders.confirmAction}
                    </Text>
                </TouchableOpacity>
            )}

            {order.status === 'CONFIRMED' && (
                <TouchableOpacity
                    style={{
                        backgroundColor: colors.accentPrimary,
                        paddingHorizontal: 14,
                        paddingVertical: 6,
                        borderRadius: 8,
                    }}
                    onPress={() => onUpdate(order.id, 'SHIPPED')}
                >
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>
                        {SELLER_MAIN_UI.orders.shipAction}
                    </Text>
                </TouchableOpacity>
            )}

            {order.status === 'SHIPPED' && (
                <TouchableOpacity
                    style={{
                        backgroundColor: colors.success,
                        paddingHorizontal: 14,
                        paddingVertical: 6,
                        borderRadius: 8,
                    }}
                    onPress={() => onUpdate(order.id, 'DELIVERED')}
                >
                    <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>
                        {SELLER_MAIN_UI.orders.deliveredAction}
                    </Text>
                </TouchableOpacity>
            )}

            {['PENDING', 'CONFIRMED'].includes(order.status) && (
                <TouchableOpacity
                    style={{
                        backgroundColor: 'rgba(225,112,85,0.2)',
                        paddingHorizontal: 14,
                        paddingVertical: 6,
                        borderRadius: 8,
                    }}
                    onPress={() => onUpdate(order.id, 'CANCELLED')}
                >
                    <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '600' }}>
                        {SELLER_MAIN_UI.orders.cancelOrderAction}
                    </Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

export function OrdersScreen(): React.JSX.Element {
    const [orders, setOrders] = useState<Order[]>([]);
    const [refreshing, setRefreshing] = useState(false);

    const fetchOrders = useCallback(async (): Promise<void> => {
        try {
            const data = await api.get<OrdersResponse>(API_ENDPOINTS.resources.orders);
            setOrders(data.orders);
        } catch {
            setOrders([]);
        }
    }, []);

    useEffect(() => {
        void fetchOrders();
    }, [fetchOrders]);

    const onRefresh = async (): Promise<void> => {
        setRefreshing(true);
        await fetchOrders();
        setRefreshing(false);
    };

    const updateStatus = (orderId: string, status: string): void => {
        Alert.alert(
            SELLER_MAIN_UI.orders.updateTitle,
            formatUiString(SELLER_MAIN_UI.orders.updatePromptTemplate, { status }),
            [
                { text: SELLER_MAIN_UI.orders.cancelAction, style: 'cancel' },
                {
                    text: SELLER_MAIN_UI.orders.yesAction,
                    onPress: async (): Promise<void> => {
                        try {
                            await api.put<Order>(`${API_ENDPOINTS.resources.orders}/${orderId}`, { status });
                            await fetchOrders();
                        } catch {
                            return;
                        }
                    },
                },
            ],
        );
    };

    return (
        <View style={commonStyles.container}>
            <View style={{ padding: 16 }}>
                <Text style={[commonStyles.title, { fontSize: 22 }]}>{SELLER_MAIN_UI.orders.title}</Text>
            </View>

            <FlatList
                data={orders}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ paddingHorizontal: 16 }}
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
                        <Text style={commonStyles.emptyIcon}>📋</Text>
                        <Text style={commonStyles.emptyText}>{SELLER_MAIN_UI.orders.emptyTitle}</Text>
                    </View>
                }
                renderItem={({ item: order }) => {
                    const status = statusColor(order.status);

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
                                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                                        {order.buyer?.email}
                                    </Text>
                                </View>
                                <View style={{ alignItems: 'flex-end' }}>
                                    <View style={[commonStyles.badge, { backgroundColor: status.bg, marginBottom: 4 }]}>
                                        <Text style={{ color: status.text, fontSize: 11, fontWeight: '600' }}>
                                            {order.status}
                                        </Text>
                                    </View>
                                    <Text style={{ color: colors.accentSecondary, fontWeight: '700', fontSize: 16 }}>
                                        {formatCurrency(order.total)}
                                    </Text>
                                </View>
                            </View>

                            <OrderItemLines order={order} />
                            <OrderStatusActions order={order} onUpdate={updateStatus} />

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
