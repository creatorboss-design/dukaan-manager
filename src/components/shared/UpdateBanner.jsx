import { useState } from "react";
import { Download, RefreshCw, X } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { useAppUpdateCheck } from "../../hooks/useAppUpdateCheck";
import Modal from "./Modal";
import BigButton from "./BigButton";
import { downloadAndInstallUpdate } from "../../utils/appUpdate";
import { useToast } from "../../contexts/ToastContext";
import { useApp } from "../../contexts/AppContext";
import { t } from "../../utils/translations";

export default function UpdateBanner() {
  const { lang } = useApp();
  const { updateAvailable, latest, currentVersionName } =
    useAppUpdateCheck();

  const [dismissed, setDismissed] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [progress, setProgress] = useState(0);
  const { showToast } = useToast();

  if (!updateAvailable || dismissed || !latest) return null;

  const isAndroid = Capacitor.isNativePlatform();

  const handleUpdate = async () => {
    // Website: clear cached SW assets so reload always fetches the latest deployed build.
    if (!isAndroid) {
      try {
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        if ("serviceWorker" in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.update()));
        }
      } catch (err) {
        console.warn("Cache clear before reload failed:", err);
      }
      window.location.reload();
      return;
    }

    // Android: download and install the latest APK.
    setInstalling(true);

    try {
      await downloadAndInstallUpdate(
        latest.apkUrl,
        (pct) => setProgress(pct)
      );
    } catch (err) {
      console.error("Update failed:", err);
      showToast(
        err.message || "Update failed. Please try again.",
        "error"
      );
      setInstalling(false);
    }
  };

  return (
    <>
      <div className="relative z-50 bg-[#1F124C] text-white px-4 py-2.5 flex items-center justify-between shadow-md border-b border-white/10 safe-area-pt">
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 text-xs sm:text-sm font-semibold flex-1 text-left max-w-2xl mx-auto"
        >
          {isAndroid ? (
            <Download size={15} className="text-[#CBB9FC] shrink-0" />
          ) : (
            <RefreshCw size={15} className="text-[#CBB9FC] shrink-0" />
          )}
          <span>{t("updateAvailable", lang)} (v{latest.versionName}) — {t("tapToUpdate", lang)}</span>
        </button>

        <button
          onClick={() => setDismissed(true)}
          className="text-[#C5B9EE] hover:text-white p-1 ml-2 shrink-0"
          aria-label="Dismiss update banner"
        >
          <X size={15} />
        </button>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => !installing && setModalOpen(false)}
        title={`Update to v${latest.versionName}`}
      >
        <div>
          <p className="text-sm text-[#7B7296] mb-1">
            {t("currentlyOn", lang)} v{currentVersionName}
          </p>

          {latest.releaseNotes && (
            <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-2xl p-3.5 my-3 text-sm text-[#1F124C] whitespace-pre-line">
              {latest.releaseNotes}
            </div>
          )}

          {installing ? (
            <div className="mt-4">
              <div className="w-full bg-[#F4F0FF] rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-[#6342D8] h-2.5 rounded-full transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <p className="text-xs text-[#7B7296] text-center mt-2 font-medium">
                {progress < 100
                  ? `Downloading… ${progress}%`
                  : "Opening installer…"}
              </p>
            </div>
          ) : (
            <BigButton
              onClick={handleUpdate}
              className="w-full mt-2"
            >
              {isAndroid ? t("updateNow", lang) : t("refreshUpdate", lang)}
            </BigButton>
          )}
        </div>
      </Modal>
    </>
  );
}
