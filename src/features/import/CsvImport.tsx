'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Icon from '@/components/ui/Icon';
import { fetchApi } from '@/lib/api';
import { buildBrowserCsvSandbox, saveBrowserCsvData, getBrowserCsvData, clearBrowserCsvData } from '@/lib/csvPreview';

interface ImportResult {
  sourceSystem: string;
  sourceDisplayName: string;
  dateOrder: 'DMY' | 'MDY';
  dryRun: boolean;
  rowsParsed: number;
  staffCount: number;
  servicesCount: number;
  customersCount: number;
  appointmentsCount: number;
  paymentsCount: number;
  bookedValue: number;
  verifiedRevenue: number;
  dateRangeStart: string | null;
  dateRangeEnd: string | null;
  warnings: string[];
}

export default function CsvImport() {
  const router = useRouter();
  const [fileName, setFileName] = useState('');
  const [csvText, setCsvText] = useState('');
  const [locale, setLocale] = useState<'AUTO' | 'DMY' | 'MDY'>('AUTO');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [needsLocaleChoice, setNeedsLocaleChoice] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [hasBrowserData, setHasBrowserData] = useState(() => getBrowserCsvData() !== null);
  const [accessUnlocked, setAccessUnlocked] = useState(false);
  const [isRealAccount, setIsRealAccount] = useState(false);
  const [accessTokenInput, setAccessTokenInput] = useState('');
  const [accessError, setAccessError] = useState('');
  const [checkingAccess, setCheckingAccess] = useState(true);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('salon_token') || '' : '';
    const real = Boolean(token && token !== 'demo-token' && process.env.NEXT_PUBLIC_DEMO_MODE !== 'true');
    setIsRealAccount(real);
    if (real) {
      setAccessUnlocked(true);
      setCheckingAccess(false);
      return;
    }
    fetch('/api/import-access')
      .then((r) => r.json())
      .then((d) => setAccessUnlocked(Boolean(d?.unlocked)))
      .catch(() => setAccessUnlocked(false))
      .finally(() => setCheckingAccess(false));
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccessError('');
    try {
      const res = await fetch('/api/import-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: accessTokenInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data?.unlocked) {
        setAccessError(data?.message || 'Invalid access token.');
        return;
      }
      setAccessUnlocked(true);
      setAccessTokenInput('');
    } catch {
      setAccessError('Could not verify access token right now.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setError('');
    setResult(null);
    setNeedsLocaleChoice(false);
    if (!file) return;

    if (file.size > 4.5 * 1024 * 1024) {
      setError('File is larger than 4.5MB. Please split large exports into smaller chunks.');
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.readAsText(file);
  };

  const runImport = async (dryRun: boolean, overrideLocale?: 'DMY' | 'MDY') => {
    if (!accessUnlocked) {
      setError('CSV Import is locked. Sign in with an approved account or enter your access token.');
      return;
    }
    if (!csvText.trim()) {
      setError('Please select a CSV file first.');
      return;
    }
    setLoading(true);
    setError('');
    setNeedsLocaleChoice(false);

    const chosenLocale = overrideLocale ?? (locale === 'AUTO' ? undefined : locale);
    const token = typeof window !== 'undefined' ? localStorage.getItem('salon_token') || '' : '';
    const isDemo = !token || token === 'demo-token' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

    try {
      if (isDemo) {
        const sandbox = buildBrowserCsvSandbox(csvText, chosenLocale, dryRun);
        if (!dryRun) {
          saveBrowserCsvData(sandbox);
          setHasBrowserData(true);
        }
        setResult(sandbox.preview);
        return;
      }
      const res = await fetchApi('/api/import', {
        method: 'POST',
        body: JSON.stringify({
          csvText,
          ...(chosenLocale ? { locale: chosenLocale } : {}),
          dryRun,
        }),
      });
      setResult(res.data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Import failed.';
      if (msg.toLowerCase().includes('ambiguous date')) {
        setNeedsLocaleChoice(true);
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-5 lg:p-8 space-y-6 fade-up max-w-4xl">
      <div className="card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl">Import Booking CSV</h2>
            <p className="text-sm text-[var(--slate)] mt-1">
              Automatically detects <strong>Square</strong>, <strong>Vagaro</strong>, <strong>Fresha</strong>, <strong>Timely</strong>, <strong>Treatwell</strong>, or <strong>Custom / Anonymised CSVs</strong> (including initials like <code>S.M.</code> paired with <code>client_id</code> like <code>C001</code>).
            </p>
          </div>
          {hasBrowserData && (
            <button
              type="button"
              onClick={() => { clearBrowserCsvData(); setHasBrowserData(false); setResult(null); }}
              className="text-xs font-semibold px-3 py-1.5 rounded-full border border-[var(--line)] hover:bg-[var(--paper)]"
            >
              Reset to Sample Data
            </button>
          )}
        </div>

        {/* Access Gate — shown when viewing in Demo Mode without a verified token */}
        {!checkingAccess && !accessUnlocked && !isRealAccount && (
          <div className="rounded-2xl border border-amber-300 bg-[#FCF1E1] p-5 space-y-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-900">Access Required</p>
              <p className="text-sm text-amber-950 mt-1">
                CSV Import is disabled for public demo sessions. Sign in with an approved salon account, or enter the one-time access token sent to you.
              </p>
            </div>
            <form onSubmit={handleUnlock} className="flex flex-wrap gap-2.5">
              <input
                type="password"
                value={accessTokenInput}
                onChange={(e) => setAccessTokenInput(e.target.value)}
                placeholder="Enter your access token"
                className="flex-1 min-w-[200px] rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-[var(--ink)]"
              />
              <button type="submit" className="btn-primary text-xs !py-2 !px-5">
                Unlock Import
              </button>
            </form>
            {accessError && <p className="text-xs font-medium text-red-700">{accessError}</p>}
            <p className="text-xs text-amber-900/80">
              Need permission? Email{' '}
              <a href="mailto:marloweandrose@gmail.com" className="underline font-semibold">
                marloweandrose@gmail.com
              </a>
              .
            </p>
          </div>
        )}

        {/* File Picker */}
        <label className={`block border-2 border-dashed border-[var(--line)] rounded-2xl p-8 text-center bg-[var(--paper)] transition-colors ${accessUnlocked ? 'hover:border-[var(--ink)] cursor-pointer' : 'opacity-50 pointer-events-none'}`}>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            disabled={!accessUnlocked}
            className="hidden"
          />
          <div className="w-11 h-11 rounded-full bg-[var(--ink)] text-white flex items-center justify-center mx-auto mb-3">
            <Icon name="box" size={18} />
          </div>
          <p className="font-medium text-sm">
            {fileName ? `Selected: ${fileName}` : 'Click to choose a .csv export file'}
          </p>
          <p className="text-xs text-[var(--slate)] mt-1">
            Max 4.5MB · Up to 10,000 rows · Delete client names/phones/emails if testing anonymised data
          </p>
        </label>

        {/* Date Order Selector */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label htmlFor="csv-locale" className="text-xs font-semibold uppercase tracking-wide text-[var(--slate)]">
              Date format
            </label>
            <select
              id="csv-locale"
              value={locale}
              onChange={(e) => setLocale(e.target.value as 'AUTO' | 'DMY' | 'MDY')}
              className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-sm outline-none"
            >
              <option value="AUTO">Auto-detect</option>
              <option value="DMY">DD/MM/YYYY (UK / AU)</option>
              <option value="MDY">MM/DD/YYYY (US)</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!accessUnlocked || !csvText || loading}
              onClick={() => runImport(true)}
              className="btn-secondary text-sm disabled:opacity-40"
            >
              {loading ? 'Checking...' : 'Preview (Dry Run)'}
            </button>
            <button
              type="button"
              disabled={!accessUnlocked || !csvText || loading}
              onClick={() => runImport(false)}
              className="btn-primary text-sm disabled:opacity-40"
            >
              {loading ? 'Importing...' : 'Import to Dashboard'}
            </button>
          </div>
        </div>

        {/* Ambiguous Date Quick Resolve */}
        {needsLocaleChoice && (
          <div className="rounded-2xl bg-[#FCF1E1] border border-amber-300 p-4 space-y-3">
            <p className="text-sm font-medium text-amber-950">
              Your CSV has dates like <code>05/06/2026</code> that could be UK or US format. Pick which format your salon uses:
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => { setLocale('DMY'); runImport(true, 'DMY'); }}
                className="px-4 py-2 rounded-full bg-[var(--ink)] text-white text-xs font-semibold"
              >
                DD/MM/YYYY (UK / AU)
              </button>
              <button
                type="button"
                onClick={() => { setLocale('MDY'); runImport(true, 'MDY'); }}
                className="px-4 py-2 rounded-full bg-white border border-amber-400 text-xs font-semibold text-amber-950"
              >
                MM/DD/YYYY (US)
              </button>
            </div>
          </div>
        )}

        {error && !needsLocaleChoice && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Result Summary */}
        {result && (
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--sage-soft)] text-[var(--sage)]">
                  {result.dryRun ? 'Preview Ready (Not Saved Yet)' : 'Import Complete'}
                </span>
                <h3 className="font-display text-xl mt-2">
                  Detected source: {result.sourceDisplayName}
                </h3>
                <p className="text-xs text-[var(--slate)]">
                  Date format: {result.dateOrder === 'DMY' ? 'DD/MM/YYYY' : 'MM/DD/YYYY'} · {result.rowsParsed} rows parsed
                </p>
              </div>
              {!result.dryRun && (
                <button onClick={() => router.push('/app')} className="btn-primary text-xs !py-2 !px-4">
                  View Dashboard
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-xl p-3 border border-[var(--line)]">
                <p className="text-[11px] uppercase text-[var(--slate)] font-semibold">Customers</p>
                <p className="font-mono text-xl mt-1">{result.customersCount}</p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-[var(--line)]">
                <p className="text-[11px] uppercase text-[var(--slate)] font-semibold">Appointments</p>
                <p className="font-mono text-xl mt-1">{result.appointmentsCount}</p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-[var(--line)]">
                <p className="text-[11px] uppercase text-[var(--slate)] font-semibold">Stylists</p>
                <p className="font-mono text-xl mt-1">{result.staffCount}</p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-[var(--line)]">
                <p className="text-[11px] uppercase text-[var(--slate)] font-semibold">Verified Revenue</p>
                <p className="font-mono text-xl mt-1">£{result.verifiedRevenue.toLocaleString()}</p>
              </div>
            </div>

            {result.warnings.length > 0 && (
              <div className="text-xs text-[var(--slate)] space-y-1 pt-2 border-t border-[var(--line)]">
                <p className="font-semibold text-[var(--ink)]">Warnings ({result.warnings.length}):</p>
                {result.warnings.map((w, i) => (
                  <p key={i}>• {w}</p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
