import { Download, ExternalLink, MoreVertical, PlusSquare, Share, Smartphone, X } from 'lucide-react';

interface InstallAppModalProps {
  open: boolean;
  isInstallable: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isInIframe: boolean;
  downloading: boolean;
  downloaded: boolean;
  onClose: () => void;
  onInstall: () => void;
  onDownloadOffline: () => void;
}

export function InstallAppModal({
  open,
  isInstallable,
  isIOS,
  isAndroid,
  isInIframe,
  downloading,
  downloaded,
  onClose,
  onInstall,
  onDownloadOffline,
}: InstallAppModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-6 backdrop-blur-sm">
      <div className="relative flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl bg-white p-6 text-center shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close install guide"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Home Screen App Icon Preview */}
        <div className="flex flex-col items-center gap-2 pt-1">
          <div className="h-22 w-22 overflow-hidden rounded-[22%] shadow-[0_12px_28px_rgba(18,104,201,0.35)] ring-1 ring-slate-200">
            <img
              src="/pwa-192x192.png"
              alt="Sora Wing app icon"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Install Sora Wing
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Adds this app icon to your phone home screen
            </p>
          </div>
        </div>

        {/* One-tap native install when supported */}
        {isInstallable ? (
          <button
            type="button"
            onClick={onInstall}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-amber-300 font-display text-base font-bold text-slate-950 shadow-sm transition-transform hover:bg-amber-200 active:scale-[0.98]"
          >
            <Smartphone className="h-5 w-5" />
            Add to Home Screen
          </button>
        ) : (
          <div className="w-full rounded-2xl bg-sky-50 p-4 text-left text-sm text-slate-700 ring-1 ring-sky-100">
            {isIOS ? (
              <ol className="flex flex-col gap-2.5">
                <li className="flex items-start gap-2.5">
                  <Share className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>
                    Tap <strong>Share</strong> at the bottom of Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>
                    Tap <strong>Add</strong> to place the Sora Wing icon on your phone.
                  </span>
                </li>
              </ol>
            ) : isAndroid ? (
              <ol className="flex flex-col gap-2.5">
                <li className="flex items-start gap-2.5">
                  <MoreVertical className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>
                    Tap the <strong>⋮ menu</strong> at the top right of Chrome.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>
                    Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="flex flex-col gap-2.5">
                <li className="flex items-start gap-2.5">
                  <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>
                    <strong>iPhone:</strong> Open in Safari, tap <strong>Share</strong>, then{' '}
                    <strong>Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MoreVertical className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>
                    <strong>Android:</strong> Open in Chrome, tap <strong>⋮</strong>, then{' '}
                    <strong>Install app</strong>.
                  </span>
                </li>
              </ol>
            )}
          </div>
        )}

        {isInIframe && !isInstallable && (
          <div className="flex w-full items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-left text-xs text-amber-800 ring-1 ring-amber-200/70">
            <ExternalLink className="h-4 w-4 shrink-0 text-amber-600" />
            <span>Open this app link directly in your phone browser to install the icon.</span>
          </div>
        )}

        <div className="flex w-full flex-col gap-2">
          <button
            type="button"
            onClick={onDownloadOffline}
            disabled={downloading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-100 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-200 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {downloaded ? 'Offline File Saved!' : downloading ? 'Saving...' : 'Download Offline File'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-10 w-full rounded-xl text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
