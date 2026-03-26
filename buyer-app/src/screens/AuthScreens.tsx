import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Alert,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../api';
import { API_ENDPOINTS, INPUT_SCHEMAS, ROLES, STORAGE_KEYS, UI_STRINGS, formatUiString } from '../constants';
import { colors, commonStyles } from '../theme';
import type { AppNavigation, AuthResponse, OtpStartResponse } from '../types';

type AuthScreenProps = {
    navigation: AppNavigation;
};

function getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }
    return UI_STRINGS.common.requestFailedMessage;
}

export function LoginScreen({ navigation }: AuthScreenProps): React.JSX.Element {
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [loading, setLoading] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);

    useEffect(() => {
        const checkAuth = async (): Promise<void> => {
            const token = await AsyncStorage.getItem(STORAGE_KEYS.token);
            if (token) {
                navigation.replace('Main');
            }
        };

        void checkAuth();
    }, [navigation]);

    const handleSendOtp = async (): Promise<void> => {
        if (!phone) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.phoneRequiredError);
            return;
        }
        setSendingOtp(true);
        try {
            const data = await api.post<OtpStartResponse>(API_ENDPOINTS.auth.otpStart, { phone });
            setOtpSent(true);
            if (data.otp) {
                Alert.alert(
                    UI_STRINGS.auth.otp.devOtpTitle,
                    formatUiString(UI_STRINGS.auth.otp.devOtpTemplate, { otp: data.otp }),
                );
            } else {
                Alert.alert(UI_STRINGS.auth.otp.sentTitle, UI_STRINGS.auth.otp.sentMessage);
            }
        } catch (error: unknown) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, getErrorMessage(error));
        } finally {
            setSendingOtp(false);
        }
    };

    const handleLogin = async (): Promise<void> => {
        const parsed = INPUT_SCHEMAS.auth.loginForm.safeParse({ phone, otp });
        if (!parsed.success) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.emptyFieldsError);
            return;
        }
        setLoading(true);
        try {
            const data = await api.post<AuthResponse>(API_ENDPOINTS.auth.login, parsed.data);
            if (data.user.role !== ROLES.BUYER) {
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
                    placeholder={UI_STRINGS.auth.login.phonePlaceholder}
                    placeholderTextColor={colors.textMuted}
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                />
                <TextInput
                    style={commonStyles.input}
                    placeholder={
                        otpSent
                            ? UI_STRINGS.auth.login.otpPlaceholder
                            : UI_STRINGS.auth.login.otpDisabledPlaceholder
                    }
                    placeholderTextColor={colors.textMuted}
                    value={otp}
                    onChangeText={setOtp}
                    editable={otpSent}
                />

                <TouchableOpacity
                    style={[commonStyles.btnPrimary, { marginTop: 8, opacity: sendingOtp ? 0.7 : 1 }]}
                    onPress={() => {
                        void handleSendOtp();
                    }}
                    disabled={sendingOtp || loading}
                >
                    <Text style={commonStyles.btnText}>
                        {sendingOtp
                            ? UI_STRINGS.auth.login.sendingOtp
                            : otpSent
                                ? UI_STRINGS.auth.login.resendOtp
                                : UI_STRINGS.auth.login.sendOtp}
                    </Text>
                </TouchableOpacity>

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
                    onPress={() => navigation.navigate('Register')}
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
    const [form, setForm] = useState({ name: '', phone: '', address: '', otp: '' });
    const [loading, setLoading] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [otpSent, setOtpSent] = useState(false);

    const handleSendOtp = async (): Promise<void> => {
        if (!form.phone) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.phoneRequiredError);
            return;
        }
        setSendingOtp(true);
        try {
            const data = await api.post<OtpStartResponse>(API_ENDPOINTS.auth.otpStart, { phone: form.phone });
            setOtpSent(true);
            if (data.otp) {
                Alert.alert(
                    UI_STRINGS.auth.otp.devOtpTitle,
                    formatUiString(UI_STRINGS.auth.otp.devOtpTemplate, { otp: data.otp }),
                );
            } else {
                Alert.alert(UI_STRINGS.auth.otp.sentTitle, UI_STRINGS.auth.otp.sentMessage);
            }
        } catch (error: unknown) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, getErrorMessage(error));
        } finally {
            setSendingOtp(false);
        }
    };

    const handleRegister = async (): Promise<void> => {
        const parsed = INPUT_SCHEMAS.auth.registerForm.safeParse({
            name: form.name,
            phone: form.phone,
            otp: form.otp,
            address: form.address,
        });
        if (!parsed.success) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.register.requiredFieldsError);
            return;
        }
        setLoading(true);
        try {
            const data = await api.post<AuthResponse>(API_ENDPOINTS.auth.register, {
                ...parsed.data,
                role: ROLES.BUYER,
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
                    placeholder={UI_STRINGS.auth.register.phonePlaceholder}
                    placeholderTextColor={colors.textMuted}
                    value={form.phone}
                    onChangeText={(value) => setForm({ ...form, phone: value })}
                    keyboardType="phone-pad"
                />
                <TextInput
                    style={commonStyles.input}
                    placeholder={
                        otpSent
                            ? UI_STRINGS.auth.register.otpPlaceholder
                            : UI_STRINGS.auth.register.otpDisabledPlaceholder
                    }
                    placeholderTextColor={colors.textMuted}
                    value={form.otp}
                    onChangeText={(value) => setForm({ ...form, otp: value })}
                    editable={otpSent}
                />
                <TextInput
                    style={commonStyles.input}
                    placeholder={UI_STRINGS.auth.register.addressPlaceholder}
                    placeholderTextColor={colors.textMuted}
                    value={form.address}
                    onChangeText={(value) => setForm({ ...form, address: value })}
                />

                <TouchableOpacity
                    style={[commonStyles.btnPrimary, { marginTop: 8, opacity: sendingOtp ? 0.7 : 1 }]}
                    onPress={() => {
                        void handleSendOtp();
                    }}
                    disabled={sendingOtp || loading}
                >
                    <Text style={commonStyles.btnText}>
                        {sendingOtp
                            ? UI_STRINGS.auth.register.sendingOtp
                            : otpSent
                                ? UI_STRINGS.auth.register.resendOtp
                                : UI_STRINGS.auth.register.sendOtp}
                    </Text>
                </TouchableOpacity>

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
