import React from 'react';
import { SondaLogo } from './SondaLogo';

interface PWAInstallButtonProps {
  isInstallable: boolean;
  isInstalled: boolean;
  onInstall: () => Promise<boolean>;
  onOpenManual: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  isInstallable,
  isInstalled,
  onInstall,
  onOpenManual,
}) => {
  if (isInstalled) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void onInstall();
    } else {
      onOpenManual();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium flex items-center gap-2 hover:opacity-90 active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap shrink-0"
    >
      <SondaLogo className="w-4 h-4" />
      <span>Install Sonda</span>
    </button>
  );
};
