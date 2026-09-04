'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_ENDPOINTS, ROUTES, UI_STRINGS, formatUiString } from '@/lib/constants';
import { normalizePhoneInput } from '@/lib/phoneUtils';

const LOGIN_UI = UI_STRINGS.auth.login;
const AUTH_COMMON_UI = UI_STRINGS.auth.common;

export default function LoginPage(): React.JSX.Element {
    const router = useRouter();
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
        const val = e.target.value.replace(/[^\d+]/g, '');
        setPhone(val);
    };

    const handleSubmit = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const normalizedPhone = normalizePhoneInput(phone);
            const res = await fetch(API_ENDPOINTS.auth.login, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: normalizedPhone, password }),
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


                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">{AUTH_COMMON_UI.phoneLabel}</label>
                        <input
                            type="tel"
                            className="form-input"
                            placeholder={AUTH_COMMON_UI.phonePlaceholder}
                            value={phone}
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
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
                        <button type="submit" className="btn btn-primary w-full" disabled={loading}>
                            {loading ? <><span className="spinner-small" style={{ marginRight: '8px', borderTopColor: '#fff' }} /> {LOGIN_UI.submitting}</> : LOGIN_UI.submit}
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
