import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { useApp } from "../../contexts/AppContext";
import { t } from "../../utils/translations";

export default function OfflineBanner() {
  const { lang } = useApp();
  const [offline, setOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  if (!offline) return null;
  return (
    <div className="max-w-2xl mx-auto w-full px-4 pb-2">
      <div className="bg-amber-100 border border-amber-300 text-amber-900 rounded-full text-center text-xs py-1.5 px-3 font-semibold flex items-center justify-center gap-1.5 shadow-xs">
        <WifiOff size={13} />
        <span>{t("offlineBanner", lang)}</span>
      </div>
    </div>
  );
}
