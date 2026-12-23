import { useState, useMemo } from "react";
import { useCollection } from "../hooks/useFirestore";
import { useAuth } from "../contexts/AuthContext";
import { useApp } from "../contexts/AppContext";
import { formatINR } from "../utils/formatCurrency";
import { exportToCSV } from "../utils/exportCSV";
import { t } from "../utils/translations";
import PageWrapper from "../components/layout/PageWrapper";
import Skeleton from "../components/shared/Skeleton";
import { Search, Download, ShoppingBag, Smartphone, Wrench, Package, ShieldAlert, Clock } from "lucide-react";

function getTimestampDate(record) {
  if (record?.updatedAt?.toDate && record?.status === "Sold") return record.updatedAt.toDate();
  if (record?.createdAt?.toDate) return record.createdAt.toDate();
  if (record?.date) {
    const parsed = new Date(record.date);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

function inPeriod(date, period) {
  if (period === "all") return true;
  if (!date) return false;
  const now = new Date();
  if (period === "today") return date.toDateString() === now.toDateString();
  if (period === "week") return (now - date) / (1000 * 60 * 60 * 24) <= 7;
  if (period === "month") return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  return true;
}

function formatDateTime(date) {
  if (!date) return "Date unavailable";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Sales() {
  const { lang } = useApp();
  const { user, isOwner, openLoginModal } = useAuth();
  const [period, setPeriod] = useState("month");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");

  const { data: inventorySales, loading: salesLoading } = useCollection("inventory_sales", [], [], { enabled: isOwner });
  const { data: phones, loading: phonesLoading } = useCollection("phones", [], [], { enabled: isOwner });
  const { data: cashbook, loading: cashLoading } = useCollection("cashbook", [], [], { enabled: isOwner });

  const loading = salesLoading || phonesLoading || cashLoading;

  // Unified, non-overlapping sales feed:
  // 1. inventory_sales -> Accessory / Spare Part sales
  // 2. phones (status === "Sold") -> Second-hand phone sales
  // 3. cashbook income where category is NOT "Accessory Sale" / "Phone Sale" (avoid double-counting)
  const unifiedSales = useMemo(() => {
    const list = [];

    inventorySales.forEach((s) => {
      const date = getTimestampDate(s);
      const qty = Number(s.quantitySold || 1);
      const unitPrice = Number(s.salePrice || 0);
      list.push({
        id: `item-${s.id}`,
        kind: "item",
        kindLabel: "Item",
        title: s.itemName || "Inventory Item",
        qty,
        unitPrice,
        total: qty * unitPrice,
        profit: null,
        customerName: s.customerName || "",
        customerPhone: s.phone || "",
        soldBy: s.createdByName || "",
        date,
      });
    });

    phones
      .filter((p) => p.status === "Sold")
      .forEach((p) => {
        const date = getTimestampDate(p);
        const salePrice = Number(p.salePrice || 0);
        const purchasePrice = Number(p.purchasePrice || 0);
        list.push({
          id: `phone-${p.id}`,
          kind: "phone",
          kindLabel: "Phone",
          title: `${p.brand || ""} ${p.model || ""}`.trim() || "Phone",
          subtitle: p.imei ? `IMEI: ${p.imei}` : p.condition || "",
          qty: 1,
          unitPrice: salePrice,
          total: salePrice,
          profit: p.purchasePrice !== undefined ? salePrice - purchasePrice : null,
          customerName: p.buyerName || "",
          customerPhone: p.buyerPhone || "",
          soldBy: p.updatedByName || p.createdByName || "",
          date,
        });
      });

    cashbook
      .filter((c) => c.type === "income" && c.category !== "Accessory Sale" && c.category !== "Phone Sale")
      .forEach((c) => {
        const date = getTimestampDate(c);
        const amount = Number(c.amount || 0);
        list.push({
          id: `cash-${c.id}`,
          kind: "repair",
          kindLabel: c.category || "Service",
          title: c.description || c.category || "Shop Income",
          qty: 1,
          unitPrice: amount,
          total: amount,
          profit: null,
          customerName: "",
          customerPhone: "",
          soldBy: c.createdByName || "",
          date,
        });
      });

    return list.sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
  }, [inventorySales, phones, cashbook]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unifiedSales.filter((entry) => {
      if (!inPeriod(entry.date, period)) return false;
      if (typeFilter !== "all" && entry.kind !== typeFilter) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.customerName.toLowerCase().includes(q) ||
        entry.customerPhone.includes(q) ||
        entry.soldBy.toLowerCase().includes(q) ||
        (entry.subtitle || "").toLowerCase().includes(q)
      );
    });
  }, [unifiedSales, period, typeFilter, search]);

  const summary = useMemo(() => {
    const totalAmount = filtered.reduce((s, e) => s + e.total, 0);
    const itemsAmount = filtered.filter((e) => e.kind === "item").reduce((s, e) => s + e.total, 0);
    const phonesAmount = filtered.filter((e) => e.kind === "phone").reduce((s, e) => s + e.total, 0);
    const totalUnits = filtered.reduce((s, e) => s + e.qty, 0);

    const itemCounts = {};
    filtered
      .filter((e) => e.kind === "item")
      .forEach((e) => {
        itemCounts[e.title] = (itemCounts[e.title] || 0) + e.qty;
      });
    const topItem = Object.entries(itemCounts).sort((a, b) => b[1] - a[1])[0] || null;

    return { totalAmount, itemsAmount, phonesAmount, totalUnits, topItem };
  }, [filtered]);

  const handleExport = () => {
    exportToCSV(
      filtered.map((e) => ({
        Type: e.kindLabel,
        Item: e.title,
        Quantity: e.qty,
        UnitPrice: e.unitPrice,
        Total: e.total,
        Profit: e.profit ?? "",
        Customer: e.customerName,
        Phone: e.customerPhone,
        SoldBy: e.soldBy,
        When: formatDateTime(e.date),
      })),
      "sales_report"
    );
  };

  if (!isOwner) {
    return (
      <PageWrapper title={t("sales", lang)}>
        <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-8 text-center mt-4">
          <ShieldAlert size={32} className="mx-auto text-[#6342D8] mb-3" />
          <p className="font-display font-bold text-[#1F124C] text-base">{t("ownerAccessOnly", lang)}</p>
          <p className="text-xs text-[#7B7296] mt-1">
            {user ? t("ownerSalesMsg", lang) : t("loginToViewOwner", lang)}
          </p>
          {!user && (
            <button
              type="button"
              onClick={openLoginModal}
              className="mt-4 bg-[#1F124C] text-white rounded-full px-6 py-2.5 text-xs font-display font-bold hover:bg-[#311F73] active:scale-95 transition-all"
            >
              {t("login", lang)}
            </button>
          )}
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper title={t("sales", lang)}>
      <div className="pt-2 space-y-4">
        {/* Search + CSV Export */}
        <div className="flex gap-2 items-center">
          <div className="flex-1 min-w-0 relative">
            <Search size={16} className="absolute start-4 top-1/2 -translate-y-1/2 text-[#7B7296]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchSalesPlaceholder", lang)}
              className="w-full ps-10 pe-4 py-3 bg-[#F4F0FF] border border-[#E5DDFB] rounded-full text-sm text-[#1F124C] placeholder:text-[#9A90B8] focus:outline-none focus:ring-2 focus:ring-[#6342D8]/30"
            />
          </div>
          <button
            onClick={handleExport}
            title={t("export", lang)}
            className="w-11 h-11 rounded-full bg-[#1F124C] text-white flex items-center justify-center shadow-md hover:bg-[#311F73] active:scale-95 transition-all shrink-0"
          >
            <Download size={18} />
          </button>
        </div>

        {/* Period Pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {[
            ["today", t("today", lang)],
            ["week", t("thisWeek", lang)],
            ["month", t("thisMonth", lang)],
            ["all", t("allTime", lang)],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setPeriod(key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                period === key
                  ? "bg-[#1F124C] text-white shadow-xs"
                  : "bg-white border border-[#E2DCF8] text-[#1F124C] hover:bg-[#F4F0FF]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Type Pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {[
            ["all", t("allSales", lang)],
            ["item", `📦 ${t("items", lang)}`],
            ["phone", `📱 ${t("phones", lang)}`],
            ["repair", `🔧 ${t("repairsOther", lang)}`],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTypeFilter(key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                typeFilter === key
                  ? "bg-[#CBB9FC] text-[#1F124C]"
                  : "bg-[#F4F0FF] text-[#7B7296] hover:text-[#1F124C]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Summary Hero + Mini Cards */}
        <div className="bg-violet-hero rounded-[1.75rem] p-5 text-white shadow-lg">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full inline-flex items-center gap-1.5">
              <ShoppingBag size={12} /> {t("totalSold", lang)} ({filtered.length})
            </span>
            <span className="text-xs font-mono font-semibold text-white/80">
              {summary.totalUnits} {t("units", lang)}
            </span>
          </div>
          <p className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums mt-2">
            {formatINR(summary.totalAmount)}
          </p>
          <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/15 text-xs">
            <div className="min-w-0">
              <p className="text-white/70">{t("items", lang)}</p>
              <p className="font-display font-bold tabular-nums truncate">{formatINR(summary.itemsAmount)}</p>
            </div>
            <div className="min-w-0">
              <p className="text-white/70">{t("phones", lang)}</p>
              <p className="font-display font-bold tabular-nums truncate">{formatINR(summary.phonesAmount)}</p>
            </div>
            <div className="min-w-0">
              <p className="text-white/70">{t("topSeller", lang)}</p>
              <p className="font-display font-bold truncate">
                {summary.topItem ? `${summary.topItem[0]} (${summary.topItem[1]})` : "—"}
              </p>
            </div>
          </div>
        </div>

        {/* Chronological Sales Feed */}
        {loading ? (
          <Skeleton count={4} />
        ) : filtered.length === 0 ? (
          <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl text-center py-12 px-6">
            <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center mx-auto mb-3 shadow-xs text-[#6342D8]">
              <ShoppingBag size={26} />
            </div>
            <p className="font-display font-bold text-[#1F124C] text-sm">{t("noSalesPeriod", lang)}</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((s) => (
              <div
                key={s.id}
                className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4 cv-auto animate-card-reveal"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center shrink-0 text-[#6342D8] shadow-xs">
                      {s.kind === "phone" ? (
                        <Smartphone size={18} />
                      ) : s.kind === "repair" ? (
                        <Wrench size={18} />
                      ) : (
                        <Package size={18} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="font-display font-extrabold text-[#1F124C] text-sm truncate">
                          {s.title}
                        </p>
                        <span className="text-[10px] font-bold bg-white text-[#6342D8] px-2 py-0.5 rounded-full border border-[#E5DDFB]">
                          {s.kind === "item" ? t("items", lang) : s.kind === "phone" ? t("phones", lang) : s.kindLabel}
                        </span>
                      </div>
                      <p className="text-xs text-[#7B7296] mt-0.5">
                        {t("qty", lang)}: <strong className="text-[#1F124C]">{s.qty}</strong> × {formatINR(s.unitPrice)}
                        {s.subtitle ? ` • ${s.subtitle}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-display font-extrabold text-base text-[#1F124C] tabular-nums">
                      {formatINR(s.total)}
                    </p>
                    {s.profit !== null && (
                      <p className={`text-[10px] font-bold tabular-nums ${s.profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                        {s.profit >= 0 ? "+" : ""}{formatINR(s.profit)} {t("profit", lang)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-[#E5DDFB] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7B7296]">
                  <span className="inline-flex items-center gap-1">
                    <Clock size={11} className="text-[#6342D8]" />
                    {formatDateTime(s.date)}
                  </span>
                  <div className="flex items-center gap-2">
                    {s.customerName && (
                      <span>
                        {t("customer", lang)}: <strong className="text-[#1F124C]">{s.customerName}</strong>
                      </span>
                    )}
                    {s.soldBy && (
                      <span className="bg-white px-2 py-0.5 rounded-full border border-[#ECE6FC] font-semibold text-[#1F124C]">
                        {t("by", lang)} {s.soldBy}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
