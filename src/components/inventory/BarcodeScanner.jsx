import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Html5QrcodeScanner } from "html5-qrcode";
import { useApp } from "../../contexts/AppContext";
import { t } from "../../utils/translations";

export default function BarcodeScanner({ onScan, onClose }) {
  const { lang } = useApp();
  const scannerRef = useRef(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const scanner = new Html5QrcodeScanner(
      "barcode-scanner-region",
      { fps: 10, qrbox: { width: 250, height: 150 } },
      /* verbose= */ false
    );
    scannerRef.current = scanner;

    scanner.render(
      (decodedText) => {
        onScan(decodedText);
        scanner.clear().catch(() => {});
      },
      () => {
        // ignore per-frame scan failures — fires constantly while scanning
      }
    );

    return () => {
      document.body.style.overflow = prevOverflow;
      scannerRef.current?.clear().catch(() => {});
    };
  }, [onScan]);

  return createPortal(
    <div
      className="fixed inset-0 bg-[#1F124C]/75 backdrop-blur-sm z-[110] flex items-center justify-center p-4 animate-modal-backdrop"
      onClick={onClose}
    >
      <div
        className="bg-[#EAE3FF] rounded-[2rem] overflow-hidden w-full max-w-sm max-h-[88dvh] flex flex-col shadow-2xl border border-white/50 animate-modal-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 shrink-0">
          <h2 className="text-base font-display font-extrabold text-[#1F124C] text-center">
            📷 {t("scanBarcodeTitle", lang)}
          </h2>
        </div>
        <div className="bg-white rounded-t-[1.75rem] p-4 overflow-y-auto flex-1">
          <div id="barcode-scanner-region" className="rounded-2xl overflow-hidden" />
          <button
            onClick={onClose}
            className="w-full mt-4 bg-[#F4F0FF] text-[#1F124C] rounded-full py-3 font-display font-bold text-sm hover:bg-[#EAE3FF] active:scale-95 transition-all"
          >
            {t("cancel", lang)}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
