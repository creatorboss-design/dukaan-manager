import { useState, useMemo, useEffect } from "react";
import { openExternal } from "../utils/openExternal";
import { toPositiveNumber } from "../utils/validation";
import { formatINR } from "../utils/formatCurrency";
import { buildWhatsAppLink } from "../utils/whatsapp";
import { useSearchParams } from "react-router-dom";
import { useCollection } from "../hooks/useFirestore";
import { useApp } from "../contexts/AppContext";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { friendlyError } from "../utils/friendlyError";
import { t } from "../utils/translations";
import { exportToCSV } from "../utils/exportCSV";
import PageWrapper from "../components/layout/PageWrapper";
import Modal from "../components/shared/Modal";
import BigButton from "../components/shared/BigButton";
import Input from "../components/shared/Input";
import Select from "../components/shared/Select";
import ConfirmDialog from "../components/shared/ConfirmDialog";
import Skeleton from "../components/shared/Skeleton";
import { Plus, Download, TrendingUp, TrendingDown, Trash2, Edit3, Check } from "lucide-react";

const EXPENSE_CATEGORIES = ["Parts", "Rent", "Electricity", "Salary", "Tools", "Transport", "Other"];
const INCOME_CATEGORIES = ["Repair", "Accessory Sale", "Phone Sale", "Other"];

function EntryForm({ onSave, lang, initial }) {
  const [form, setForm] = useState({
    type: "expense", category: "Parts", amount: "", description: "",
    date: new Date().toISOString().split("T")[0], ...initial,
  });
  const [formError, setFormError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const cats = form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      setFormError("");
      try {
        onSave({ ...form, amount: toPositiveNumber(form.amount, "Amount") });
      } catch (err) {
        setFormError(err.message);
      }
    }}>
      <div className="flex gap-2 mb-4 bg-[#F4F0FF] p-1.5 rounded-full border border-[#E5DDFB]">
        {["income", "expense"].map((tp) => (
          <button
            key={tp}
            type="button"
            onClick={() => setForm((f) => ({ ...f, type: tp, category: tp === "income" ? "Repair" : "Parts" }))}
            className={`flex-1 py-2.5 rounded-full font-display font-bold text-xs transition-all ${
              form.type === tp
                ? tp === "income"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-rose-500 text-white shadow-sm"
                : "text-[#7B7296] hover:text-[#1F124C]"
            }`}
          >
            {tp === "income" ? `💰 ${t("income", lang)}` : `💸 ${t("expense", lang)}`}
          </button>
        ))}
      </div>
      <Select label={t("category", lang)} value={form.category} onChange={set("category")} options={cats} />
      <Input label={`${t("amount", lang)} (₹)`} type="number" value={form.amount} onChange={set("amount")} required min="0" />
      <Input label={t("description", lang)} value={form.description} onChange={set("description")} placeholder={t("detailsPlaceholder", lang)} />
      <Input label={t("date", lang)} type="date" value={form.date} onChange={set("date")} />
      {formError && <p className="text-rose-600 text-xs mb-3 font-medium">{formError}</p>}
      <BigButton type="submit">{t("save", lang)}</BigButton>
    </form>
  );
}

function CreditForm({ onSave, lang }) {
  const [form, setForm] = useState({ customerName: "", phone: "", amountOwed: "", dueDate: "", notes: "" });
  const [formError, setFormError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      setFormError("");
      try {
        onSave({ ...form, amountOwed: toPositiveNumber(form.amountOwed, "Amount owed"), paidStatus: false });
      } catch (err) {
        setFormError(err.message);
      }
    }}>
      <Input label={t("customerName", lang)} value={form.customerName} onChange={set("customerName")} required />
      <Input label={t("phone", lang)} value={form.phone} onChange={set("phone")} />
      <Input label={`${t("amountOwed", lang)} (₹)`} type="number" value={form.amountOwed} onChange={set("amountOwed")} required />
      <Input label={t("dueDate", lang)} type="date" value={form.dueDate} onChange={set("dueDate")} />
      <Input label={t("notes", lang)} value={form.notes} onChange={set("notes")} />
      {formError && <p className="text-rose-600 text-xs mb-3 font-medium">{formError}</p>}
      <BigButton type="submit">{t("save", lang)}</BigButton>
    </form>
  );
}

