'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
    const router = useRouter();
    const [form, setForm] = useState({ name: '', email: '', password: '', role: 'BUYER', phone: '', address: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error);

            router.push('/dashboard');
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

                <form onSubmit={handleSubmit}>
                    <div className="role-selector">
                        <div
                            className={`role-option ${form.role === 'BUYER' ? 'selected' : ''}`}
                            onClick={() => setForm({ ...form, role: 'BUYER' })}
                        >
                            <span className="role-icon">🛒</span>
                            <span className="role-name">Buyer</span>
                            <span className="role-desc">Purchase wholesale products</span>
                        </div>
                        <div
                            className={`role-option ${form.role === 'SELLER' ? 'selected' : ''}`}
                            onClick={() => setForm({ ...form, role: 'SELLER' })}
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
                        <label className="form-label">Email</label>
                        <input type="email" className="form-input" placeholder="you@example.com"
                            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input type="password" className="form-input" placeholder="Min 6 characters"
                            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Phone (optional)</label>
                        <input type="tel" className="form-input" placeholder="+91 9876543210"
                            value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Address (optional)</label>
                        <input type="text" className="form-input" placeholder="Your business address"
                            value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                    </div>

                    <button type="submit" className="btn btn-primary w-full btn-lg" disabled={loading}>
                        {loading ? 'Creating Account...' : 'Create Account'}
                    </button>
                </form>

                <p className="auth-link">
                    Already have an account? <a href="/login">Sign in</a>
                </p>
            </div>
        </div>
    );
}
