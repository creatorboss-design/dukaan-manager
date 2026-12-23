import { useState, useMemo, useEffect } from "react";
import { formatINR } from "../utils/formatCurrency";
import { toPositiveNumber } from "../utils/validation";
import { useSearchParams } from "react-router-dom";
import { useCollection } from "../hooks/useFirestore";
import { useApp } from "../contexts/AppContext";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { t, tl } from "../utils/translations";
import { exportToCSV } from "../utils/exportCSV";
import PageWrapper from "../components/layout/PageWrapper";
import Modal from "../components/shared/Modal";
import BigButton from "../components/shared/BigButton";
import Input from "../components/shared/Input";
import Select from "../components/shared/Select";
import ConfirmDialog from "../components/shared/ConfirmDialog";
import Skeleton from "../components/shared/Skeleton";
import { Plus, Search, Download, Calculator, Trash2, Smartphone } from "lucide-react";

const CONDITIONS = ["Excellent", "Good", "Fair", "Poor"];
const EXCHANGE_RATES = { Excellent: 0.65, Good: 0.5, Fair: 0.35, Poor: 0.2 };

function ExchangeCalc({ onClose, lang }) {
  const [mrp, setMrp] = useState("");
  const [condition, setCondition] = useState("Good");
  const estimated = mrp ? Math.round(Number(mrp) * (EXCHANGE_RATES[condition] || 0.5)) : null;
  return (
    <div>
      <Input label={`${t("originalMrp", lang)} (₹)`} type="number" value={mrp} onChange={(e) => setMrp(e.target.value)} />
      <Select label={t("condition", lang)} value={condition} onChange={(e) => setCondition(e.target.value)} options={CONDITIONS} />
      {estimated !== null && (
        <div className="bg-violet-hero rounded-3xl p-5 mt-3 text-center text-white shadow-lg">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/75 mb-1">
            {t("estimatedExchangeValue", lang)}
          </p>
          <p className="font-display text-3xl font-extrabold tabular-nums">{formatINR(estimated)}</p>
        </div>
      )}
      <button
        onClick={onClose}
        className="w-full mt-4 bg-[#F4F0FF] text-[#1F124C] rounded-full py-3 font-display font-bold text-sm hover:bg-[#EAE3FF] transition-colors"
      >
        {t("close", lang)}
      </button>
    </div>
  );
}

function PhoneForm({ initial, onSave, lang }) {
  const [form, setForm] = useState({
    brand: "", model: "", imei: "", condition: "Good", purchasePrice: "", sellerName: "",
    salePrice: "", buyerName: "", buyerPhone: "", warrantyDays: "30", notes: "",
    status: "In Stock", ...initial,
  });
  const [formError, setFormError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      setFormError("");
      try {
        const payload = {
          ...form,
          purchasePrice: form.purchasePrice !== "" ? toPositiveNumber(form.purchasePrice, "Purchase price", { allowZero: true }) : 0,
          salePrice: form.salePrice !== "" ? toPositiveNumber(form.salePrice, "Sale price", { allowZero: true }) : 0,
          warrantyDays: form.warrantyDays !== "" ? toPositiveNumber(form.warrantyDays, "Warranty days", { allowZero: true }) : 30,
        };
        onSave(payload);
      } catch (err) {
        setFormError(err.message);
      }
    }}>
      <div className="grid grid-cols-2 gap-2.5">
        <Input label={t("brand", lang)} value={form.brand} onChange={set("brand")} required />
        <Input label={t("model", lang)} value={form.model} onChange={set("model")} required />
      </div>
      <Input label={t("imei", lang)} value={form.imei} onChange={set("imei")} placeholder="15-digit IMEI" />
      <Select label={t("condition", lang)} value={form.condition} onChange={set("condition")} options={CONDITIONS} />
      <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-2xl p-3.5 mb-3">
        <p className="text-[11px] font-bold text-[#6342D8] tracking-wider mb-2">{t("purchase", lang)}</p>
        <div className="grid grid-cols-2 gap-2">
          <Input label={`${t("purchasePrice", lang)} (₹)`} type="number" value={form.purchasePrice} onChange={set("purchasePrice")} />
          <Input label={t("sellerName", lang)} value={form.sellerName} onChange={set("sellerName")} />
        </div>
      </div>
      <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-2xl p-3.5 mb-3">
        <p className="text-[11px] font-bold text-[#6342D8] tracking-wider mb-2">{t("saleSection", lang)}</p>
        <div className="grid grid-cols-2 gap-2">
          <Input label={`${t("salePrice", lang)} (₹)`} type="number" value={form.salePrice} onChange={set("salePrice")} />
          <Input label={t("buyerName", lang)} value={form.buyerName} onChange={set("buyerName")} />
        </div>
        <Input label={t("buyerPhone", lang)} value={form.buyerPhone} onChange={set("buyerPhone")} />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Input label={`${t("warranty", lang)} (${t("days", lang)})`} type="number" value={form.warrantyDays} onChange={set("warrantyDays")} />
        <Select label={t("status", lang)} value={form.status} onChange={set("status")} options={["In Stock", "Sold"]} />
      </div>
      {formError && <p className="text-rose-600 text-xs mb-3 font-medium">{formError}</p>}
      <BigButton type="submit">{t("save", lang)}</BigButton>
    </form>
  );
}

