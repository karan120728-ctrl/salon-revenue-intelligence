'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Sidebar from '@/components/shared/Sidebar';
import Topbar from '@/components/shared/Topbar';
import NotifPanel from '@/components/shared/NotifPanel';
import { clearBrowserCsvData } from '@/lib/csvPreview';

const TITLES: Record<string, string> = {
  '/app': 'Executive Dashboard',
  '/app/retention': 'Customer Retention',
  '/app/noshow': 'No-show Prediction',
  '/app/leak': 'Revenue Leak Analysis',
  '/app/staff': 'Staff Performance',
  '/app/inventory': 'Inventory',
  '/app/advisor': 'AI Business Advisor',
  '/app/analytics': 'Analytics',
  '/app/import': 'Import CSV',
};

export default function AppLayoutShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const title = TITLES[pathname] || 'Dashboard';

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('salon_token') : null;
    if (!token) {
      router.replace('/login');
      return;
    }
    setAuthChecked(true);
  }, [router]);

  const handleSignOut = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('salon_token');
      localStorage.removeItem('salon_user');
      clearBrowserCsvData();
    }
    router.push('/');
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--porcelain)] text-sm text-[var(--slate)]">
        Checking access…
      </div>
    );
  }

  return (
    <div className="flex">
      <Sidebar 
        mobileOpen={mobileOpen} 
        setMobileOpen={setMobileOpen} 
        onSignOut={handleSignOut} 
      />
      <div className="flex-1 min-w-0">
        <Topbar 
          title={title} 
          setMobileOpen={setMobileOpen} 
          notifOpen={notifOpen} 
          setNotifOpen={setNotifOpen} 
        />
        {children}
      </div>
      <NotifPanel 
        open={notifOpen} 
        onClose={() => setNotifOpen(false)} 
      />
    </div>
  );
}
