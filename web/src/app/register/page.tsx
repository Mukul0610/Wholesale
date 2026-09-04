'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_ENDPOINTS, ROLES, ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';
import { normalizePhoneInput } from '@/lib/phoneUtils';
import type { UserRole } from '@/lib/types';
import { auth } from '@/lib/firebase/client';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';

declare global {
    interface Window {
        recaptchaVerifier: any;
    }
}

const REGISTER_UI = UI_STRINGS.auth.register;
const AUTH_COMMON_UI = UI_STRINGS.auth.common;

type RegisterForm = {
    name: string;
    role: UserRole;
    phone: string;
    password?: string;
    address: string;
    otp: string;
};

function getOtpPlaceholder(otpSent: boolean): string {
    if (otpSent) {
        return AUTH_COMMON_UI.otpPlaceholderReady;
    }

    return AUTH_COMMON_UI.otpPlaceholderWaiting;
}

function getOtpButtonLabel(sendingOtp: boolean, otpSent: boolean, countdown: number): React.ReactNode {
    if (sendingOtp) {
        return <><span className="spinner-small" style={{marginRight: '8px'}} /> {AUTH_COMMON_UI.sendingOtp}</>;
    }
    
    if (countdown > 0) {
        return formatUiString(AUTH_COMMON_UI.resendInTemplate, { seconds: String(countdown) });
    }

    if (otpSent) {
        return AUTH_COMMON_UI.resendOtp;
    }

    return AUTH_COMMON_UI.sendOtp;
}

export default function RegisterPage(): React.JSX.Element {
    const router = useRouter();
    const [form, setForm] = useState<RegisterForm>({ name: '', role: ROLES.BUYER, phone: '', password: '', address: '', otp: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [countdown, setCountdown] = useState(0);
    const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

    const resetRecaptcha = (): void => {
        if (window.recaptchaVerifier) {
            window.recaptchaVerifier.clear();
            window.recaptchaVerifier = null;
        }
    };

    const sendOtp = async (): Promise<void> => {
        if (countdown > 0) return;
        
        setError('');
        setSendingOtp(true);
        try {
            // Always create a fresh verifier to avoid stale/broken state
            resetRecaptcha();
            window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
                size: 'invisible'
            });

            const formattedPhone = normalizePhoneInput(form.phone);
            const confirmation = await signInWithPhoneNumber(auth, formattedPhone, window.recaptchaVerifier);
            setConfirmationResult(confirmation);
            setOtpSent(true);
            
            // Start 60 second countdown
            setCountdown(60);
            const timer = setInterval(() => {
                setCountdown((prev) => {
                    if (prev <= 1) {
                        clearInterval(timer);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        } catch (err: any) {
            // Reset the verifier so the next attempt starts fresh
            resetRecaptcha();
            const message = err.message || AUTH_COMMON_UI.fallbackSendOtpError;
            setError(message);
        } finally {
            setSendingOtp(false);
        }
    };
    
    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
        const val = e.target.value.replace(/[^\d+]/g, '');
        setForm({ ...form, phone: val });
    };

    const handleSubmit = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault();
        if (!confirmationResult) return;

        setError('');
        setLoading(true);

        try {
            const credential = await confirmationResult.confirm(form.otp);
            const firebaseToken = await credential.user.getIdToken();

            const normalizedPhone = normalizePhoneInput(form.phone);
            const res = await fetch(API_ENDPOINTS.auth.register, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...form, phone: normalizedPhone, firebaseToken }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            router.push(ROUTES.dashboard);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : REGISTER_UI.fallbackSubmitError;
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card fade-in" style={{ maxWidth: '520px' }}>
                <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>{AUTH_COMMON_UI.storeIcon}</div>
                    <h1 className="auth-title">{REGISTER_UI.title}</h1>
                    <p className="auth-subtitle">{REGISTER_UI.subtitle}</p>
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                <div id="recaptcha-container"></div>

                <form onSubmit={handleSubmit}>
                    <div className="role-selector">
                        <div
                            className={`role-option ${form.role === ROLES.BUYER ? 'selected' : ''}`}
                            onClick={() => setForm({ ...form, role: ROLES.BUYER })}
                        >
                            <span className="role-icon">🛒</span>
                            <span className="role-name">{REGISTER_UI.buyerRoleName}</span>
                            <span className="role-desc">{REGISTER_UI.buyerRoleDescription}</span>
                        </div>
                        <div
                            className={`role-option ${form.role === ROLES.SELLER ? 'selected' : ''}`}
                            onClick={() => setForm({ ...form, role: ROLES.SELLER })}
                        >
                            <span className="role-icon">📦</span>
                            <span className="role-name">{REGISTER_UI.sellerRoleName}</span>
                            <span className="role-desc">{REGISTER_UI.sellerRoleDescription}</span>
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">{REGISTER_UI.fullNameLabel}</label>
                        <input type="text" className="form-input" placeholder={REGISTER_UI.fullNamePlaceholder}
                            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                    </div>

                    <div className="form-group">
                        <label className="form-label">{AUTH_COMMON_UI.phoneLabel}</label>
                        <input
                            type="tel"
                            className="form-input"
                            placeholder={AUTH_COMMON_UI.phonePlaceholder}
                            value={form.phone}
                            onChange={handlePhoneChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">{AUTH_COMMON_UI.passwordLabel}</label>
                        <input
                            type="password"
                            className="form-input"
                            placeholder={AUTH_COMMON_UI.passwordPlaceholder}
                            value={form.password || ''}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">{AUTH_COMMON_UI.otpLabel}</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder={getOtpPlaceholder(otpSent)}
                            value={form.otp}
                            onChange={(e) => setForm({ ...form, otp: e.target.value })}
                            disabled={!otpSent}
                        />
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
                        <button
                            type="button"
                            className="btn btn-secondary w-full"
                            onClick={sendOtp}
                            disabled={sendingOtp || loading || countdown > 0}
                        >
                            {getOtpButtonLabel(sendingOtp, otpSent, countdown)}
                        </button>
                        <button type="submit" className="btn btn-primary w-full" disabled={loading || !otpSent}>
                            {loading ? <><span className="spinner-small" style={{marginRight: '8px', borderTopColor: '#fff'}} /> {REGISTER_UI.submitting}</> : REGISTER_UI.submit}
                        </button>
                    </div>

                    <div className="form-group">
                        <label className="form-label">{REGISTER_UI.addressLabel}</label>
                        <input type="text" className="form-input" placeholder={REGISTER_UI.addressPlaceholder}
                            value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                    </div>

                </form>

                <p className="auth-link">
                    {REGISTER_UI.loginPrompt} <a href={ROUTES.login}>{REGISTER_UI.loginAction}</a>
                </p>
            </div>
        </div>
    );
}
