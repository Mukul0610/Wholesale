import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { api } from '../../api';
import { API_ENDPOINTS, UI_STRINGS, formatUiString } from '../../constants';
import { colors, commonStyles, statusColor } from '../../theme';
import type { Order, OrdersResponse } from '../../types';
import { formatCurrency } from './utils';

const BUYER_MAIN_UI = UI_STRINGS.main;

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

    return (
        <View style={commonStyles.container}>
            <View style={{ padding: 16 }}>
                <Text style={[commonStyles.title, { fontSize: 22 }]}>{BUYER_MAIN_UI.orders.title}</Text>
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
                        <Text style={commonStyles.emptyIcon}>{BUYER_MAIN_UI.icons.orders}</Text>
                        <Text style={commonStyles.emptyText}>{BUYER_MAIN_UI.orders.emptyTitle}</Text>
                    </View>
                }
                renderItem={({ item: order }) => {
                    const color = statusColor(order.status);

                    return (
                        <View style={commonStyles.card}>
                            <View style={commonStyles.spaceBetween}>
                                <Text style={{ color: colors.textMuted, fontSize: 12, fontFamily: 'monospace' }}>
                                    #{order.id.slice(0, 8)}
                                </Text>
                                <View style={[commonStyles.badge, { backgroundColor: color.bg }]}>
                                    <Text style={{ color: color.text, fontSize: 11, fontWeight: '600' }}>
                                        {order.status}
                                    </Text>
                                </View>
                            </View>
                            <View style={{ marginTop: 12 }}>
                                {order.items.map((item) => (
                                    <Text
                                        key={item.id}
                                        style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 4 }}
                                    >
                                        {formatUiString(BUYER_MAIN_UI.orders.itemQuantityTemplate, {
                                            name: item.product.name,
                                            quantity: item.quantity,
                                        })}
                                    </Text>
                                ))}
                            </View>
                            <View
                                style={[
                                    commonStyles.spaceBetween,
                                    {
                                        marginTop: 12,
                                        paddingTop: 12,
                                        borderTopWidth: 1,
                                        borderTopColor: colors.border,
                                    },
                                ]}
                            >
                                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                                    {new Date(order.createdAt).toLocaleDateString()}
                                </Text>
                                <Text style={{ color: colors.accentSecondary, fontWeight: '700', fontSize: 16 }}>
                                    {formatCurrency(order.total)}
                                </Text>
                            </View>
                        </View>
                    );
                }}
            />
        </View>
    );
}
