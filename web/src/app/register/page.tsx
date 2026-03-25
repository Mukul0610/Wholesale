'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_ENDPOINTS, ROLES, ROUTES } from '@/lib/constants';
import type { UserRole } from '@/lib/types';

type RegisterForm = {
    name: string;
    role: UserRole;
    phone: string;
    address: string;
    otp: string;
};

export default function RegisterPage() {
    const router = useRouter();
    const [form, setForm] = useState<RegisterForm>({ name: '', role: ROLES.BUYER, phone: '', address: '', otp: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [sendingOtp, setSendingOtp] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [devOtp, setDevOtp] = useState<string | null>(null);

    const sendOtp = async () => {
        setError('');
        setDevOtp(null);
        setSendingOtp(true);
        try {
            const res = await fetch(API_ENDPOINTS.auth.startOtp, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: form.phone }),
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
            const res = await fetch(API_ENDPOINTS.auth.register, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            router.push(ROUTES.dashboard);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Registration failed';
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card fade-in" style={{ maxWidth: '520px' }}>
                <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🏪</div>
                    <h1 className="auth-title">Create Account</h1>
                    <p className="auth-subtitle">Join the WholesaleHub marketplace</p>
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                {devOtp && (
                    <div className="alert alert-success">Dev OTP: {devOtp}</div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="role-selector">
                        <div
                            className={`role-option ${form.role === ROLES.BUYER ? 'selected' : ''}`}
                            onClick={() => setForm({ ...form, role: ROLES.BUYER })}
                        >
                            <span className="role-icon">🛒</span>
                            <span className="role-name">Buyer</span>
                            <span className="role-desc">Purchase wholesale products</span>
                        </div>
                        <div
                            className={`role-option ${form.role === ROLES.SELLER ? 'selected' : ''}`}
                            onClick={() => setForm({ ...form, role: ROLES.SELLER })}
                        >
                            <span className="role-icon">📦</span>
                            <span className="role-name">Seller</span>
                            <span className="role-desc">List products for sale</span>
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Full Name</label>
                        <input type="text" className="form-input" placeholder="John Doe"
                            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Phone</label>
                        <input type="tel" className="form-input" placeholder="+91 9876543210"
                            value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
                    </div>

                    <div className="form-group">
                        <label className="form-label">OTP</label>
                        <input type="text" className="form-input" placeholder={otpSent ? 'Enter 6-digit OTP' : 'Send OTP first'}
                            value={form.otp} onChange={(e) => setForm({ ...form, otp: e.target.value })} disabled={!otpSent} />
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
                        <button type="button" className="btn btn-secondary w-full" onClick={sendOtp} disabled={sendingOtp || loading}>
                            {sendingOtp ? 'Sending…' : (otpSent ? 'Resend OTP' : 'Send OTP')}
                        </button>
                        <button type="submit" className="btn btn-primary w-full" disabled={loading || !otpSent}>
                            {loading ? 'Creating…' : 'Create Account'}
                        </button>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Address (optional)</label>
                        <input type="text" className="form-input" placeholder="Your business address"
                            value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                    </div>

                </form>

                <p className="auth-link">
                    Already have an account? <a href={ROUTES.login}>Sign in</a>
                </p>
            </div>
        </div>
    );
}
