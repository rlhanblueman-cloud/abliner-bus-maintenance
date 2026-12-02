import React, {useState} from 'react';
import {Download, Share, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({variant = 'full'}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'compact') return null;
    return (
      <div className="flex items-center gap-2 rounded-xl border border-[#64FFDA]/30 bg-[#64FFDA]/10 px-4 py-3 text-sm text-[#64FFDA]">
        <Smartphone className="h-4 w-4 shrink-0" />
        <span>App is installed in standalone mode on this device.</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'compact'
            ? 'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#64FFDA] px-2.5 py-1.5 text-xs font-bold text-[#0A192F] transition active:scale-[0.98] whitespace-nowrap shrink-0'
            : 'flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#64FFDA] px-4 py-3 text-sm font-bold text-[#0A192F] shadow-md transition hover:bg-[#52e8c4] active:scale-[0.98]'
        }
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{variant === 'compact' ? 'Install' : 'Install App to Home Screen'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'compact'
              ? 'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#64FFDA]/40 bg-[#112240] px-2.5 py-1.5 text-xs font-semibold text-[#64FFDA] transition active:scale-[0.98] whitespace-nowrap shrink-0'
              : 'flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#64FFDA]/40 bg-[#1D2D50] px-4 py-3 text-sm font-semibold text-[#64FFDA] transition hover:bg-[#233554] active:scale-[0.98]'
          }
        >
          <Share className="h-4 w-4 shrink-0" />
          <span>{variant === 'compact' ? 'Install' : 'Install on iPhone / iPad'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-[#233554] bg-[#112240] p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-white">Install on iOS</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#8892B0] hover:bg-[#1D2D50] hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-[#CCD6F6]">
                <li>1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                <li>2. Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>3. Tap <strong>Add</strong> to launch A&amp;B Bus Shop offline.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-xl bg-[#64FFDA] py-2.5 text-sm font-bold text-[#0A192F]"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (variant === 'compact') {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowAndroidGuide(true)}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#233554] bg-[#1D2D50] px-4 py-3 text-sm font-semibold text-[#CCD6F6] transition hover:border-[#64FFDA]/50 hover:text-[#64FFDA]"
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>How to Install App (Android / Chrome)</span>
      </button>

      {showAndroidGuide && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-[#233554] bg-[#112240] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Install Android App</h3>
              <button
                type="button"
                onClick={() => setShowAndroidGuide(false)}
                aria-label="Close install instructions"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#8892B0] hover:bg-[#1D2D50] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ol className="mt-3 space-y-2 text-sm text-[#CCD6F6]">
              <li>1. Open the browser menu (three dots in Chrome).</li>
              <li>2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
              <li>3. Confirm to launch A&amp;B Bus Shop full-screen offline.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowAndroidGuide(false)}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-[#64FFDA] py-2.5 text-sm font-bold text-[#0A192F]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};
