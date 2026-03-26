import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../api';
import { API_ENDPOINTS, ROLES, STORAGE_KEYS, UI_STRINGS } from '../constants';
import { colors, commonStyles } from '../theme';

export function LoginScreen({ navigation }: { navigation: any }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        AsyncStorage.getItem(STORAGE_KEYS.token).then(token => {
            if (token) navigation.replace('Main');
        });
    }, [navigation]);

    const handleLogin = async () => {
        if (!email || !password) return Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.emptyFieldsError);
        setLoading(true);
        try {
            const data = await api.post(API_ENDPOINTS.auth.login, { email, password });
            if (data.user.role !== ROLES.SELLER) {
                Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.login.wrongRoleError);
                return;
            }
            await AsyncStorage.setItem(STORAGE_KEYS.token, data.token);
            await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
            navigation.replace('Main');
        } catch (err: any) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView style={commonStyles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <ScrollView contentContainerStyle={{ flex: 1, justifyContent: 'center', padding: 24 }}>
                <View style={{ alignItems: 'center', marginBottom: 32 }}>
                    <Text style={{ fontSize: 48, marginBottom: 8 }}>{UI_STRINGS.auth.login.icon}</Text>
                    <Text style={[commonStyles.title, { fontSize: 28, textAlign: 'center' }]}>{UI_STRINGS.common.appName}</Text>
                    <Text style={commonStyles.subtitle}>{UI_STRINGS.auth.login.subtitle}</Text>
                </View>

                <TextInput style={commonStyles.input} placeholder={UI_STRINGS.auth.login.emailPlaceholder} placeholderTextColor={colors.textMuted}
                    value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
                <TextInput style={commonStyles.input} placeholder={UI_STRINGS.auth.login.passwordPlaceholder} placeholderTextColor={colors.textMuted}
                    value={password} onChangeText={setPassword} secureTextEntry />

                <TouchableOpacity style={[commonStyles.btnPrimary, { marginTop: 8 }]} onPress={handleLogin} disabled={loading}>
                    <Text style={commonStyles.btnText}>{loading ? UI_STRINGS.auth.login.submitting : UI_STRINGS.auth.login.submit}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={{ marginTop: 20, alignItems: 'center' }} onPress={() => navigation.navigate('Register')}>
                    <Text style={{ color: colors.textSecondary }}>
                        {UI_STRINGS.auth.login.registerPrompt} <Text style={{ color: colors.accentSecondary }}>{UI_STRINGS.auth.login.registerAction}</Text>
                    </Text>
                </TouchableOpacity>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

export function RegisterScreen({ navigation }: { navigation: any }) {
    const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', address: '' });
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        if (!form.name || !form.email || !form.password) return Alert.alert(UI_STRINGS.common.alertErrorTitle, UI_STRINGS.auth.register.requiredFieldsError);
        setLoading(true);
        try {
            const data = await api.post(API_ENDPOINTS.auth.register, { ...form, role: ROLES.SELLER });
            await AsyncStorage.setItem(STORAGE_KEYS.token, data.token);
            await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
            navigation.replace('Main');
        } catch (err: any) {
            Alert.alert(UI_STRINGS.common.alertErrorTitle, err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView style={commonStyles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 60 }}>
                <Text style={[commonStyles.title, { fontSize: 28 }]}>{UI_STRINGS.auth.register.title}</Text>
                <Text style={commonStyles.subtitle}>{UI_STRINGS.auth.register.subtitle}</Text>

                <TextInput style={commonStyles.input} placeholder={UI_STRINGS.auth.register.namePlaceholder} placeholderTextColor={colors.textMuted}
                    value={form.name} onChangeText={v => setForm({ ...form, name: v })} />
                <TextInput style={commonStyles.input} placeholder={UI_STRINGS.auth.register.emailPlaceholder} placeholderTextColor={colors.textMuted}
                    value={form.email} onChangeText={v => setForm({ ...form, email: v })} keyboardType="email-address" autoCapitalize="none" />
                <TextInput style={commonStyles.input} placeholder={UI_STRINGS.auth.register.passwordPlaceholder} placeholderTextColor={colors.textMuted}
                    value={form.password} onChangeText={v => setForm({ ...form, password: v })} secureTextEntry />
                <TextInput style={commonStyles.input} placeholder={UI_STRINGS.auth.register.phonePlaceholder} placeholderTextColor={colors.textMuted}
                    value={form.phone} onChangeText={v => setForm({ ...form, phone: v })} keyboardType="phone-pad" />
                <TextInput style={commonStyles.input} placeholder={UI_STRINGS.auth.register.addressPlaceholder} placeholderTextColor={colors.textMuted}
                    value={form.address} onChangeText={v => setForm({ ...form, address: v })} />

                <TouchableOpacity style={[commonStyles.btnPrimary, { marginTop: 8 }]} onPress={handleRegister} disabled={loading}>
                    <Text style={commonStyles.btnText}>{loading ? UI_STRINGS.auth.register.submitting : UI_STRINGS.auth.register.submit}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={{ marginTop: 20, alignItems: 'center' }} onPress={() => navigation.goBack()}>
                    <Text style={{ color: colors.textSecondary }}>
                        {UI_STRINGS.auth.register.loginPrompt} <Text style={{ color: colors.accentSecondary }}>{UI_STRINGS.auth.register.loginAction}</Text>
                    </Text>
                </TouchableOpacity>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}
