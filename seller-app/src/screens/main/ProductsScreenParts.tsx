import React from 'react';
import {
    Modal,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { colors, commonStyles } from '../../theme';
import type { Category, Product } from '../../types';
import { SELLER_MAIN_UI, type ProductForm, formatCurrencyPerUnit } from './utils';
import { formatUiString } from '../../constants';

type ProductStats = {
    icon: string;
    value: string | number;
    label: string;
};

export function ProductStatsCards({ stats }: { stats: ProductStats[] }): React.JSX.Element {
    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 16, marginBottom: 16 }}>
            {stats.map((stat) => (
                <View
                    key={`${stat.label}-${stat.icon}`}
                    style={[commonStyles.card, { marginRight: 12, minWidth: 130, marginBottom: 0 }]}
                >
                    <Text style={{ fontSize: 20, marginBottom: 4 }}>{stat.icon}</Text>
                    <Text style={{ color: colors.accentSecondary, fontSize: 20, fontWeight: '800' }}>
                        {stat.value}
                    </Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>{stat.label}</Text>
                </View>
            ))}
        </ScrollView>
    );
}

function ProductCardActions({
    product,
    onEdit,
    onDelete,
}: {
    product: Product;
    onEdit: (product: Product) => void;
    onDelete: (id: string) => void;
}): React.JSX.Element {
    return (
        <View style={{ gap: 8 }}>
            <TouchableOpacity
                style={[commonStyles.btnSecondary, { paddingVertical: 6, paddingHorizontal: 12 }]}
                onPress={() => onEdit(product)}
            >
                <Text style={{ color: colors.textPrimary, fontSize: 12 }}>
                    {SELLER_MAIN_UI.products.editButton}
                </Text>
            </TouchableOpacity>
            <TouchableOpacity
                onPress={() => onDelete(product.id)}
                style={{ paddingVertical: 6, alignItems: 'center' }}
            >
                <Text style={{ color: colors.danger, fontSize: 12 }}>
                    {SELLER_MAIN_UI.products.deleteButton}
                </Text>
            </TouchableOpacity>
        </View>
    );
}

export function ProductCard({
    product,
    onEdit,
    onDelete,
}: {
    product: Product;
    onEdit: (product: Product) => void;
    onDelete: (id: string) => void;
}): React.JSX.Element {
    return (
        <View key={product.id} style={[commonStyles.card, { flexDirection: 'row', gap: 12 }]}>
            <View
                style={{
                    backgroundColor: colors.bgSecondary,
                    width: 60,
                    height: 60,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <Text style={{ fontSize: 28 }}>
                    {product.category?.icon || SELLER_MAIN_UI.products.fallbackCategoryIcon}
                </Text>
            </View>
            <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontWeight: '600', marginBottom: 2 }} numberOfLines={1}>
                    {product.name}
                </Text>
                <Text style={{ color: colors.accentSecondary, fontWeight: '700', fontSize: 16 }}>
                    {formatCurrencyPerUnit(product.price, product.unit)}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
                    {formatUiString(SELLER_MAIN_UI.products.stockAndMinTemplate, {
                        stock: product.stock,
                        minOrder: product.minOrder,
                    })}
                </Text>
            </View>
            <ProductCardActions product={product} onEdit={onEdit} onDelete={onDelete} />
        </View>
    );
}

