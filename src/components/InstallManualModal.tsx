import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  Laptop,
  Monitor,
  Sliders,
  Smartphone,
  X,
} from 'lucide-react';
import {
  detectDevicePlatform,
  PLATFORM_GUIDES,
  type DevicePlatform,
} from '../utils/deviceDetect';
import { SondaLogo } from './SondaLogo';

interface InstallManualModalProps {
  isOpen: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstallNow: () => Promise<boolean>;
  onClose: () => void;
}

const PLATFORM_ORDER: DevicePlatform[] = [
  'android',
  'windows',
  'macos',
  'ios',
  'linux',
];

function getPlatformIcon(platform: DevicePlatform) {
  switch (platform) {
    case 'android':
    case 'ios':
      return <Smartphone className="w-3.5 h-3.5" />;
    case 'macos':
      return <Laptop className="w-3.5 h-3.5" />;
    default:
      return <Monitor className="w-3.5 h-3.5" />;
  }
}

export const InstallManualModal: React.FC<InstallManualModalProps> = ({
  isOpen,
  isInstallable,
  isInstalled,
  onInstallNow,
  onClose,
}) => {
  const detectedPlatform = detectDevicePlatform();
  const [selectedPlatform, setSelectedPlatform] =
    useState<DevicePlatform>(detectedPlatform);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedPlatform(detectDevicePlatform());
      setCopied(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const guide = PLATFORM_GUIDES[selectedPlatform];
  const appUrl =
    typeof window !== 'undefined' ? window.location.origin + '/' : '/';

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission denial
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sonda-manual-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto sonda-scroll rounded-2xl bg-white dark:bg-[#1A1C20] border border-zinc-200 dark:border-white/[0.1] p-5 sm:p-6 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <SondaLogo className="w-9 h-9 shrink-0" />
            <div>
              <h2
                id="sonda-manual-title"
                className="text-base sm:text-lg font-semibold text-zinc-900 dark:text-zinc-100"
              >
                Sonda User Manual & Device Install
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Detected device: {PLATFORM_GUIDES[detectedPlatform].label} · Free open-source music tool
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close user manual"
            className="min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Compatible Device Selector */}
        <div className="mt-4">
          <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
            Select your compatible device
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PLATFORM_ORDER.map((id) => {
              const item = PLATFORM_GUIDES[id];
              const active = selectedPlatform === id;
              const isCurrent = id === detectedPlatform;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedPlatform(id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#FF5A1F] text-white'
                      : 'bg-zinc-100 dark:bg-[#111214] text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-white/[0.08] hover:bg-zinc-200/70 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {getPlatformIcon(id)}
                  <span>
                    {item.label}
                    {isCurrent ? ' (This Device)' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ready-to-Download / Ready-to-Install Action Box */}
        <div className="mt-4 rounded-xl bg-zinc-50 dark:bg-[#111214] border border-zinc-200 dark:border-white/[0.08] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {guide.label} · {guide.installType}
            </span>
            <span className="text-xs font-mono-tabular text-zinc-500 dark:text-zinc-400">
              {guide.packageFormat}
            </span>
          </div>

          <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {guide.summary}
          </p>

          {/* Direct Install / Compatible Link Controls */}
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {isInstallable && !isInstalled && (
              <button
                type="button"
                onClick={() => void onInstallNow()}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FF5A1F] text-white text-xs font-medium flex items-center gap-2 hover:bg-[#e84e17] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Install Sonda on {PLATFORM_GUIDES[detectedPlatform].label}</span>
              </button>
            )}

            <a
              href={appUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium flex items-center gap-2 hover:opacity-90 active:scale-[0.97] transition-all whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Ready-to-Install App Link</span>
            </a>

            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#1A1C20] border border-zinc-200 dark:border-white/[0.08] text-zinc-700 dark:text-zinc-300 text-xs font-medium flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-white/[0.05] transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>

          <p className="mt-3 text-[11px] text-zinc-500 dark:text-zinc-400">
            {guide.nativeNote}
          </p>
        </div>

        {/* Step-by-Step Install Steps */}
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-2.5">
            How to install on {guide.label}
          </h3>
          <ol className="space-y-2.5">
            {guide.steps.map((step, i) => (
              <li
                key={step}
                className="flex items-start gap-3 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed"
              >
                <span className="w-5 h-5 rounded-md bg-zinc-100 dark:bg-[#111214] border border-zinc-200 dark:border-white/[0.08] text-[11px] font-mono-tabular font-semibold text-[#FF5A1F] flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Quick Usage Manual */}
        <div className="mt-5 pt-4 border-t border-zinc-200 dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl bg-zinc-50 dark:bg-[#111214] border border-zinc-200 dark:border-white/[0.06] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
              <FolderOpen className="w-3.5 h-3.5 text-[#FF5A1F]" />
              <span>Loading Local Music</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Click <strong>Scan Folder</strong> to index nested MP3 subfolders, click <strong>Add Files</strong> for individual tracks, or drag and drop folders directly onto Sonda.
            </p>
          </div>

          <div className="rounded-xl bg-zinc-50 dark:bg-[#111214] border border-zinc-200 dark:border-white/[0.06] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
              <Sliders className="w-3.5 h-3.5 text-[#FF5A1F]" />
              <span>5-Band EQ & Controls</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Switch to <strong>5-Band EQ</strong> to adjust 60 Hz–14 kHz sliders or pick presets. Press <strong>Space</strong> on desktop to play or pause anytime.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