function SupplierForm({ initial, onSave, lang }) {
  const [form, setForm] = useState({ name: "", contact: "", pendingPayment: "0", notes: "", ...initial });
  const [formError, setFormError] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      setFormError("");
      try {
        onSave({ ...form, pendingPayment: toPositiveNumber(form.pendingPayment, "Pending payment", { allowZero: true }) });
      } catch (err) {
        setFormError(err.message);
      }
    }}>
      <Input label={t("supplierName", lang)} value={form.name} onChange={set("name")} required />
      <Input label={t("contact", lang)} value={form.contact} onChange={set("contact")} />
      <Input label={`${t("pendingPayment", lang)} (₹)`} type="number" value={form.pendingPayment} onChange={set("pendingPayment")} />
      <Input label={t("notes", lang)} value={form.notes} onChange={set("notes")} />
      {formError && <p className="text-rose-600 text-xs mb-3 font-medium">{formError}</p>}
      <BigButton type="submit">{t("save", lang)}</BigButton>
    </form>
  );
}

export default function CashBook() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { lang } = useApp();
  const { isOwner, requireAuth } = useAuth();
  const { showToast } = useToast();
  const { data: entries, loading, add, remove } = useCollection("cashbook");
  const { data: credits, add: addCredit, update: updateCredit, remove: removeCredit } = useCollection("credit_tracker");
  const { data: suppliers, add: addSupplier, update: updateSupplier, remove: removeSupplier } = useCollection("suppliers");
  const [modal, setModal] = useState(null);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [tab, setTab] = useState("hisab");
  const [period, setPeriod] = useState("today");
  const [deleteData, setDeleteData] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  const toggleExpand = (id) => setExpandedId((p) => (p === id ? null : id));

  useEffect(() => {
    if (searchParams.get("expense") === "1") { setModal("entry"); setSearchParams({}, { replace: true }); }
  }, [searchParams, setSearchParams]);

  const filtered = useMemo(() => {
    const now = new Date();
    return entries.filter((e) => {
      const d = e.createdAt?.toDate?.() || (e.date ? new Date(e.date) : null);
      if (!d) return period === "all";
      if (period === "today") return d.toDateString() === now.toDateString();
      if (period === "week") return (now - d) / (1000 * 60 * 60 * 24) <= 7;
      if (period === "month") return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      return true;
    });
  }, [entries, period]);

  const totals = useMemo(() => {
    const income = filtered.filter((e) => e.type === "income").reduce((s, e) => s + Number(e.amount || 0), 0);
    const expense = filtered.filter((e) => e.type === "expense").reduce((s, e) => s + Number(e.amount || 0), 0);
    return { income, expense, profit: income - expense };
  }, [filtered]);

  const totalUdhaar = credits.filter((c) => !c.paidStatus).reduce((s, c) => s + Number(c.amountOwed || 0), 0);

  const handleDelete = async () => {
    if (!deleteData || !requireAuth()) return;
    try {
      if (deleteData.type === "entry") await remove(deleteData.id);
      if (deleteData.type === "credit") await removeCredit(deleteData.id);
      if (deleteData.type === "supplier") await removeSupplier(deleteData.id);
      showToast("Deleted successfully", "success");
    } catch {
      showToast("Failed to delete", "error");
    }
    setDeleteData(null);
  };

  const handleMarkPaid = async (id) => {
    if (!requireAuth()) return;
    try {
      await updateCredit(id, { paidStatus: true });
      showToast("Marked as paid", "success");
    } catch {
      showToast("Failed to mark paid", "error");
    }
  };

  return (
    <PageWrapper title={t("cashbook", lang)}>
      <div className="pt-2 space-y-4">
        {/* Top Section Tabs */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {[["hisab", `💰 ${t("hisab", lang)}`], ["udhaar", `🤝 ${t("udhaar", lang)}`], ["suppliers", `🚚 ${t("suppliers", lang)}`]].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-4 py-2 rounded-full text-xs font-display font-bold whitespace-nowrap transition-all ${
                tab === key
                  ? "bg-[#1F124C] text-white shadow-xs"
                  : "bg-white border border-[#E2DCF8] text-[#1F124C] hover:bg-[#F4F0FF]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "hisab" && (
          <>
            {/* Period filter */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {[["today", t("today", lang)], ["week", t("thisWeek", lang)], ["month", t("thisMonth", lang)], ["all", t("all", lang)]].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setPeriod(key)}
                  className={`px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                    period === key
                      ? "bg-[#CBB9FC] text-[#1F124C]"
                      : "bg-[#F4F0FF] text-[#7B7296] hover:text-[#1F124C]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {isOwner && (
              <div className="grid grid-cols-3 gap-2">
                <div className="min-w-0 bg-emerald-50 border border-emerald-200 rounded-3xl p-3 text-center">
                  <p className="text-[11px] text-emerald-700 font-semibold">{t("income", lang)}</p>
                  <p className="font-display text-sm sm:text-lg font-extrabold text-emerald-800 tabular-nums mt-0.5 truncate">
                    {formatINR(totals.income)}
                  </p>
                </div>
                <div className="min-w-0 bg-rose-50 border border-rose-200 rounded-3xl p-3 text-center">
                  <p className="text-[11px] text-rose-700 font-semibold">{t("expense", lang)}</p>
                  <p className="font-display text-sm sm:text-lg font-extrabold text-rose-700 tabular-nums mt-0.5 truncate">
                    {formatINR(totals.expense)}
                  </p>
                </div>
                <div className={`min-w-0 rounded-3xl p-3 text-center border ${totals.profit >= 0 ? "bg-[#F4F0FF] border-[#E5DDFB]" : "bg-amber-50 border-amber-200"}`}>
                  <p className={`text-[11px] font-semibold ${totals.profit >= 0 ? "text-[#6342D8]" : "text-amber-700"}`}>{t("profit", lang)}</p>
                  <p className={`font-display text-sm sm:text-lg font-extrabold tabular-nums mt-0.5 truncate ${totals.profit >= 0 ? "text-[#1F124C]" : "text-amber-800"}`}>
                    {formatINR(totals.profit)}
                  </p>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => setModal("entry")}
                className="flex-1 bg-[#1F124C] text-white rounded-full py-3 font-display font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:bg-[#311F73] active:scale-[0.99] transition-all"
              >
                <Plus size={16} /> {t("addEntry", lang)}
              </button>
              <button
                onClick={() => exportToCSV(entries, "cashbook")}
                title={t("export", lang)}
                className="w-11 h-11 rounded-full bg-[#F4F0FF] border border-[#E5DDFB] text-[#1F124C] flex items-center justify-center hover:bg-[#EAE3FF] transition-colors shrink-0"
              >
                <Download size={18} />
              </button>
            </div>

            <div className="space-y-2.5">
              {loading ? (
                <Skeleton count={4} />
              ) : filtered.length === 0 ? (
                <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl text-center py-10">
                  <p className="font-display font-bold text-sm text-[#7B7296]">{t("noData", lang)}</p>
                </div>
              ) : (
                [...filtered]
                  .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
                  .map((e) => (
                    <div
                      key={e.id}
                      onClick={() => toggleExpand(e.id)}
                      className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-3.5 flex flex-col gap-2 cursor-pointer hover:bg-[#EFE9FE] transition-colors cv-auto animate-card-reveal"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${e.type === "income" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-600"}`}>
                          {e.type === "income" ? <TrendingUp size={17} /> : <TrendingDown size={17} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-display font-bold text-sm text-[#1F124C] truncate">{e.category}</p>
                          <p className="text-[11px] text-[#7B7296]">
                            {e.date || (e.createdAt?.toDate?.()?.toLocaleDateString("en-IN") || "")}
                          </p>
                        </div>
                        <p className={`font-display font-extrabold text-sm tabular-nums ${e.type === "income" ? "text-emerald-600" : "text-rose-600"}`}>
                          {e.type === "income" ? "+" : "-"}{formatINR(e.amount)}
                        </p>
                        {isOwner && (
                          <button
                            onClick={(ev) => { ev.stopPropagation(); setDeleteData({ id: e.id, type: "entry" }); }}
                            aria-label="Delete entry"
                            className="text-[#7B7296] hover:text-rose-500 p-1.5 rounded-full bg-white border border-[#E5DDFB]"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                      {expandedId === e.id && e.description && (
                        <div className="pt-2 border-t border-[#E5DDFB] text-xs text-[#5E547D] bg-white rounded-2xl px-3 py-2 animate-pop-in">
                          <strong className="text-[#1F124C]">{t("notes", lang)}:</strong> {e.description}
                        </div>
                      )}
                    </div>
                  ))
              )}
            </div>
          </>
        )}

        {tab === "udhaar" && (
          <>
            <div className="bg-violet-hero rounded-3xl p-4 text-white flex items-center justify-between shadow-md">
              <span className="text-xs font-semibold uppercase tracking-wider text-white/80">
                {t("totalOutstanding", lang)}
              </span>
              <span className="font-display text-2xl font-extrabold tabular-nums">
                {formatINR(totalUdhaar)}
              </span>
            </div>

            <button
              onClick={() => setModal("credit")}
              className="w-full bg-[#1F124C] text-white rounded-full py-3 font-display font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:bg-[#311F73] active:scale-[0.99] transition-all"
            >
              <Plus size={16} /> {t("addUdhaarEntry", lang)}
            </button>

            <div className="space-y-2.5">
              {credits.map((c) => {
                const waLink = !c.paidStatus
                  ? buildWhatsAppLink(
                      c.phone,
                      `Hi ${c.customerName}, this is a friendly reminder that ₹${c.amountOwed} is pending${c.dueDate ? ` (due ${c.dueDate})` : ""}. Please clear it at your earliest convenience. Thank you!`
                    )
                  : null;
                return (
                  <div
                    key={c.id}
                    onClick={() => toggleExpand(c.id)}
                    className={`rounded-3xl p-4 border cursor-pointer transition-colors ${
                      c.paidStatus
                        ? "bg-white border-emerald-200 opacity-70"
                        : "bg-[#F4F0FF] border-[#E5DDFB] hover:bg-[#EFE9FE]"
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-display font-bold text-[#1F124C] text-sm">{c.customerName}</p>
                        <p className="text-xs text-[#7B7296] mt-0.5">
                          {c.phone} {c.dueDate ? `• ${t("due", lang)}: ${c.dueDate}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className={`font-display font-extrabold text-sm tabular-nums ${c.paidStatus ? "text-emerald-600" : "text-rose-600"}`}>
                          {formatINR(c.amountOwed)}
                        </p>
                        {isOwner && (
                          <button
                            onClick={(ev) => { ev.stopPropagation(); setDeleteData({ id: c.id, type: "credit" }); }}
                            aria-label="Delete credit"
                            className="text-[#7B7296] hover:text-rose-500 p-1.5 rounded-full bg-white border border-[#E5DDFB]"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    {expandedId === c.id && c.notes && (
                      <div className="mt-2 pt-2 border-t border-[#E5DDFB] text-xs text-[#5E547D] bg-white rounded-2xl px-3 py-2">
                        <strong className="text-[#1F124C]">{t("notes", lang)}:</strong> {c.notes}
                      </div>
                    )}
                    <div className="flex gap-2 mt-3">
                      {!c.paidStatus && isOwner && (
                        <button
                          onClick={(ev) => { ev.stopPropagation(); handleMarkPaid(c.id); }}
                          className="text-xs font-bold text-[#1F124C] bg-[#CBB9FC] rounded-full px-3.5 py-1.5 hover:bg-[#BCA5FA] transition-colors"
                        >
                          ✓ {t("markPaid", lang)}
                        </button>
                      )}
                      {waLink && (
                        <button
                          onClick={(ev) => { ev.stopPropagation(); openExternal(waLink); }}
                          className="text-xs font-bold text-white bg-emerald-500 rounded-full px-3.5 py-1.5 hover:bg-emerald-600 active:scale-95 transition-all inline-flex items-center gap-1"
                        >
                          💬 {t("remind", lang)}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === "suppliers" && (
          <>
            <button
              onClick={() => { setEditingSupplier(null); setModal("supplier"); }}
              className="w-full bg-[#1F124C] text-white rounded-full py-3 font-display font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:bg-[#311F73] active:scale-[0.99] transition-all"
            >
              <Plus size={16} /> {t("addSupplier", lang)}
            </button>
            <div className="space-y-2.5">
              {suppliers.length === 0 ? (
                <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl text-center py-10">
                  <p className="font-display font-bold text-sm text-[#7B7296]">{t("noData", lang)}</p>
                </div>
              ) : (
                suppliers.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => toggleExpand(s.id)}
                    className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4 cursor-pointer hover:bg-[#EFE9FE] transition-colors cv-auto animate-card-reveal"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="font-display font-bold text-[#1F124C] text-sm">{s.name}</p>
                        <p className="text-xs text-[#7B7296] mt-0.5">{s.contact}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {Number(s.pendingPayment) > 0 && (
                          <span className="text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1 rounded-full tabular-nums">
                            {t("due", lang)}: {formatINR(s.pendingPayment)}
                          </span>
                        )}
                        {isOwner && (
                          <>
                            <button
                              onClick={(ev) => {
                                ev.stopPropagation();
                                setEditingSupplier(s);
                                setModal("supplier");
                              }}
                              aria-label="Edit supplier"
                              className="text-[#1F124C] hover:text-[#6342D8] p-1.5 rounded-full bg-white border border-[#E5DDFB]"
                            >
                              <Edit3 size={14} />
                            </button>
                            {Number(s.pendingPayment) > 0 && (
                              <button
                                onClick={async (ev) => {
                                  ev.stopPropagation();
                                  if (!requireAuth()) return;
                                  try {
                                    await updateSupplier(s.id, { pendingPayment: 0 });
                                    showToast("Supplier due cleared", "success");
                                  } catch (err) {
                                    showToast(friendlyError(err), "error");
                                  }
                                }}
                                title="Clear Due"
                                className="text-emerald-700 hover:bg-emerald-50 p-1.5 rounded-full bg-white border border-emerald-200"
                              >
                                <Check size={14} />
                              </button>
                            )}
                            <button
                              onClick={(ev) => { ev.stopPropagation(); setDeleteData({ id: s.id, type: "supplier" }); }}
                              aria-label="Delete supplier"
                              className="text-[#7B7296] hover:text-rose-500 p-1.5 rounded-full bg-white border border-[#E5DDFB]"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    {expandedId === s.id && s.notes && (
                      <div className="mt-2 pt-2 border-t border-[#E5DDFB] text-xs text-[#5E547D] bg-white rounded-2xl px-3 py-2 animate-pop-in">
                        <strong className="text-[#1F124C]">{t("notes", lang)}:</strong> {s.notes}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>

      <Modal open={modal === "entry"} onClose={() => setModal(null)} title={t("addCashEntry", lang)}>
        <EntryForm
          onSave={async (form) => {
            if (!requireAuth()) return;
            try {
              await add(form);
              setModal(null);
              showToast("Entry saved", "success");
            } catch (err) {
              showToast(friendlyError(err), "error");
            }
          }}
          lang={lang}
        />
      </Modal>
      <Modal open={modal === "credit"} onClose={() => setModal(null)} title={t("udhaarKhata", lang)}>
        <CreditForm
          onSave={async (form) => {
            if (!requireAuth()) return;
            try {
              await addCredit(form);
              setModal(null);
              showToast("Credit saved", "success");
            } catch (err) {
              showToast(friendlyError(err), "error");
            }
          }}
          lang={lang}
        />
      </Modal>
      <Modal
        open={modal === "supplier"}
        onClose={() => { setModal(null); setEditingSupplier(null); }}
        title={editingSupplier ? t("editSupplier", lang) : t("addSupplier", lang)}
      >
        <SupplierForm
          initial={editingSupplier}
          onSave={async (form) => {
            if (!requireAuth()) return;
            try {
              if (editingSupplier) {
                const { id: _id, ...payload } = form;
                await updateSupplier(editingSupplier.id, payload);
                showToast("Supplier updated", "success");
              } else {
                await addSupplier(form);
                showToast("Supplier saved", "success");
              }
              setModal(null);
              setEditingSupplier(null);
            } catch (err) {
              showToast(friendlyError(err), "error");
            }
          }}
          lang={lang}
        />
      </Modal>

      <ConfirmDialog
        open={!!deleteData}
        onClose={() => setDeleteData(null)}
        onConfirm={handleDelete}
        title={t("confirmDelete", lang)}
        message={t("deleteConfirmMsg", lang)}
      />
    </PageWrapper>
  );
}
