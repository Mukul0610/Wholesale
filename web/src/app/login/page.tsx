'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_ENDPOINTS, ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';

const LOGIN_UI = UI_STRINGS.auth.login;
const AUTH_COMMON_UI = UI_STRINGS.auth.common;

export default function LoginPage(): React.JSX.Element {
    const router = useRouter();
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [devOtp, setDevOtp] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);

    const sendOtp = async (): Promise<void> => {
        setError('');
        setDevOtp(null);
        setSendingOtp(true);
        try {
            const res = await fetch(API_ENDPOINTS.auth.startOtp, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || AUTH_COMMON_UI.fallbackSendOtpError);
            setOtpSent(true);
            if (data.otp) setDevOtp(String(data.otp));
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : AUTH_COMMON_UI.fallbackSendOtpError;
            setError(message);
        } finally {
            setSendingOtp(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch(API_ENDPOINTS.auth.login, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, otp }),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            router.push(ROUTES.dashboard);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : LOGIN_UI.fallbackSubmitError;
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card fade-in">
                <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>{AUTH_COMMON_UI.storeIcon}</div>
                    <h1 className="auth-title">{LOGIN_UI.title}</h1>
                    <p className="auth-subtitle">{LOGIN_UI.subtitle}</p>
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                {devOtp && (
                    <div className="alert alert-success">{formatUiString(AUTH_COMMON_UI.devOtpTemplate, { otp: devOtp })}</div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">{AUTH_COMMON_UI.phoneLabel}</label>
                        <input
                            type="tel"
                            className="form-input"
                            placeholder={AUTH_COMMON_UI.phonePlaceholder}
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">{AUTH_COMMON_UI.otpLabel}</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder={
                                otpSent
                                    ? AUTH_COMMON_UI.otpPlaceholderReady
                                    : AUTH_COMMON_UI.otpPlaceholderWaiting
                            }
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            disabled={!otpSent}
                        />
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
                        <button
                            type="button"
                            className="btn btn-secondary w-full"
                            onClick={sendOtp}
                            disabled={sendingOtp || loading}
                        >
                            {sendingOtp
                                ? AUTH_COMMON_UI.sendingOtp
                                : (otpSent ? AUTH_COMMON_UI.resendOtp : AUTH_COMMON_UI.sendOtp)}
                        </button>
                        <button type="submit" className="btn btn-primary w-full" disabled={loading || !otpSent}>
                            {loading ? LOGIN_UI.submitting : LOGIN_UI.submit}
                        </button>
                    </div>
                </form>

                <p className="auth-link">
                    {LOGIN_UI.registerPrompt} <a href={ROUTES.register}>{LOGIN_UI.registerAction}</a>
                </p>
            </div>
        </div>
    );
}
