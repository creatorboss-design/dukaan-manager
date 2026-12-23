import { useState, useMemo, useEffect, lazy, Suspense } from "react";
import { openExternal } from "../utils/openExternal";
import { toPositiveNumber } from "../utils/validation";
import { formatINR } from "../utils/formatCurrency";
import { friendlyError } from "../utils/friendlyError";
import { buildWhatsAppLink } from "../utils/whatsapp";
import { useSearchParams } from "react-router-dom";
import { runTransaction, doc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/config";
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
import { Plus, Search, AlertTriangle, Download, Trash2, QrCode, ShoppingBag } from "lucide-react";

const BarcodeScanner = lazy(() => import("../components/inventory/BarcodeScanner"));

const CATEGORIES = ["Accessory", "Spare Part"];

function ItemForm({ initial, onSave, lang, suppliers }) {
  const [form, setForm] = useState({
    itemName: "", category: "Accessory", quantity: "", costPrice: "", sellingPrice: "",
    lowStockThreshold: "2", barcode: "", preferredSupplier: "", ...initial,
  });
  const [scanning, setScanning] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
      <Input label={t("itemName", lang)} value={form.itemName} onChange={set("itemName")} required />
      <Select label={t("category", lang)} value={form.category} onChange={set("category")} options={CATEGORIES} />
      <div className="grid grid-cols-2 gap-2.5">
        <Input label={t("quantity", lang)} type="number" value={form.quantity} onChange={set("quantity")} required min="0" />
        <Input label={t("lowStockAlert", lang)} type="number" value={form.lowStockThreshold} onChange={set("lowStockThreshold")} min="0" />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Input label={`${t("costPrice", lang)} (₹)`} type="number" value={form.costPrice} onChange={set("costPrice")} min="0" />
        <Input label={`${t("sellingPrice", lang)} (₹)`} type="number" value={form.sellingPrice} onChange={set("sellingPrice")} required min="0" />
      </div>
      <div className="flex gap-2 items-end">
        <div className="flex-1">
          <Input label={t("barcodeSku", lang)} value={form.barcode} onChange={set("barcode")} placeholder={t("optional", lang)} />
        </div>
        <button
          type="button"
          onClick={() => setScanning(true)}
          className="mb-3 bg-[#F4F0FF] border border-[#E5DDFB] rounded-2xl px-3.5 py-3 text-[#1F124C] hover:bg-[#EAE3FF] active:scale-95 transition-all text-xs font-bold flex items-center gap-1.5"
        >
          <QrCode size={16} className="text-[#6342D8]" /> {t("scan", lang)}
        </button>
      </div>
      {scanning && (
        <Suspense fallback={null}>
          <BarcodeScanner
            onScan={(code) => { set("barcode")({ target: { value: code } }); setScanning(false); }}
            onClose={() => setScanning(false)}
          />
        </Suspense>
      )}
      <Select
        label={t("preferredSupplier", lang)}
        value={form.preferredSupplier}
        onChange={set("preferredSupplier")}
        options={["", ...suppliers.map((s) => s.name)]}
      />
      <BigButton type="submit">{t("save", lang)}</BigButton>
    </form>
  );
}

function SellForm({ item, onSell, lang }) {
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState(item.sellingPrice || "");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [sellError, setSellError] = useState("");
  const lineTotal = (Number(qty) || 0) * (Number(price) || 0);

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      setSellError("");
      try {
        const validQty = toPositiveNumber(qty, "Quantity");
        const validPrice = toPositiveNumber(price, "Price", { allowZero: true });
        onSell({ qty: validQty, price: validPrice, customerName, phone });
      } catch (err) {
        setSellError(err.message);
      }
    }}>
      <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-2xl p-3.5 mb-4 flex items-center justify-between">
        <div>
          <p className="font-display font-extrabold text-[#1F124C] text-base">{item.itemName}</p>
          <p className="text-xs text-[#7B7296]">{tl(item.category, lang)} • {item.quantity} {t("inStockAvailable", lang)}</p>
        </div>
        <span className="font-display font-extrabold text-lg text-[#1F124C] tabular-nums">
          {formatINR(lineTotal)}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Input label={t("quantity", lang)} type="number" value={qty} onChange={(e) => setQty(e.target.value)} required min="1" max={item.quantity} />
        <Input label={`${t("salePrice", lang)} (₹)`} type="number" value={price} onChange={(e) => setPrice(e.target.value)} required min="0" />
      </div>
      <Input label={t("customerNameOptional", lang)} value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
      <Input label={t("phoneOptional", lang)} value={phone} onChange={(e) => setPhone(e.target.value)} />
      {sellError && <p className="text-rose-600 text-xs mb-3 font-medium">{sellError}</p>}
      <BigButton type="submit" variant="lavender" className="flex items-center justify-center gap-2">
        <ShoppingBag size={16} />
        <span>{t("sell", lang)} • {formatINR(lineTotal)}</span>
      </BigButton>
    </form>
  );
}

