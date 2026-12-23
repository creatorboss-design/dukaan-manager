import { useState, useMemo, useEffect } from "react";
import { openExternal } from "../utils/openExternal";
import { buildWhatsAppLink } from "../utils/whatsapp";
import { toPositiveNumber } from "../utils/validation";
import { formatINR } from "../utils/formatCurrency";
import { useSearchParams } from "react-router-dom";
import { useCollection } from "../hooks/useFirestore";
import { useApp } from "../contexts/AppContext";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { t, tl } from "../utils/translations";
import { uploadToCloudinary } from "../utils/cloudinary";
import PageWrapper from "../components/layout/PageWrapper";
import Modal from "../components/shared/Modal";
import BigButton from "../components/shared/BigButton";
import Input from "../components/shared/Input";
import Select from "../components/shared/Select";
import StatusBadge from "../components/shared/StatusBadge";
import ConfirmDialog from "../components/shared/ConfirmDialog";
import Skeleton from "../components/shared/Skeleton";
import { Plus, Search, FileText, AlertCircle, Trash2, Cloud, CloudOff, ExternalLink, Check } from "lucide-react";
import { serverTimestamp } from "firebase/firestore";

const STATUSES = ["Received", "Diagnosing", "Parts Ordered", "Repairing", "Ready", "Delivered"];
const STATUS_ORDER = { Received: 0, Diagnosing: 1, "Parts Ordered": 2, Repairing: 3, Ready: 4, Delivered: 5 };

const COMMON_ISSUES = [
  "Screen Broken", "Battery Drain", "Not Charging", "Speaker Issue", "Mic Issue",
  "Camera Issue", "Software Problem", "Water Damage", "Power Button", "Volume Button",
  "Touch Not Working", "Network Issue", "SIM Slot", "Heating Issue", "Other",
];

const ISSUE_PRICES = {
  "Screen Broken": 800, "Battery Drain": 400, "Not Charging": 300, "Speaker Issue": 250,
  "Mic Issue": 250, "Camera Issue": 600, "Software Problem": 200, "Water Damage": 1000,
  "Power Button": 300, "Volume Button": 200, "Touch Not Working": 700, "Network Issue": 350,
  "SIM Slot": 400, "Heating Issue": 300,
};

function RepairForm({ initial, onSave, lang, allRepairs }) {
  const { shopSettings } = useApp();
  const [form, setForm] = useState({
    customerName: "", phone: "", deviceModel: "", brand: "", issue: "",
    estimatedCost: "", advancePaid: "0", deliveryDate: "", warrantyDays: shopSettings.warrantyDays || 30,
    notes: "", status: "Received",
    ...initial,
  });

  const set = (k) => (e) => {
    const val = e.target.value;
    if (k === "issue") {
      setForm((f) => ({ ...f, issue: val, estimatedCost: ISSUE_PRICES[val] || f.estimatedCost }));
    } else {
      setForm((f) => ({ ...f, [k]: val }));
    }
  };

  const repeatWarning = useMemo(() => {
    if (!form.phone || form.phone.length < 5) return null;
    const prev = allRepairs.filter((r) => r.phone === form.phone && r.issue === form.issue && r.id !== initial?.id);
    return prev.length > 0 ? `⚠ ${t("repeatCustomer", lang)} (${prev.length}x)` : null;
  }, [form.phone, form.issue, allRepairs, initial?.id, lang]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <form onSubmit={handleSubmit}>
      {repeatWarning && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-3 mb-3 flex gap-2 items-start">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span className="text-xs font-medium">{repeatWarning}</span>
        </div>
      )}
      <Input label={t("customerName", lang)} value={form.customerName} onChange={set("customerName")} required />
      <Input label={t("phone", lang)} type="tel" value={form.phone} onChange={set("phone")} required />
      <div className="grid grid-cols-2 gap-2.5">
        <Input label={t("brand", lang)} value={form.brand} onChange={set("brand")} placeholder="Samsung, Apple..." />
        <Input label={t("deviceModel", lang)} value={form.deviceModel} onChange={set("deviceModel")} required />
      </div>
      <Select label={t("issue", lang)} value={form.issue} onChange={set("issue")} options={COMMON_ISSUES} required />
      <div className="grid grid-cols-2 gap-2.5">
        <Input label={`${t("estimatedCost", lang)} (₹)`} type="number" value={form.estimatedCost} onChange={set("estimatedCost")} required min="0" />
        <Input label={`${t("advancePaid", lang)} (₹)`} type="number" value={form.advancePaid} onChange={set("advancePaid")} min="0" />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Input label={t("deliveryDate", lang)} type="date" value={form.deliveryDate} onChange={set("deliveryDate")} />
        <Input label={`${t("warranty", lang)} (${t("days", lang)})`} type="number" value={form.warrantyDays} onChange={set("warrantyDays")} min="0" />
      </div>
      {initial && <Select label={t("status", lang)} value={form.status} onChange={set("status")} options={STATUSES} />}
      <div className="mb-4">
        <label className="block text-xs font-semibold text-[#5E547D] mb-1.5 ml-1">{t("notes", lang)}</label>
        <textarea
          value={form.notes}
          onChange={set("notes")}
          rows={2}
          className="w-full border border-[#E5DDFB] bg-[#F8F6FF] rounded-2xl px-4 py-3 text-sm text-[#1F124C] focus:outline-none focus:ring-2 focus:ring-[#6342D8]/30 focus:border-[#6342D8]"
        />
      </div>
      <BigButton type="submit">{t("save", lang)}</BigButton>
    </form>
  );
}

