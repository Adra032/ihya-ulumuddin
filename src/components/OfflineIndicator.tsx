import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-[var(--color-bronze)] bg-[var(--color-paper-soft)] px-3.5 py-2 text-xs font-medium text-[var(--color-ink)] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[var(--color-bronze)] shrink-0" />
      <span>Mode Offline — Rekaman audio dan naskah PDF tersimpan tetap dapat diakses.</span>
    </div>
  );
}
