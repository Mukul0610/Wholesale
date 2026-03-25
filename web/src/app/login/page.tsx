'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_ENDPOINTS, ROUTES } from '@/lib/constants';

export default function LoginPage() {
    const router = useRouter();
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [otpSent, setOtpSent] = useState(false);
    const [devOtp, setDevOtp] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);

    const sendOtp = async () => {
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
            if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
            setOtpSent(true);
            if (data.otp) setDevOtp(String(data.otp));
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Failed to send OTP';
            setError(message);
        } finally {
            setSendingOtp(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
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
            const message = err instanceof Error ? err.message : 'Login failed';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card fade-in">
                <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🏪</div>
                    <h1 className="auth-title">Welcome back</h1>
                    <p className="auth-subtitle">Sign in with your phone number</p>
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                {devOtp && (
                    <div className="alert alert-success">Dev OTP: {devOtp}</div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Phone</label>
                        <input
                            type="tel"
                            className="form-input"
                            placeholder="+91 9876543210"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">OTP</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder={otpSent ? 'Enter 6-digit OTP' : 'Send OTP first'}
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            disabled={!otpSent}
                        />
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
                        <button type="button" className="btn btn-secondary w-full" onClick={sendOtp} disabled={sendingOtp || loading}>
                            {sendingOtp ? 'Sending…' : (otpSent ? 'Resend OTP' : 'Send OTP')}
                        </button>
                        <button type="submit" className="btn btn-primary w-full" disabled={loading || !otpSent}>
                            {loading ? 'Signing in…' : 'Sign In'}
                        </button>
                    </div>
                </form>

                <p className="auth-link">
                    Don&apos;t have an account? <a href={ROUTES.register}>Create one</a>
                </p>
            </div>
        </div>
    );
}