function RepairCard({ repair, onEdit, onStatusChange, onDelete, onUpload, uploadingId, isOwner, lang, shopSettings }) {
  const uploading = uploadingId === repair.id;
  const balance = Number(repair.finalCost || repair.estimatedCost) - Number(repair.advancePaid || 0);

  const waLink = buildWhatsAppLink(
    repair.phone,
    `Hi ${repair.customerName}, your ${repair.brand ? repair.brand + " " : ""}${repair.deviceModel} is ready for pickup! Please visit our shop at your convenience. — ${shopSettings.shopName || "Dukaan Manager"}`
  );

  const handleDownloadPDF = async () => {
    const { generateInvoicePDF } = await import("../utils/generatePDF");
    generateInvoicePDF({ repair, shopSettings });
  };

  return (
    <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4 transition-all duration-200 hover:shadow-md cv-auto animate-card-reveal">
      <div className="flex justify-between items-start gap-2 mb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {repair.status === "Ready" && (
              <span className="relative flex h-2 w-2 shrink-0" title="Ready for pickup">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
            )}
            <p className="font-display font-extrabold text-[#1F124C] text-base truncate">{repair.customerName}</p>
            <span className="text-[10px] font-mono font-semibold text-[#7B7296] bg-white px-2 py-0.5 rounded-full border border-[#E5DDFB] shrink-0">
              #{repair.tokenNo || repair.id?.slice(0, 6).toUpperCase()}
            </span>
          </div>
          <p className="text-xs text-[#7B7296] font-medium mt-0.5">{repair.phone}</p>
        </div>
        <StatusBadge status={repair.status} />
      </div>

      <div className="bg-white rounded-2xl p-3 border border-[#ECE6FC] mb-3">
        <div className="flex justify-between items-baseline gap-2 mb-2">
          <div>
            <p className="text-sm font-bold text-[#1F124C]">{repair.brand} {repair.deviceModel}</p>
            <p className="text-xs text-[#7B7296]">{repair.issue}</p>
          </div>
          {isOwner && (
            <div className="text-right shrink-0">
              <p className="font-display font-extrabold text-sm text-[#1F124C] tabular-nums">
                {formatINR(repair.estimatedCost)}
              </p>
              {balance > 0 && (
                <p className="text-[11px] font-semibold text-[#6342D8] tabular-nums">
                  {t("due", lang)} {formatINR(balance)}
                </p>
              )}
            </div>
          )}
        </div>

        {/* 6-step interactive pipeline */}
        <div className="flex gap-1 pt-1">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => onStatusChange(repair.id, s)}
              title={tl(s, lang)}
              className={`flex-1 h-2 rounded-full transition-all duration-300 ${
                STATUS_ORDER[repair.status] >= STATUS_ORDER[s] ? "bg-[#6342D8]" : "bg-[#EAE3FF]"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Action Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => onEdit(repair)}
          className="flex-1 min-w-[64px] text-xs font-display font-bold text-[#1F124C] bg-white border border-[#E2DCF8] rounded-full py-2 px-3 hover:bg-[#EAE3FF] transition-colors"
        >
          {t("edit", lang)}
        </button>

        <button
          onClick={handleDownloadPDF}
          className="flex items-center gap-1 text-xs font-bold text-[#1F124C] bg-white border border-[#E2DCF8] rounded-full py-2 px-3 hover:bg-[#EAE3FF] active:scale-95 transition-all"
          title="Download PDF Invoice"
        >
          <FileText size={13} className="text-[#6342D8]" /> PDF
        </button>

        <button
          onClick={() => onUpload(repair)}
          disabled={uploading}
          title={repair.invoiceUrl ? "Re-upload invoice to cloud" : "Upload invoice to cloud"}
          className={`flex items-center justify-center rounded-full p-2 border transition-colors ${
            uploading
              ? "border-[#CBB9FC] text-[#6342D8] bg-white cursor-wait"
              : repair.invoiceUrl
              ? "border-emerald-200 bg-emerald-50 text-emerald-600"
              : "border-[#E2DCF8] bg-white text-[#7B7296] hover:text-[#1F124C]"
          }`}
        >
          {uploading ? (
            <span className="animate-spin inline-block text-xs">⏳</span>
          ) : repair.invoiceUrl ? (
            <Cloud size={14} />
          ) : (
            <CloudOff size={14} />
          )}
        </button>

        {repair.invoiceUrl && !uploading && (
          <button
            onClick={() => openExternal(repair.invoiceUrl)}
            title="View uploaded invoice"
            className="flex items-center justify-center bg-white border border-[#E2DCF8] text-[#6342D8] rounded-full p-2 hover:bg-[#EAE3FF] transition-colors"
          >
            <ExternalLink size={14} />
          </button>
        )}

        {repair.status === "Ready" && waLink && (
          <button
            onClick={() => openExternal(waLink)}
            className="flex items-center gap-1 text-xs font-bold text-white bg-emerald-500 rounded-full py-2 px-3 hover:bg-emerald-600 active:scale-95 transition-all"
            title="Notify customer via WhatsApp"
          >
            💬 {t("notify", lang)}
          </button>
        )}

        <button
          onClick={() => onStatusChange(repair.id, "Delivered")}
          disabled={repair.status === "Delivered"}
          className={`flex items-center gap-1 text-xs font-display font-bold rounded-full py-2 px-3.5 transition-all ${
            repair.status === "Delivered"
              ? "bg-white/60 text-[#A399C2] border border-[#E5DDFB]"
              : "bg-[#CBB9FC] text-[#1F124C] hover:bg-[#BCA5FA] active:scale-95"
          }`}
        >
          <Check size={13} /> {t("done", lang)}
        </button>

        {isOwner && (
          <button
            onClick={() => onDelete(repair.id)}
            aria-label="Delete repair"
            className="flex items-center justify-center bg-white border border-rose-200 text-rose-500 rounded-full p-2 hover:bg-rose-50 transition-colors"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

export default function Repairs() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { lang, shopSettings } = useApp();
  const { isOwner, requireAuth } = useAuth();
  const { showToast } = useToast();
  const { data: repairs, loading, add, update, remove } = useCollection("repairs");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editRepair, setEditRepair] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [uploadingId, setUploadingId] = useState(null);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filtered = useMemo(() => {
    return repairs
      .filter((r) => {
        const matchSearch =
          !search ||
          r.customerName?.toLowerCase().includes(search.toLowerCase()) ||
          r.phone?.includes(search) ||
          r.deviceModel?.toLowerCase().includes(search.toLowerCase());
        const matchStatus = filterStatus === "All" || r.status === filterStatus;
        return matchSearch && matchStatus;
      })
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  }, [repairs, search, filterStatus]);

  const handleSave = async (form) => {
    if (!requireAuth()) return;
    try {
      const formattedForm = {
        ...form,
        estimatedCost: toPositiveNumber(form.estimatedCost, "Estimated cost", { allowZero: true }),
        advancePaid: form.advancePaid ? toPositiveNumber(form.advancePaid, "Advance paid", { allowZero: true }) : 0,
        warrantyDays: form.warrantyDays ? toPositiveNumber(form.warrantyDays, "Warranty days", { allowZero: true }) : 30,
      };
      if (editRepair) {
        await update(editRepair.id, formattedForm);
        showToast("Repair updated successfully", "success");
      } else {
        const tokenNo = `TKN${Date.now().toString().slice(-5)}`;
        await add({ ...formattedForm, tokenNo, status: "Received" });
        showToast("Repair added successfully", "success");
      }
      setModalOpen(false);
      setEditRepair(null);
    } catch (e) {
      showToast("Failed to save repair: " + e.message, "error");
    }
  };

  const handleStatusChange = async (id, status) => {
    if (!requireAuth()) return;
    try {
      const updates = { status };
      if (status === "Delivered") updates.deliveredAt = serverTimestamp();
      await update(id, updates);
      showToast(`Status updated to ${status}`, "success");
    } catch {
      showToast("Failed to update status", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteId || !requireAuth()) return;
    try {
      await remove(deleteId);
      showToast("Repair deleted", "success");
    } catch {
      showToast("Failed to delete", "error");
    }
    setDeleteId(null);
  };

  const handleEdit = (repair) => {
    setEditRepair(repair);
    setModalOpen(true);
  };

  const handleUpload = async (repair) => {
    if (!requireAuth() || uploadingId) return;
    setUploadingId(repair.id);
    try {
      const { generateInvoicePDFBlob } = await import("../utils/generatePDF");
      const blob = generateInvoicePDFBlob({ repair, shopSettings });
      const filename = `invoice_${repair.tokenNo || repair.id}.pdf`;
      const secureUrl = await uploadToCloudinary(blob, filename);
      await update(repair.id, { invoiceUrl: secureUrl });
      showToast("Invoice uploaded to cloud ✓", "success");
    } catch (e) {
      showToast("Upload failed: " + e.message, "error");
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <PageWrapper title={t("repairs", lang)}>
      <div className="pt-2 space-y-4">
        {/* Search Pill + Add CTA */}
        <div className="flex gap-2 items-center">
          <div className="flex-1 min-w-0 relative">
            <Search size={16} className="absolute start-4 top-1/2 -translate-y-1/2 text-[#7B7296]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchRepairsPlaceholder", lang)}
              className="w-full ps-10 pe-4 py-3 bg-[#F4F0FF] border border-[#E5DDFB] rounded-full text-sm text-[#1F124C] placeholder:text-[#9A90B8] focus:outline-none focus:ring-2 focus:ring-[#6342D8]/30"
            />
          </div>
          <button
            onClick={() => { setEditRepair(null); setModalOpen(true); }}
            aria-label={t("newRepair", lang)}
            className="w-11 h-11 rounded-full bg-[#1F124C] text-white flex items-center justify-center shadow-md hover:bg-[#311F73] active:scale-95 transition-all shrink-0"
          >
            <Plus size={20} />
          </button>
        </div>

        {/* Status filter pills (Screen 2 style) */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {["All", ...STATUSES].map((s) => {
            const active = filterStatus === s;
            const count = s !== "All" ? repairs.filter((r) => r.status === s).length : null;
            return (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  active
                    ? "bg-[#1F124C] text-white shadow-xs"
                    : "bg-white border border-[#E2DCF8] text-[#1F124C] hover:bg-[#F4F0FF]"
                }`}
              >
                {tl(s, lang)}{count !== null ? ` (${count})` : ""}
              </button>
            );
          })}
        </div>

        {loading ? (
          <Skeleton count={4} />
        ) : filtered.length === 0 ? (
          <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl text-center py-12 px-6">
            <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-3xl mx-auto mb-3 shadow-xs">
              🔧
            </div>
            <p className="font-display font-bold text-[#1F124C] text-sm">{t("noData", lang)}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((r) => (
              <RepairCard
                key={r.id}
                repair={r}
                onEdit={handleEdit}
                onStatusChange={handleStatusChange}
                onDelete={setDeleteId}
                onUpload={handleUpload}
                uploadingId={uploadingId}
                isOwner={isOwner}
                lang={lang}
                shopSettings={shopSettings}
              />
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditRepair(null); }}
        title={editRepair ? t("editRepair", lang) : t("newRepair", lang)}
      >
        <RepairForm
          initial={editRepair}
          onSave={handleSave}
          lang={lang}
          allRepairs={repairs}
        />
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
