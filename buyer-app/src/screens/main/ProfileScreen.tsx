import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS, UI_STRINGS } from '../../constants';
import { colors, commonStyles } from '../../theme';
import type { AppNavigation, StoredUser } from '../../types';

type ProfileScreenProps = {
    navigation: AppNavigation;
};

const BUYER_MAIN_UI = UI_STRINGS.main;

export function ProfileScreen({ navigation }: ProfileScreenProps): React.JSX.Element {
    const [user, setUser] = useState<StoredUser | null>(null);

    useEffect(() => {
        AsyncStorage.getItem(STORAGE_KEYS.user).then((storedUser) => {
            if (storedUser) {
                setUser(JSON.parse(storedUser) as StoredUser);
            }
        });
    }, []);

    const handleLogout = async (): Promise<void> => {
        await AsyncStorage.multiRemove([STORAGE_KEYS.token, STORAGE_KEYS.user, STORAGE_KEYS.cart]);
        navigation.replace('Login');
    };

    return (
        <View style={commonStyles.container}>
            <View style={{ padding: 24, paddingTop: 60 }}>
                <View style={{ alignItems: 'center', marginBottom: 32 }}>
                    <View
                        style={{
                            width: 80,
                            height: 80,
                            borderRadius: 40,
                            backgroundColor: colors.accentPrimary,
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginBottom: 16,
                        }}
                    >
                        <Text style={{ fontSize: 32, color: '#fff' }}>{BUYER_MAIN_UI.profile.avatarIcon}</Text>
                    </View>
                    <Text style={[commonStyles.title, { textAlign: 'center' }]}>
                        {user?.name || BUYER_MAIN_UI.profile.fallbackName}
                    </Text>
                    <Text style={commonStyles.subtitle}>{user?.email}</Text>
                    <View
                        style={{
                            backgroundColor: 'rgba(0,184,148,0.2)',
                            paddingHorizontal: 12,
                            paddingVertical: 4,
                            borderRadius: 20,
                        }}
                    >
                        <Text style={{ color: colors.success, fontWeight: '600', fontSize: 12 }}>
                            {BUYER_MAIN_UI.profile.roleBadge}
                        </Text>
                    </View>
                </View>

                <TouchableOpacity
                    style={[commonStyles.btnSecondary, { marginBottom: 12 }]}
                    onPress={() => {
                        void handleLogout();
                    }}
                >
                    <Text style={[commonStyles.btnTextSecondary, { color: colors.danger }]}>
                        {BUYER_MAIN_UI.profile.logout}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}
