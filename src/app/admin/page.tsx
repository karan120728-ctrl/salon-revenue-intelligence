'use client';

import { useState, useEffect, useCallback } from 'react';
import Icon from '@/components/ui/Icon';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const ADMIN_TOKEN_KEY = 'mr_admin_token';

interface AdminStats {
  totalSalons: number;
  activeCodes: number;
  totalLeads: number;
  totalImports: number;
}

interface AccessCodeRow {
  id: string;
  codePrefix: string;
  label: string;
  expiresAt: string;
  revokedAt: string | null;
  usedCount: number;
  lastUsedAt: string | null;
  createdAt: string;
}

interface SalonRow {
  id: string;
  name: string;
  createdAt: string;
  users: Array<{ email: string; role: string }>;
  _count: { importLogs: number };
}

interface LeadRow {
  id: string;
  ownerName: string;
  salonName: string;
  email: string;
  bookingSystem: string;
  chairs: number;
  status: string;
  createdAt: string;
}

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [codes, setCodes] = useState<AccessCodeRow[]>([]);
  const [salons, setSalons] = useState<SalonRow[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [label, setLabel] = useState('');
  const [days, setDays] = useState('7');
  const [newPlainCode, setNewPlainCode] = useState('');
  const [copied, setCopied] = useState(false);

  const loadOverview = useCallback(async (adminToken: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/admin/overview`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401 || res.status === 403) {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        setToken(null);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setError(json?.message || 'Could not load admin overview.');
        return;
      }
      setStats(json.data.stats);
      setCodes(json.data.codes);
      setSalons(json.data.salons);
      setLeads(json.data.leads);
    } catch {
      setError('Could not reach backend API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? sessionStorage.getItem(ADMIN_TOKEN_KEY) : null;
    if (saved) {
      setToken(saved);
      loadOverview(saved);
    }
  }, [loadOverview]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok || !json?.token) {
        setLoginError(json?.message || 'Invalid admin credentials.');
        return;
      }
      sessionStorage.setItem(ADMIN_TOKEN_KEY, json.token);
      setToken(json.token);
      setPassword('');
      loadOverview(json.token);
    } catch {
      setLoginError('Could not connect to backend API.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleGenerateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setNewPlainCode('');
    try {
      const res = await fetch(`${API_BASE}/api/admin/codes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ label: label.trim() || 'Salon Trial', expiresInDays: Number(days) }),
      });
      const json = await res.json();
      if (res.ok && json?.data?.plainCode) {
        setNewPlainCode(json.data.plainCode);
        setLabel('');
        loadOverview(token);
      }
    } catch {
      setError('Failed to generate access code.');
    }
  };

  const handleRevoke = async (id: string) => {
    if (!token) return;
    await fetch(`${API_BASE}/api/admin/codes/${id}/revoke`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    loadOverview(token);
  };

  const handleSignOut = () => {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken(null);
    setStats(null);
    setCodes([]);
    setSalons([]);
    setLeads([]);
    setNewPlainCode('');
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-[var(--ink)] flex items-center justify-center p-6">
        <form onSubmit={handleLogin} className="w-full max-w-sm bg-white rounded-3xl p-8 space-y-5 shadow-2xl">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[var(--ink)] flex items-center justify-center">
              <Icon name="scissors" size={15} className="text-white" />
            </div>
            <div>
              <h1 className="font-display text-xl">Platform Admin</h1>
              <p className="text-xs text-[var(--slate)]">Marlowe &amp; Rose · Restricted</p>
            </div>
          </div>

          <div className="space-y-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Admin email"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--ink)]"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin password"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--ink)]"
            />
          </div>

          {loginError && <p className="text-xs text-red-600 font-medium">{loginError}</p>}

          <button type="submit" disabled={loggingIn} className="w-full btn-primary justify-center disabled:opacity-50">
            {loggingIn ? 'Signing in…' : 'Sign in as Admin'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--porcelain)] text-[var(--ink)]">
      <header className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between border-b border-[var(--line)]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[var(--ink)] flex items-center justify-center">
            <Icon name="scissors" size={14} className="text-white" />
          </div>
          <span className="font-display text-lg">Marlowe &amp; Rose · Admin</span>
        </div>
        <button onClick={handleSignOut} className="text-xs font-semibold px-4 py-2 rounded-full border border-[var(--line)] hover:bg-white">
          Sign out
        </button>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {error && <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Registered Salons', value: stats?.totalSalons ?? '—' },
            { label: 'Active Access Codes', value: stats?.activeCodes ?? '—' },
            { label: 'Leak Report Leads', value: stats?.totalLeads ?? '—' },
            { label: 'CSV Imports Run', value: stats?.totalImports ?? '—' },
          ].map((k) => (
            <div key={k.label} className="card p-5 bg-white">
              <p className="text-xs uppercase font-semibold text-[var(--slate)]">{k.label}</p>
              <p className="font-mono text-3xl mt-2">{k.value}</p>
            </div>
          ))}
        </div>

        {/* 1-Click Access Code Generator */}
        <div className="card p-6 bg-white space-y-4">
          <div>
            <h2 className="font-display text-xl">CSV Import Access Codes</h2>
            <p className="text-xs text-[var(--slate)]">Generate a temporary code to unlock /app/import instantly — zero Vercel redeploy.</p>
          </div>
          <form onSubmit={handleGenerateCode} className="flex flex-wrap gap-3">
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Label (e.g. BonBon Salon)"
              className="flex-1 min-w-[200px] rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2 text-sm outline-none"
            />
            <select
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-sm outline-none"
            >
              <option value="1">24 hours</option>
              <option value="7">7 days</option>
              <option value="30">30 days</option>
            </select>
            <button type="submit" className="btn-primary text-xs !py-2 !px-5">
              Generate Code
            </button>
          </form>

          {newPlainCode && (
            <div className="rounded-xl bg-[var(--sage-soft)] border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[var(--sage)]">Copy this code now (only shown once):</p>
                <p className="font-mono text-lg font-bold text-[var(--ink)] mt-0.5">{newPlainCode}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(newPlainCode);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="text-xs font-semibold px-4 py-2 rounded-full bg-white border border-emerald-300"
              >
                {copied ? 'Copied!' : 'Copy Code'}
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-[var(--slate)] border-b border-[var(--line)]">
                  <th className="py-2 pr-4">Label</th>
                  <th className="py-2 pr-4">Prefix</th>
                  <th className="py-2 pr-4">Expires</th>
                  <th className="py-2 pr-4">Uses</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {codes.length === 0 ? (
                  <tr><td colSpan={6} className="py-4 text-xs text-[var(--slate)]">{loading ? 'Loading…' : 'No access codes yet.'}</td></tr>
                ) : codes.map((c) => {
                  const expired = new Date(c.expiresAt) <= new Date();
                  const status = c.revokedAt ? 'Revoked' : expired ? 'Expired' : 'Active';
                  return (
                    <tr key={c.id} className="border-b border-[var(--line)] last:border-0">
                      <td className="py-2.5 pr-4 font-medium">{c.label}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{c.codePrefix}</td>
                      <td className="py-2.5 pr-4 text-xs text-[var(--slate)]">{new Date(c.expiresAt).toLocaleDateString('en-GB')}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{c.usedCount}</td>
                      <td className="py-2.5 pr-4">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {status}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        {status === 'Active' && (
                          <button onClick={() => handleRevoke(c.id)} className="text-xs font-semibold text-rose-700 hover:underline">
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Registered Salons (Metadata ONLY) */}
        <div className="card p-6 bg-white">
          <h2 className="font-display text-xl mb-1">Registered Salons (Metadata Only)</h2>
          <p className="text-xs text-[var(--slate)] mb-4">Zero client names, phone numbers, or revenue numbers are exposed here.</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-[var(--slate)] border-b border-[var(--line)]">
                  <th className="py-2 pr-4">Salon</th>
                  <th className="py-2 pr-4">Owner Email</th>
                  <th className="py-2 pr-4">CSV Imports</th>
                  <th className="py-2">Joined</th>
                </tr>
              </thead>
              <tbody>
                {salons.length === 0 ? (
                  <tr><td colSpan={4} className="py-4 text-xs text-[var(--slate)]">No salons registered yet.</td></tr>
                ) : salons.map((s) => (
                  <tr key={s.id} className="border-b border-[var(--line)] last:border-0">
                    <td className="py-2.5 pr-4 font-medium">{s.name}</td>
                    <td className="py-2.5 pr-4 text-xs text-[var(--slate)]">{s.users[0]?.email ?? '—'}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs">{s._count.importLogs}</td>
                    <td className="py-2.5 text-xs text-[var(--slate)]">{new Date(s.createdAt).toLocaleDateString('en-GB')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Free Leak Report Leads */}
        <div className="card p-6 bg-white">
          <h2 className="font-display text-xl mb-4">Free Leak Report Leads</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase text-[var(--slate)] border-b border-[var(--line)]">
                  <th className="py-2 pr-4">Owner</th>
                  <th className="py-2 pr-4">Salon</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">System</th>
                  <th className="py-2 pr-4">Chairs</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {leads.length === 0 ? (
                  <tr><td colSpan={6} className="py-4 text-xs text-[var(--slate)]">No leads yet.</td></tr>
                ) : leads.map((l) => (
                  <tr key={l.id} className="border-b border-[var(--line)] last:border-0">
                    <td className="py-2.5 pr-4 font-medium">{l.ownerName}</td>
                    <td className="py-2.5 pr-4">{l.salonName}</td>
                    <td className="py-2.5 pr-4 text-xs text-[var(--slate)]">{l.email}</td>
                    <td className="py-2.5 pr-4 text-xs">{l.bookingSystem}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs">{l.chairs}</td>
                    <td className="py-2.5 text-xs font-semibold">{l.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
