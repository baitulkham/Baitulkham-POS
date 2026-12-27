import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstall() {
  const { dict } = useStore();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in navigator &&
        Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    setIsStandalone(standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  if (isStandalone || hidden || !deferred) return null;

  return (
    <div className="pwa-install">
      <div>
        <strong>Install {dict.brand}</strong>
        <p>{dict.installHint}</p>
      </div>
      <div className="pwa-install-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={async () => {
            await deferred.prompt();
            setDeferred(null);
          }}
        >
          <Download size={16} /> Install
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setHidden(true)}>
          Later
        </button>
      </div>
    </div>
  );
}
