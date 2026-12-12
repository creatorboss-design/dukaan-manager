import { useState, useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { useToast } from "../contexts/ToastContext";
import { Link } from "react-router-dom";
import { useApp } from "../contexts/AppContext";
import { useAuth } from "../contexts/AuthContext";
import { useCollection } from "../hooks/useFirestore";
import { exportToCSV } from "../utils/exportCSV";
import { t } from "../utils/translations";
import PageWrapper from "../components/layout/PageWrapper";
import Input from "../components/shared/Input";
import BigButton from "../components/shared/BigButton";
import { Download, Globe, Shield, Users, BarChart3, ShoppingBag } from "lucide-react";

export default function Settings() {
  const { lang, toggleLang, shopSettings, saveSettings } = useApp();
  const { userProfile, isOwner } = useAuth();
  const { data: repairs } = useCollection("repairs", [], [], { enabled: isOwner });
  const { data: inventory } = useCollection("inventory", [], [], { enabled: isOwner });
  const { data: inventorySales } = useCollection("inventory_sales", [], [], { enabled: isOwner });
  const { data: phones } = useCollection("phones", [], [], { enabled: isOwner });
  const { data: cashbook } = useCollection("cashbook", [], [], { enabled: isOwner });
  const { data: credits } = useCollection("credit_tracker", [], [], { enabled: isOwner });
  const { data: suppliers } = useCollection("suppliers", [], [], { enabled: isOwner });

  const [form, setForm] = useState({ ...shopSettings });
  const [saved, setSaved] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    setForm({ ...shopSettings });
  }, [shopSettings]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    const res = await saveSettings(form);
    if (res.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      showToast("Settings saved successfully", "success");
    } else {
      showToast("Failed to save settings: " + res.error, "error");
    }
  };

  const exportAll = () => {
    exportToCSV(repairs, "repairs");
    setTimeout(() => exportToCSV(inventory, "inventory"), 500);
    setTimeout(() => exportToCSV(inventorySales, "inventory_sales"), 1000);
    setTimeout(() => exportToCSV(phones, "phones"), 1500);
    setTimeout(() => exportToCSV(cashbook, "cashbook"), 2000);
    setTimeout(() => exportToCSV(credits, "udhaar_credit_tracker"), 2500);
    setTimeout(() => exportToCSV(suppliers, "suppliers"), 3000);
  };

  return (
    <PageWrapper title="Settings">
      <div className="pt-2 space-y-4">
        {/* Shop Details */}
        <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-5">
          <h2 className="font-display font-extrabold text-[#1F124C] text-base mb-4">🏪 Shop Details</h2>
          <form onSubmit={handleSave}>
            <Input label={t("shopName", lang)} value={form.shopName} onChange={set("shopName")} />
            <Input label={t("gst", lang)} value={form.gst} onChange={set("gst")} placeholder="Optional" />
            {form.gst && (
              <p className="text-[11px] text-[#7B7296] -mt-1.5 mb-3 px-1 leading-relaxed">
                Invoices will show a Tax Invoice with CGST/SGST split (assumes intra-state supply, 18% total). Verify against your actual GST filing requirements.
              </p>
            )}
            <Input label={t("branch", lang)} value={form.branch} onChange={set("branch")} />
            <Input
              label={`Default ${t("warranty", lang)} (${t("days", lang)})`}
              type="number"
              value={form.warrantyDays}
              onChange={set("warrantyDays")}
            />
            <BigButton type="submit" variant={saved ? "success" : "primary"} className="mt-1">
              {saved ? "✓ Saved!" : "Save Settings"}
            </BigButton>
          </form>
        </div>

        {/* Language */}
        <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center text-[#6342D8] shadow-xs">
              <Globe size={19} />
            </div>
            <div>
              <p className="font-display font-bold text-sm text-[#1F124C]">Language</p>
              <p className="text-xs text-[#7B7296]">Currently: {lang === "en" ? "English" : "हिंदी"}</p>
            </div>
          </div>
          <button
            onClick={toggleLang}
            className="bg-[#CBB9FC] text-[#1F124C] px-4 py-2 rounded-full text-xs font-display font-bold hover:bg-[#BCA5FA] active:scale-95 transition-all"
          >
            {lang === "en" ? "हिंदी" : "English"}
          </button>
        </div>

        {/* Role Info */}
        <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center text-[#6342D8] shadow-xs">
              <Shield size={19} />
            </div>
            <div>
              <p className="font-display font-bold text-sm text-[#1F124C]">{userProfile?.name || "User"}</p>
              <p className="text-xs text-[#7B7296]">{userProfile?.email}</p>
            </div>
          </div>
          <span className="bg-[#1F124C] text-white text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
            {userProfile?.role || "staff"}
          </span>
        </div>

        {/* Backup & Team */}
        {isOwner && (
          <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-5 space-y-3">
            <h2 className="font-display font-extrabold text-[#1F124C] text-base">💾 Data & Team</h2>
            <div className="grid grid-cols-2 gap-2">
              <Link
                to="/analytics"
                className="flex items-center justify-center gap-1.5 bg-[#1F124C] text-white rounded-full py-2.5 px-3 font-display font-bold text-xs hover:bg-[#311F73] transition-colors"
              >
                <BarChart3 size={14} /> {t("analytics", lang)}
              </Link>
              <Link
                to="/sales"
                className="flex items-center justify-center gap-1.5 bg-[#EAE3FF] text-[#1F124C] rounded-full py-2.5 px-3 font-display font-bold text-xs hover:bg-[#D7CBF9] transition-colors"
              >
                <ShoppingBag size={14} /> {t("sales", lang)}
              </Link>
            </div>
            <Link
              to="/team"
              className="w-full flex items-center justify-center gap-2 bg-[#CBB9FC] text-[#1F124C] rounded-full py-3 font-display font-bold text-sm hover:bg-[#BCA5FA] transition-colors"
            >
              <Users size={16} /> Manage Staff Approvals
            </Link>
            <button
              onClick={exportAll}
              className="w-full flex items-center justify-center gap-2 bg-[#1F124C] text-white rounded-full py-3 font-display font-bold text-sm hover:bg-[#311F73] transition-colors shadow-md"
            >
              <Download size={16} /> Export All Data (CSV)
            </button>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button onClick={() => exportToCSV(repairs, "repairs")} className="text-xs font-semibold text-[#1F124C] bg-white border border-[#E2DCF8] rounded-full py-2 hover:bg-[#EAE3FF]">Repairs</button>
              <button onClick={() => exportToCSV(inventory, "inventory")} className="text-xs font-semibold text-[#1F124C] bg-white border border-[#E2DCF8] rounded-full py-2 hover:bg-[#EAE3FF]">Inventory</button>
              <button onClick={() => exportToCSV(phones, "phones")} className="text-xs font-semibold text-[#1F124C] bg-white border border-[#E2DCF8] rounded-full py-2 hover:bg-[#EAE3FF]">Phones</button>
              <button onClick={() => exportToCSV(cashbook, "cashbook")} className="text-xs font-semibold text-[#1F124C] bg-white border border-[#E2DCF8] rounded-full py-2 hover:bg-[#EAE3FF]">Cash Book</button>
              <button onClick={() => exportToCSV(credits, "udhaar_credit_tracker")} className="text-xs font-semibold text-[#1F124C] bg-white border border-[#E2DCF8] rounded-full py-2 hover:bg-[#EAE3FF]">Udhaar</button>
              <button onClick={() => exportToCSV(suppliers, "suppliers")} className="text-xs font-semibold text-[#1F124C] bg-white border border-[#E2DCF8] rounded-full py-2 hover:bg-[#EAE3FF]">Suppliers</button>
            </div>
          </div>
        )}

        {!Capacitor.isNativePlatform() && (
          <div className="bg-[#EAE3FF] border border-[#D7CBF9] rounded-3xl p-4">
            <h2 className="font-display font-bold text-[#1F124C] text-sm mb-2">📲 Install on Phone</h2>
            <p className="text-xs text-[#5E547D] mb-1">
              <strong className="text-[#1F124C]">Android (Chrome):</strong> Tap menu → &quot;Add to Home Screen&quot;
            </p>
            <p className="text-xs text-[#5E547D]">
              <strong className="text-[#1F124C]">iPhone (Safari):</strong> Tap Share → &quot;Add to Home Screen&quot;
            </p>
          </div>
        )}

        <p className="text-center text-xs text-[#9A90B8] pb-2 font-medium">
          Dukaan Manager v1.1.5 • Powered by Firebase
        </p>
      </div>
    </PageWrapper>
  );
}
