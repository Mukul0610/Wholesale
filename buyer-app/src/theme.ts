import { StyleSheet } from 'react-native';

export const colors = {
    bgPrimary: '#0a0a0f',
    bgSecondary: '#12121a',
    bgCard: '#1a1a2e',
    bgCardHover: '#22223a',
    textPrimary: '#f0f0f5',
    textSecondary: '#a0a0b8',
    textMuted: '#6b6b80',
    accentPrimary: '#6c5ce7',
    accentSecondary: '#a29bfe',
    success: '#00b894',
    warning: '#fdcb6e',
    danger: '#e17055',
    info: '#74b9ff',
    border: 'rgba(255, 255, 255, 0.08)',
};

export const commonStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bgPrimary,
    },
    card: {
        backgroundColor: colors.bgCard,
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: 12,
    },
    title: {
        fontSize: 24,
        fontWeight: '800' as const,
        color: colors.textPrimary,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: 16,
    },
    input: {
        backgroundColor: colors.bgPrimary,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        padding: 14,
        color: colors.textPrimary,
        fontSize: 16,
        marginBottom: 12,
    },
    btnPrimary: {
        backgroundColor: colors.accentPrimary,
        paddingVertical: 14,
        paddingHorizontal: 24,
        borderRadius: 12,
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
    },
    btnSecondary: {
        backgroundColor: colors.bgCard,
        paddingVertical: 14,
        paddingHorizontal: 24,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
    },
    btnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600' as const,
    },
    btnTextSecondary: {
        color: colors.textPrimary,
        fontSize: 16,
        fontWeight: '600' as const,
    },
    badge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
        fontSize: 11,
        fontWeight: '600' as const,
        overflow: 'hidden' as const,
    },
    row: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
    },
    spaceBetween: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        justifyContent: 'space-between' as const,
    },
    errorText: {
        color: colors.danger,
        backgroundColor: 'rgba(225, 112, 85, 0.15)',
        padding: 12,
        borderRadius: 8,
        marginBottom: 12,
        fontSize: 14,
    },
    emptyState: {
        alignItems: 'center' as const,
        justifyContent: 'center' as const,
        padding: 60,
    },
    emptyIcon: {
        fontSize: 48,
        marginBottom: 12,
        opacity: 0.5,
    },
    emptyText: {
        color: colors.textSecondary,
        fontSize: 16,
        textAlign: 'center' as const,
    },
});

export const statusColor = (status: string): { bg: string; text: string } => {
    switch (status) {
        case 'PENDING': return { bg: 'rgba(253,203,110,0.15)', text: colors.warning };
        case 'CONFIRMED': return { bg: 'rgba(116,185,255,0.15)', text: colors.info };
        case 'SHIPPED': return { bg: 'rgba(162,155,254,0.15)', text: colors.accentSecondary };
        case 'DELIVERED': return { bg: 'rgba(0,184,148,0.15)', text: colors.success };
        case 'CANCELLED': return { bg: 'rgba(225,112,85,0.15)', text: colors.danger };
        default: return { bg: colors.bgCard, text: colors.textSecondary };
    }
};
