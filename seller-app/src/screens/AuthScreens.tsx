import React, { useEffect, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../api';
import { API_ENDPOINTS, INPUT_SCHEMAS, ROLES, STORAGE_KEYS, UI_STRINGS } from '../constants';
import type { AppNavigation, AuthResponse } from '../types';
import { colors, commonStyles } from '../theme';

type AuthScreenProps = {
    navigation: AppNavigation;
};

type RegisterForm = {
    name: string;
    email: string;
    password: string;
    phone: string;
    address: string;
};

function getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }
    return UI_STRINGS.common.alertErrorTitle;
}

export function LoginScreen({ navigation }: AuthScreenProps): React.JSX.Element {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        AsyncStorage.getItem(STORAGE_KEYS.token).then((token) => {
            if (token) {
                navigation.replace('Main');
            }
        });
    }, [navigation]);

    const handleLogin = async (): Promise<void> => {
        if (!email.trim() || !password) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.emptyFieldsError);
            return;
        }

        const parsed = INPUT_SCHEMAS.auth.loginForm.safeParse({ email, password });
        if (!parsed.success) {
            if (!email.includes('@')) {
                Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.invalidEmailError);
                return;
            }
            if (password.length < 6) {
                Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.invalidPasswordError);
                return;
            }

            Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.emptyFieldsError);
            return;
        }

        setLoading(true);
        try {
            const data = await api.post<AuthResponse>(API_ENDPOINTS.auth.login, parsed.data);
            if (data.user.role !== ROLES.SELLER) {
                Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.wrongRoleError);
                return;
            }

            await AsyncStorage.setItem(STORAGE_KEYS.token, data.token);
            await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
            navigation.replace('Main');
        } catch (error: unknown) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView style={commonStyles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <ScrollView contentContainerStyle={{ flex: 1, justifyContent: 'center', padding: 24 }}>
                <View style={{ alignItems: 'center', marginBottom: 32 }}>
                    <Text style={{ fontSize: 48, marginBottom: 8 }}>{UI_STRINGS.auth.login.icon}</Text>
                    <Text style={[commonStyles.title, { fontSize: 28, textAlign: 'center' }]}>
                        {UI_STRINGS.common.appName}
                    </Text>
                    <Text style={commonStyles.subtitle}>{UI_STRINGS.auth.login.subtitle}</Text>
                </View>

                <TextInput
                    style={commonStyles.input}
                    placeholder={UI_STRINGS.auth.login.emailPlaceholder}
                    placeholderTextColor={colors.textMuted}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                />
                <TextInput
                    style={commonStyles.input}
                    placeholder={UI_STRINGS.auth.login.passwordPlaceholder}
                    placeholderTextColor={colors.textMuted}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                />

                <TouchableOpacity
                    style={[commonStyles.btnPrimary, { marginTop: 8 }]}
                    onPress={() => {
                        void handleLogin();
                    }}
                    disabled={loading}
                >
                    <Text style={commonStyles.btnText}>
                        {loading ? UI_STRINGS.auth.login.submitting : UI_STRINGS.auth.login.submit}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={{ marginTop: 20, alignItems: 'center' }}
                    onPress={() => navigation.navigate?.('Register')}
                >
                    <Text style={{ color: colors.textSecondary }}>
                        {UI_STRINGS.auth.login.registerPrompt}{' '}
                        <Text style={{ color: colors.accentSecondary }}>
                            {UI_STRINGS.auth.login.registerAction}
                        </Text>
                    </Text>
                </TouchableOpacity>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

export function RegisterScreen({ navigation }: AuthScreenProps): React.JSX.Element {
    const [form, setForm] = useState<RegisterForm>({
        name: '',
        email: '',
        password: '',
        phone: '',
        address: '',
    });
    const [loading, setLoading] = useState(false);

    const handleRegister = async (): Promise<void> => {
        if (!form.name.trim() || !form.email.trim() || !form.password) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.register.requiredFieldsError);
            return;
        }

        const parsed = INPUT_SCHEMAS.auth.registerForm.safeParse({
            name: form.name,
            email: form.email,
            password: form.password,
            phone: form.phone,
            address: form.address,
        });

        if (!parsed.success) {
            if (!form.email.includes('@')) {
                Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.register.invalidEmailError);
                return;
            }
            if (form.password.length < 6) {
                Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.register.invalidPasswordError);
                return;
            }
            Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.register.requiredFieldsError);
            return;
        }

        setLoading(true);
        try {
            const data = await api.post<AuthResponse>(API_ENDPOINTS.auth.register, {
                ...parsed.data,
                role: ROLES.SELLER,
            });
            await AsyncStorage.setItem(STORAGE_KEYS.token, data.token);
            await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
            navigation.replace('Main');
        } catch (error: unknown) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView style={commonStyles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 60 }}>
                <Text style={[commonStyles.title, { fontSize: 28 }]}>{UI_STRINGS.auth.register.title}</Text>
                <Text style={commonStyles.subtitle}>{UI_STRINGS.auth.register.subtitle}</Text>

                <TextInput
                    style={commonStyles.input}
                    placeholder={UI_STRINGS.auth.register.namePlaceholder}
                    placeholderTextColor={colors.textMuted}
                    value={form.name}
                    onChangeText={(value) => setForm({ ...form, name: value })}
                />
                <TextInput
                    style={commonStyles.input}
                    placeholder={UI_STRINGS.auth.register.emailPlaceholder}
                    placeholderTextColor={colors.textMuted}
                    value={form.email}
                    onChangeText={(value) => setForm({ ...form, email: value })}
                    keyboardType="email-address"
                    autoCapitalize="none"
                />
                <TextInput
                    style={commonStyles.input}
                    placeholder={UI_STRINGS.auth.register.passwordPlaceholder}
                    placeholderTextColor={colors.textMuted}
                    value={form.password}
                    onChangeText={(value) => setForm({ ...form, password: value })}
                    secureTextEntry
                />
                <TextInput
                    style={commonStyles.input}
                    placeholder={UI_STRINGS.auth.register.phonePlaceholder}
                    placeholderTextColor={colors.textMuted}
                    value={form.phone}
                    onChangeText={(value) => setForm({ ...form, phone: value })}
                    keyboardType="phone-pad"
                />
                <TextInput
                    style={commonStyles.input}
                    placeholder={UI_STRINGS.auth.register.addressPlaceholder}
                    placeholderTextColor={colors.textMuted}
                    value={form.address}
                    onChangeText={(value) => setForm({ ...form, address: value })}
                />

                <TouchableOpacity
                    style={[commonStyles.btnPrimary, { marginTop: 8 }]}
                    onPress={() => {
                        void handleRegister();
                    }}
                    disabled={loading}
                >
                    <Text style={commonStyles.btnText}>
                        {loading ? UI_STRINGS.auth.register.submitting : UI_STRINGS.auth.register.submit}
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={{ marginTop: 20, alignItems: 'center' }}
                    onPress={() => navigation.goBack?.()}
                >
                    <Text style={{ color: colors.textSecondary }}>
                        {UI_STRINGS.auth.register.loginPrompt}{' '}
                        <Text style={{ color: colors.accentSecondary }}>
                            {UI_STRINGS.auth.register.loginAction}
                        </Text>
                    </Text>
                </TouchableOpacity>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}
