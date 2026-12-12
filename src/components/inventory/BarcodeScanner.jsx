import { useEffect, useRef } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";

export default function BarcodeScanner({ onScan, onClose }) {
  const scannerRef = useRef(null);

  useEffect(() => {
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
      scannerRef.current?.clear().catch(() => {});
    };
  }, [onScan]);

  return (
    <div className="fixed inset-0 bg-[#1F124C]/75 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-4">
      <div className="bg-[#EAE3FF] rounded-[2rem] overflow-hidden w-full max-w-sm shadow-2xl border border-white/50">
        <div className="px-5 py-4">
          <h2 className="text-base font-display font-extrabold text-[#1F124C] text-center">📷 Scan Barcode / QR</h2>
        </div>
        <div className="bg-white rounded-t-[1.75rem] p-4">
          <div id="barcode-scanner-region" className="rounded-2xl overflow-hidden" />
          <button
            onClick={onClose}
            className="w-full mt-4 bg-[#F4F0FF] text-[#1F124C] rounded-full py-3 font-display font-bold text-sm hover:bg-[#EAE3FF] active:scale-95 transition-all"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