export function ProductModal({
    visible,
    editId,
    categories,
    form,
    onChange,
    onSave,
    onCancel,
}: {
    visible: boolean;
    editId: string | null;
    categories: Category[];
    form: ProductForm;
    onChange: <T extends keyof ProductForm>(key: T, value: ProductForm[T]) => void;
    onSave: () => void;
    onCancel: () => void;
}): React.JSX.Element {
    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' }}>
                <View
                    style={{
                        backgroundColor: colors.bgCard,
                        borderTopLeftRadius: 24,
                        borderTopRightRadius: 24,
                        padding: 24,
                        maxHeight: '85%',
                    }}
                >
                    <ScrollView>
                        <Text style={[commonStyles.title, { fontSize: 20, marginBottom: 16 }]}>
                            {editId
                                ? SELLER_MAIN_UI.products.modalTitleEdit
                                : SELLER_MAIN_UI.products.modalTitleNew}
                        </Text>

                        <TextInput
                            style={commonStyles.input}
                            placeholder={SELLER_MAIN_UI.products.productNamePlaceholder}
                            placeholderTextColor={colors.textMuted}
                            value={form.name}
                            onChangeText={(value) => onChange('name', value)}
                        />
                        <TextInput
                            style={[commonStyles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                            placeholder={SELLER_MAIN_UI.products.descriptionPlaceholder}
                            placeholderTextColor={colors.textMuted}
                            multiline
                            value={form.description}
                            onChangeText={(value) => onChange('description', value)}
                        />

                        <View style={{ flexDirection: 'row', gap: 12 }}>
                            <TextInput
                                style={[commonStyles.input, { flex: 1 }]}
                                placeholder={SELLER_MAIN_UI.products.pricePlaceholder}
                                placeholderTextColor={colors.textMuted}
                                value={form.price}
                                onChangeText={(value) => onChange('price', value)}
                                keyboardType="numeric"
                            />
                            <TextInput
                                style={[commonStyles.input, { flex: 1 }]}
                                placeholder={SELLER_MAIN_UI.products.minOrderPlaceholder}
                                placeholderTextColor={colors.textMuted}
                                value={form.minOrder}
                                onChangeText={(value) => onChange('minOrder', value)}
                                keyboardType="numeric"
                            />
                        </View>

                        <View style={{ flexDirection: 'row', gap: 12 }}>
                            <TextInput
                                style={[commonStyles.input, { flex: 1 }]}
                                placeholder={SELLER_MAIN_UI.products.stockPlaceholder}
                                placeholderTextColor={colors.textMuted}
                                value={form.stock}
                                onChangeText={(value) => onChange('stock', value)}
                                keyboardType="numeric"
                            />
                            <TextInput
                                style={[commonStyles.input, { flex: 1 }]}
                                placeholder={SELLER_MAIN_UI.products.unitPlaceholder}
                                placeholderTextColor={colors.textMuted}
                                value={form.unit}
                                onChangeText={(value) => onChange('unit', value)}
                            />
                        </View>

                        <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 8 }}>
                            {SELLER_MAIN_UI.products.categoryLabel}
                        </Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                            {categories.map((category) => (
                                <TouchableOpacity
                                    key={category.id}
                                    onPress={() => onChange('categoryId', category.id)}
                                    style={{
                                        paddingHorizontal: 14,
                                        paddingVertical: 8,
                                        borderRadius: 20,
                                        marginRight: 8,
                                        backgroundColor:
                                            form.categoryId === category.id
                                                ? 'rgba(108,92,231,0.2)'
                                                : colors.bgPrimary,
                                        borderWidth: 1,
                                        borderColor:
                                            form.categoryId === category.id
                                                ? colors.accentPrimary
                                                : colors.border,
                                    }}
                                >
                                    <Text
                                        style={{
                                            color:
                                                form.categoryId === category.id
                                                    ? colors.accentSecondary
                                                    : colors.textSecondary,
                                            fontSize: 13,
                                        }}
                                    >
                                        {formatUiString(SELLER_MAIN_UI.products.formCategoryTemplate, {
                                            icon: category.icon,
                                            name: category.name,
                                        })}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>

                        <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
                            <TouchableOpacity style={[commonStyles.btnPrimary, { flex: 1 }]} onPress={onSave}>
                                <Text style={commonStyles.btnText}>
                                    {editId
                                        ? SELLER_MAIN_UI.products.saveButton
                                        : SELLER_MAIN_UI.products.createButton}
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[commonStyles.btnSecondary, { flex: 1 }]}
                                onPress={onCancel}
                            >
                                <Text style={commonStyles.btnTextSecondary}>
                                    {SELLER_MAIN_UI.products.cancelButton}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}
