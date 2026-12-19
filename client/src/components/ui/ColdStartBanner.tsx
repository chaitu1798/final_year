import React, { useEffect, useState } from 'react';
import { subscribeColdStart } from '../../services/api';
import { Loader2 } from 'lucide-react';

export const ColdStartBanner: React.FC = () => {
  const [wakingUp, setWakingUp] = useState(false);

  useEffect(() => {
    return subscribeColdStart(setWakingUp);
  }, []);

  if (!wakingUp) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 max-w-sm bg-[#0F2942] text-white border border-amber-500/40 rounded-lg px-4 py-3 shadow-lg flex items-center space-x-3 text-xs"
    >
      <Loader2 className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
      <span>
        Waking up server (free-tier cold start can take ~30s), please wait...
      </span>
    </div>
  );
};