export default function Inventory() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { lang } = useApp();
  const { isOwner, user, userProfile, requireAuth } = useAuth();
  const shopId = userProfile?.shopId;
  const { showToast } = useToast();
  const { data: items, loading, add, update, remove } = useCollection("inventory");
  const { data: suppliers } = useCollection("suppliers");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [modal, setModal] = useState(null); // "add" | "edit" | "sell"
  const [selected, setSelected] = useState(null);
  const [scanToSell, setScanToSell] = useState(false);
  const [scanToast, setScanToast] = useState("");
  const [deleteId, setDeleteId] = useState(null);
  const [reorderOpen, setReorderOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get("sell") === "1") {
      setSelected(null);
      setModal("sell");
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filtered = useMemo(() => items.filter((i) => {
    const matchSearch = !search || i.itemName?.toLowerCase().includes(search.toLowerCase()) || i.barcode?.includes(search);
    const matchCat = catFilter === "All" || i.category === catFilter;
    return matchSearch && matchCat;
  }), [items, search, catFilter]);

  const lowStock = items.filter((i) => Number(i.quantity) <= Number(i.lowStockThreshold || 2));

  const reorderQty = (item) => Math.max((Number(item.lowStockThreshold || 2) * 2) - Number(item.quantity), 1);

  const reorderGroups = useMemo(() => {
    const groups = {};
    lowStock.forEach((item) => {
      const key = item.preferredSupplier || "No supplier set";
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });
    return groups;
  }, [lowStock]);

  const handleSave = async (form) => {
    if (!requireAuth()) return;
    try {
      const formattedForm = {
        ...form,
        quantity: toPositiveNumber(form.quantity, "Quantity", { allowZero: true }),
        sellingPrice: toPositiveNumber(form.sellingPrice, "Selling price"),
        costPrice: form.costPrice ? toPositiveNumber(form.costPrice, "Cost price", { allowZero: true }) : 0,
        lowStockThreshold: form.lowStockThreshold ? toPositiveNumber(form.lowStockThreshold, "Low stock threshold", { allowZero: true }) : 2,
      };
      if (selected) {
        await update(selected.id, formattedForm);
        showToast("Item updated", "success");
      } else {
        await add(formattedForm);
        showToast("Item added to inventory", "success");
      }
      setModal(null);
      setSelected(null);
    } catch (e) {
      showToast(e.message, "error");
    }
  };

  const handleSell = async ({ qty, price, customerName, phone }) => {
    if (!requireAuth()) return;
    if (!shopId) { showToast("Shop not found", "error"); return; }
    const itemRef = doc(db, "shops", shopId, "inventory", selected.id);
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(itemRef);
        if (!snap.exists()) throw new Error("Item no longer exists");
        const currentQty = Number(snap.data().quantity);
        if (currentQty < qty) throw new Error(`Only ${currentQty} left in stock`);

        tx.update(itemRef, { quantity: currentQty - qty });
        tx.set(doc(collection(db, "shops", shopId, "inventory_sales")), {
          inventoryId: selected.id, itemName: selected.itemName,
          quantitySold: qty, salePrice: price, customerName, phone,
          createdByUid: user?.uid || "",
          createdByName: userProfile?.name || user?.email || "",
          createdAt: serverTimestamp(),
        });
        tx.set(doc(collection(db, "shops", shopId, "cashbook")), {
          type: "income", category: "Accessory Sale",
          amount: price * qty, description: `${qty}x ${selected.itemName}`,
          createdByUid: user?.uid || "",
          createdByName: userProfile?.name || user?.email || "",
          createdAt: serverTimestamp(),
        });
      });
      setModal(null);
      setSelected(null);
      showToast(`Sold ${qty}x ${selected.itemName}`, "success");
    } catch (err) {
      showToast(friendlyError(err), "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteId || !requireAuth()) return;
    try {
      await remove(deleteId);
      showToast("Item deleted", "success");
    } catch {
      showToast("Failed to delete item", "error");
    }
    setDeleteId(null);
  };

  const handleScanToSell = (code) => {
    setScanToSell(false);
    const match = items.find((i) => i.barcode && i.barcode === code);
    if (match) {
      setSelected(match);
      setModal("sell");
    } else {
      setScanToast(`No item found with barcode: ${code}`);
      setTimeout(() => setScanToast(""), 3500);
    }
  };

  return (
    <PageWrapper title={t("inventory", lang)}>
      <div className="pt-2 space-y-4">
        {lowStock.length > 0 && (
          <button
            onClick={() => setReorderOpen(true)}
            className="w-full bg-amber-50 border border-amber-200 rounded-3xl p-3.5 flex items-center gap-2.5 text-left hover:bg-amber-100/70 transition-colors"
          >
            <div className="w-9 h-9 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle size={17} />
            </div>
            <p className="text-xs sm:text-sm text-amber-900 flex-1 font-medium">
              <span className="font-bold">{lowStock.length}</span> {t("lowStockBanner", lang)}
            </p>
          </button>
        )}

        {/* Search Pill + Action Circle Buttons */}
        <div className="flex gap-2 items-center">
          <div className="flex-1 min-w-0 relative">
            <Search size={16} className="absolute start-4 top-1/2 -translate-y-1/2 text-[#7B7296]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchInventoryPlaceholder", lang)}
              className="w-full ps-10 pe-4 py-3 bg-[#F4F0FF] border border-[#E5DDFB] rounded-full text-sm text-[#1F124C] placeholder:text-[#9A90B8] focus:outline-none focus:ring-2 focus:ring-[#6342D8]/30"
            />
          </div>
          <button
            onClick={() => setScanToSell(true)}
            title="Scan to Sell"
            className="w-11 h-11 rounded-full bg-[#F4F0FF] border border-[#E5DDFB] text-[#1F124C] flex items-center justify-center hover:bg-[#EAE3FF] active:scale-95 transition-all shrink-0"
          >
            <QrCode size={18} className="text-[#6342D8]" />
          </button>
          <button
            onClick={() => exportToCSV(items, "inventory")}
            title={t("export", lang)}
            className="w-11 h-11 rounded-full bg-[#F4F0FF] border border-[#E5DDFB] text-[#1F124C] flex items-center justify-center hover:bg-[#EAE3FF] active:scale-95 transition-all shrink-0"
          >
            <Download size={18} />
          </button>
          <button
            onClick={() => { setSelected(null); setModal("add"); }}
            title={t("addItem", lang)}
            className="w-11 h-11 rounded-full bg-[#1F124C] text-white flex items-center justify-center shadow-md hover:bg-[#311F73] active:scale-95 transition-all shrink-0"
          >
            <Plus size={20} />
          </button>
        </div>

        {scanToast && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 text-xs sm:text-sm text-rose-700 font-semibold">
            {scanToast}
          </div>
        )}

        {/* Category Pill Filter */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {["All", ...CATEGORIES].map((c) => (
            <button
              key={c}
              onClick={() => setCatFilter(c)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                catFilter === c
                  ? "bg-[#1F124C] text-white shadow-xs"
                  : "bg-white border border-[#E2DCF8] text-[#1F124C] hover:bg-[#F4F0FF]"
              }`}
            >
              {tl(c, lang)}
            </button>
          ))}
        </div>

        {/* Product-style Grid (Screen 2 aesthetic) */}
        {loading ? (
          <Skeleton count={4} />
        ) : filtered.length === 0 ? (
          <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl text-center py-12 px-6">
            <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-3xl mx-auto mb-3 shadow-xs">
              📦
            </div>
            <p className="font-display font-bold text-[#1F124C] text-sm">{t("noData", lang)}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((item) => {
              const isLow = Number(item.quantity) <= Number(item.lowStockThreshold || 2);
              return (
                <div
                  key={item.id}
                  className={`min-w-0 bg-[#F4F0FF] rounded-3xl p-3 sm:p-3.5 flex flex-col justify-between border transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 cv-auto animate-card-reveal ${
                    isLow ? "border-amber-300" : "border-[#E5DDFB]"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1.5 mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white text-[#7B7296] truncate">
                        {item.category === "Spare Part" ? t("partShort", lang) : tl(item.category, lang)}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums shrink-0 ${
                          isLow ? "bg-rose-100 text-rose-700" : "bg-white text-[#1F124C]"
                        }`}
                      >
                        {item.quantity} {t("inStockCount", lang)}
                      </span>
                    </div>

                    <p className="font-display font-extrabold text-[#1F124C] text-sm leading-snug line-clamp-2">
                      {item.itemName}
                    </p>
                    {item.barcode && (
                      <p className="text-[10px] font-mono text-[#7B7296] mt-0.5 truncate">
                        {item.barcode}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#E5DDFB]">
                    <div className="flex items-baseline justify-between mb-2.5">
                      <p className="font-display font-extrabold text-base text-[#1F124C] tabular-nums">
                        {formatINR(item.sellingPrice)}
                      </p>
                      {isOwner && (
                        <p className="text-[10px] text-[#7B7296] tabular-nums">
                          {t("cost", lang)} {formatINR(item.costPrice)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => { setSelected(item); setModal("sell"); }}
                        className="flex-1 min-w-[44px] bg-[#CBB9FC] hover:bg-[#BCA5FA] text-[#1F124C] font-display font-bold text-[11px] sm:text-xs rounded-full py-1.5 sm:py-2 px-2 sm:px-3 active:scale-95 transition-all"
                      >
                        {t("sell", lang)}
                      </button>
                      <button
                        onClick={() => { setSelected(item); setModal("edit"); }}
                        className="bg-white border border-[#E2DCF8] text-[#1F124C] text-[11px] sm:text-xs font-semibold rounded-full py-1.5 sm:py-2 px-2 sm:px-2.5 hover:bg-[#EAE3FF] transition-colors"
                      >
                        {t("edit", lang)}
                      </button>
                      {isOwner && (
                        <button
                          onClick={() => setDeleteId(item.id)}
                          aria-label="Delete item"
                          className="bg-white border border-rose-200 text-rose-500 rounded-full p-1.5 sm:p-2 hover:bg-rose-50 transition-colors shrink-0"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={modal === "add" || modal === "edit"}
        onClose={() => { setModal(null); setSelected(null); }}
        title={modal === "edit" ? t("editItem", lang) : t("addItem", lang)}
      >
        <ItemForm initial={selected} onSave={handleSave} lang={lang} suppliers={suppliers} />
      </Modal>

      <Modal
        open={modal === "sell"}
        onClose={() => { setModal(null); setSelected(null); }}
        title={selected ? t("sellItem", lang) : t("quickSellPick", lang)}
      >
        {selected ? (
          <SellForm item={selected} onSell={handleSell} lang={lang} />
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {items.filter((i) => Number(i.quantity) > 0).length === 0 ? (
              <p className="text-sm text-[#7B7296] text-center py-6">{t("noInStockItems", lang)}</p>
            ) : (
              items
                .filter((i) => Number(i.quantity) > 0)
                .map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setSelected(item)}
                    className="w-full bg-[#F4F0FF] hover:bg-[#EAE3FF] border border-[#E5DDFB] rounded-2xl p-3 flex items-center justify-between text-left transition-colors"
                  >
                    <div>
                      <p className="font-display font-bold text-sm text-[#1F124C]">{item.itemName}</p>
                      <p className="text-xs text-[#7B7296]">{item.quantity} {t("inStockAvailable", lang)}</p>
                    </div>
                    <span className="font-display font-bold text-sm text-[#6342D8] tabular-nums">
                      {formatINR(item.sellingPrice)}
                    </span>
                  </button>
                ))
            )}
          </div>
        )}
      </Modal>

      <Modal open={reorderOpen} onClose={() => setReorderOpen(false)} title={t("reorderList", lang)}>
        <div className="space-y-3">
          {Object.entries(reorderGroups).map(([supplierName, groupItems]) => {
            const supplier = suppliers.find((s) => s.name === supplierName);
            const messageLines = groupItems.map((item) => `- ${item.itemName}: ${reorderQty(item)} units`).join("\n");
            const waLink = supplier?.contact
              ? buildWhatsAppLink(supplier.contact, `Hi, I'd like to reorder the following items:\n${messageLines}\n\nThank you!`)
              : null;
            return (
              <div key={supplierName} className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-2xl p-3.5">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-display font-bold text-[#1F124C] text-sm">{supplierName}</h3>
                  {waLink && (
                    <button
                      onClick={() => openExternal(waLink)}
                      className="text-xs font-bold text-white bg-emerald-500 rounded-full px-3 py-1.5 hover:bg-emerald-600 active:scale-95 transition-all"
                    >
                      💬 {t("sendList", lang)}
                    </button>
                  )}
                </div>
                <div className="space-y-1.5">
                  {groupItems.map((item) => (
                    <div key={item.id} className="flex justify-between text-xs bg-white rounded-xl px-3 py-2">
                      <span className="text-[#1F124C] font-medium">
                        {item.itemName} <span className="text-[#7B7296]">({item.quantity} {t("inStockCount", lang)})</span>
                      </span>
                      <span className="font-bold text-amber-700">{t("orderWord", lang)} {reorderQty(item)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      {scanToSell && (
        <Suspense fallback={null}>
          <BarcodeScanner
            onScan={handleScanToSell}
            onClose={() => setScanToSell(false)}
          />
        </Suspense>
      )}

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