export default function Phones() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { lang } = useApp();
  const { isOwner, requireAuth } = useAuth();
  const { showToast } = useToast();
  const { data: phones, loading, add, update, remove } = useCollection("phones");
  const { add: addCash } = useCollection("cashbook");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => {
    if (searchParams.get("new") === "1") { setModal("form"); setSearchParams({}, { replace: true }); }
  }, [searchParams, setSearchParams]);

  const filtered = useMemo(() => phones.filter((p) => {
    const m = !search || `${p.brand} ${p.model} ${p.imei}`.toLowerCase().includes(search.toLowerCase());
    const s = statusFilter === "All" || p.status === statusFilter;
    return m && s;
  }), [phones, search, statusFilter]);

  const handleSave = async (form) => {
    if (!requireAuth()) return;
    try {
      if (selected) {
        await update(selected.id, form);
        if (form.status === "Sold" && form.salePrice && selected.status !== "Sold") {
          await addCash({ type: "income", category: "Phone Sale", amount: Number(form.salePrice), description: `${form.brand} ${form.model}` });
        }
        showToast("Phone updated", "success");
      } else {
        await add({ ...form });
        if (form.status === "Sold" && form.salePrice) {
          await addCash({ type: "income", category: "Phone Sale", amount: Number(form.salePrice), description: `${form.brand} ${form.model}` });
        }
        showToast("Phone added to inventory", "success");
      }
      setModal(null); setSelected(null);
    } catch {
      showToast("Failed to save phone", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteId || !requireAuth()) return;
    try {
      await remove(deleteId);
      showToast("Phone deleted", "success");
    } catch {
      showToast("Failed to delete phone", "error");
    }
    setDeleteId(null);
  };

  return (
    <PageWrapper title={t("phones", lang)}>
      <div className="pt-2 space-y-4">
        <div className="flex gap-2 items-center">
          <div className="flex-1 min-w-0 relative">
            <Search size={16} className="absolute start-4 top-1/2 -translate-y-1/2 text-[#7B7296]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchPhonesPlaceholder", lang)}
              className="w-full ps-10 pe-4 py-3 bg-[#F4F0FF] border border-[#E5DDFB] rounded-full text-sm text-[#1F124C] placeholder:text-[#9A90B8] focus:outline-none focus:ring-2 focus:ring-[#6342D8]/30"
            />
          </div>
          <button
            onClick={() => setModal("calc")}
            title={t("exchangeCalc", lang)}
            className="w-11 h-11 rounded-full bg-[#F4F0FF] border border-[#E5DDFB] text-[#1F124C] flex items-center justify-center hover:bg-[#EAE3FF] active:scale-95 transition-all shrink-0"
          >
            <Calculator size={18} className="text-[#6342D8]" />
          </button>
          <button
            onClick={() => exportToCSV(phones, "phones")}
            title={t("export", lang)}
            className="w-11 h-11 rounded-full bg-[#F4F0FF] border border-[#E5DDFB] text-[#1F124C] flex items-center justify-center hover:bg-[#EAE3FF] active:scale-95 transition-all shrink-0"
          >
            <Download size={18} />
          </button>
          <button
            onClick={() => { setSelected(null); setModal("form"); }}
            title={t("addPhone", lang)}
            className="w-11 h-11 rounded-full bg-[#1F124C] text-white flex items-center justify-center shadow-md hover:bg-[#311F73] active:scale-95 transition-all shrink-0"
          >
            <Plus size={20} />
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {["All", "In Stock", "Sold"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                statusFilter === s
                  ? "bg-[#1F124C] text-white shadow-xs"
                  : "bg-white border border-[#E2DCF8] text-[#1F124C] hover:bg-[#F4F0FF]"
              }`}
            >
              {tl(s, lang)}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {loading ? (
            <Skeleton count={4} />
          ) : filtered.length === 0 ? (
            <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl text-center py-12 px-6">
              <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center mx-auto mb-3 shadow-xs text-[#6342D8]">
                <Smartphone size={26} />
              </div>
              <p className="font-display font-bold text-[#1F124C] text-sm">{t("noData", lang)}</p>
            </div>
          ) : (
            filtered.map((p) => {
              const profit = p.salePrice && p.purchasePrice ? Number(p.salePrice) - Number(p.purchasePrice) : null;
              return (
                <div key={p.id} className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4 hover:shadow-md transition-all duration-200 cv-auto animate-card-reveal">
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <div className="min-w-0">
                      <p className="font-display font-extrabold text-[#1F124C] text-base truncate">
                        {p.brand} {p.model}
                      </p>
                      <p className="text-xs text-[#7B7296] mt-0.5">
                        {tl(p.condition, lang)} {p.imei ? `• IMEI: ${p.imei}` : ""}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                        p.status === "Sold"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-[#CBB9FC] text-[#1F124C]"
                      }`}
                    >
                      {tl(p.status, lang)}
                    </span>
                  </div>

                  {isOwner && (
                    <div className="bg-white border border-[#ECE6FC] rounded-2xl px-3.5 py-2.5 text-xs text-[#5E547D] mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="tabular-nums">
                        {t("buy", lang)}: <strong className="text-[#1F124C]">{formatINR(p.purchasePrice)}</strong>
                        {p.salePrice ? (
                          <>
                            {" "}→ {t("sell", lang)}: <strong className="text-[#1F124C]">{formatINR(p.salePrice)}</strong>
                          </>
                        ) : null}
                      </span>
                      {profit !== null && (
                        <span
                          className={`font-bold px-2.5 py-0.5 rounded-full tabular-nums ${
                            profit >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"
                          }`}
                        >
                          {profit >= 0 ? "+" : ""}{formatINR(profit)}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      onClick={() => { setSelected(p); setModal("form"); }}
                      className="flex-1 text-xs font-display font-bold text-[#1F124C] bg-white border border-[#E2DCF8] rounded-full py-2 px-4 hover:bg-[#EAE3FF] transition-colors"
                    >
                      {t("edit", lang)}
                    </button>
                    {isOwner && (
                      <button
                        onClick={() => setDeleteId(p.id)}
                        aria-label="Delete phone"
                        className="text-rose-500 bg-white border border-rose-200 rounded-full p-2 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <Modal open={modal === "form"} onClose={() => { setModal(null); setSelected(null); }} title={selected ? t("editPhone", lang) : t("addPhone", lang)}>
        <PhoneForm initial={selected} onSave={handleSave} lang={lang} />
      </Modal>
      <Modal open={modal === "calc"} onClose={() => setModal(null)} title={t("exchangeCalc", lang)}>
        <ExchangeCalc onClose={() => setModal(null)} lang={lang} />
      </Modal>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title={t("confirmDelete", lang)}
        message={t("deleteConfirmMsg", lang)}
      />
    </PageWrapper>
  );
}
