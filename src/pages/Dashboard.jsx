import { useMemo } from "react";
import { openExternal } from "../utils/openExternal";
import { formatINR } from "../utils/formatCurrency";
import { friendlyError } from "../utils/friendlyError";
import { buildWhatsAppLink } from "../utils/whatsapp";
import { Link } from "react-router-dom";
import { useCollection } from "../hooks/useFirestore";
import { useApp } from "../contexts/AppContext";
import { useAuth } from "../contexts/AuthContext";
import { t } from "../utils/translations";
import { prefetchRoute } from "../utils/prefetchRoutes";
import PageWrapper from "../components/layout/PageWrapper";
import {
  Wrench,
  Package,
  BookOpen,
  TrendingUp,
  AlertTriangle,
  Clock,
  Smartphone,
  Users,
  ArrowUpRight,
  Sparkles,
  BarChart3,
  ShoppingBag,
} from "lucide-react";

function StatCard({ icon: Icon, label, value, accentBg, accentText, to, pulse }) {
  const content = (
    <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4 flex items-center gap-3.5 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.97] transition-all duration-200 animate-card-reveal">
      <div className={`w-11 h-11 rounded-2xl ${accentBg} flex items-center justify-center shrink-0 shadow-xs relative`}>
        <Icon size={20} className={accentText} />
        {pulse && (
          <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-[11px] text-[#7B7296] font-semibold leading-tight">{label}</p>
        <p className="text-2xl font-display font-extrabold text-[#1F124C] tabular-nums leading-tight mt-0.5">
          {value}
        </p>
      </div>
    </div>
  );
  return to ? (
    <Link to={to} onPointerEnter={() => prefetchRoute(to)} onTouchStart={() => prefetchRoute(to)}>
      {content}
    </Link>
  ) : (
    content
  );
}

export default function Dashboard() {
  const { lang, shopSettings } = useApp();
  const { user, userProfile, isOwner } = useAuth();

  const { data: repairs, error: repairsErr } = useCollection("repairs");
  const { data: inventory, error: inventoryErr } = useCollection("inventory");
  const { data: cashbook, error: cashbookErr } = useCollection("cashbook", [], [], { enabled: isOwner });
  const { data: inventorySales, error: salesErr } = useCollection("inventory_sales");

  const dataError = repairsErr || inventoryErr || salesErr || (isOwner ? cashbookErr : null);

  const today = new Date().toDateString();

  const stats = useMemo(() => {
    const activeJobs = repairs.filter((r) => r.status !== "Delivered");
    const readyJobs = repairs.filter((r) => r.status === "Ready");
    const todayJobs = repairs.filter((r) => r.createdAt?.toDate?.()?.toDateString() === today);
    const lowStock = inventory.filter((i) => i.quantity <= (i.lowStockThreshold || 2));

    const todayIncome = cashbook
      .filter((c) => c.type === "income" && c.createdAt?.toDate?.()?.toDateString() === today)
      .reduce((s, c) => s + Number(c.amount || 0), 0);

    return {
      activeJobs: activeJobs.length,
      readyJobs: readyJobs.length,
      todayJobs: todayJobs.length,
      lowStock: lowStock.length,
      todayIncome,
    };
  }, [repairs, inventory, cashbook, today]);

  const topIssues = useMemo(() => {
    const counts = {};
    repairs.forEach((r) => {
      if (r.issue) counts[r.issue] = (counts[r.issue] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [repairs]);

  const topSellingItems = useMemo(() => {
    const counts = {};
    inventorySales.forEach((s) => {
      counts[s.itemName] = (counts[s.itemName] || 0) + Number(s.quantitySold || 0);
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [inventorySales]);

  const busiestDays = useMemo(() => {
    const dayKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    const counts = [0, 0, 0, 0, 0, 0, 0];
    repairs.forEach((r) => {
      const date = r.createdAt?.toDate?.();
      if (date) counts[date.getDay()]++;
    });
    return dayKeys.map((key, i) => ({ key, name: t(key, lang), count: counts[i] })).sort((a, b) => b.count - a.count);
  }, [repairs, lang]);

  const warrantyReminders = useMemo(() => {
    const now = new Date();
    const sevenDaysFromNow = new Date(now);
    sevenDaysFromNow.setDate(now.getDate() + 7);

    return repairs
      .filter((r) => r.status === "Delivered" && r.deliveredAt && r.warrantyDays)
      .map((r) => {
        const deliveredDate = r.deliveredAt?.toDate?.() || null;
        if (!deliveredDate) return null;
        const expiryDate = new Date(deliveredDate);
        expiryDate.setDate(expiryDate.getDate() + Number(r.warrantyDays));
        return { ...r, expiryDate };
      })
      .filter((r) => r && r.expiryDate >= now && r.expiryDate <= sevenDaysFromNow)
      .sort((a, b) => a.expiryDate - b.expiryDate);
  }, [repairs]);

  return (
    <PageWrapper title={shopSettings.shopName}>
      <div className="pt-2 space-y-5">
        {/* Greeting + quick directory pills */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-xs text-[#7B7296] font-medium">{t("welcomeBack", lang)}</p>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#1F124C] leading-tight break-words">
              {user ? (userProfile?.name || t("user", lang)) : t("guest", lang)} 👋
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/phones"
              className="px-3 py-1.5 rounded-full bg-[#F4F0FF] border border-[#E5DDFB] text-xs font-bold text-[#1F124C] flex items-center gap-1.5 hover:bg-[#EAE3FF] transition-colors"
            >
              <Smartphone size={14} className="text-[#6342D8]" />
              <span>{t("phones", lang)}</span>
            </Link>
            <Link
              to="/customers"
              className="px-3 py-1.5 rounded-full bg-[#F4F0FF] border border-[#E5DDFB] text-xs font-bold text-[#1F124C] flex items-center gap-1.5 hover:bg-[#EAE3FF] transition-colors"
            >
              <Users size={14} className="text-[#6342D8]" />
              <span>{t("customers", lang)}</span>
            </Link>
          </div>
        </div>

        {dataError && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 flex items-start gap-2.5">
            <AlertTriangle size={16} className="text-rose-500 mt-0.5 shrink-0" />
            <p className="text-xs sm:text-sm text-rose-700 font-medium">
              Some data couldn&apos;t be loaded ({friendlyError(dataError)}). Try refreshing.
            </p>
          </div>
        )}

        {/* Owner Hero Income Card + Owner Insights Shortcuts */}
        {isOwner && (
          <div className="space-y-3">
            <Link
              to="/cashbook"
              onPointerEnter={() => prefetchRoute("/cashbook")}
              className="block bg-violet-hero rounded-[1.75rem] p-5 text-white shadow-[0_14px_30px_-10px_rgba(99,66,216,0.55)] hover:opacity-95 active:scale-[0.99] transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-md border border-white/25 rounded-full px-3 py-1 text-[11px] font-bold tracking-wide">
                  <Sparkles size={12} /> {t("todaysIncome", lang)}
                </span>
                <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                  <ArrowUpRight size={16} />
                </span>
              </div>
              <p className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums tracking-tight">
                {formatINR(stats.todayIncome)}
              </p>
              <p className="text-white/75 text-xs mt-1">{t("tapCashbook", lang)}</p>
            </Link>

            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/analytics"
                onPointerEnter={() => prefetchRoute("/analytics")}
                onTouchStart={() => prefetchRoute("/analytics")}
                className="min-w-0 bg-[#1F124C] text-white rounded-3xl p-3.5 flex items-center gap-2.5 shadow-sm hover:bg-[#311F73] active:scale-[0.98] transition-all"
              >
                <div className="w-9 h-9 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                  <BarChart3 size={17} className="text-[#CBB9FC]" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xs font-extrabold truncate">{t("analytics", lang)}</p>
                  <p className="text-[10px] text-[#C5B9EE] truncate">{t("dukaanAndTeam", lang)}</p>
                </div>
              </Link>
              <Link
                to="/sales"
                onPointerEnter={() => prefetchRoute("/sales")}
                onTouchStart={() => prefetchRoute("/sales")}
                className="min-w-0 bg-[#CBB9FC] text-[#1F124C] rounded-3xl p-3.5 flex items-center gap-2.5 shadow-xs hover:bg-[#BCA5FA] active:scale-[0.98] transition-all"
              >
                <div className="w-9 h-9 rounded-2xl bg-white flex items-center justify-center shrink-0">
                  <ShoppingBag size={17} className="text-[#6342D8]" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xs font-extrabold truncate">{t("sales", lang)}</p>
                  <p className="text-[10px] text-[#4C2E9C] truncate">{t("allShopSales", lang)}</p>
                </div>
              </Link>
            </div>
          </div>
        )}

        {/* 2x2 Stat Grid */}
        <div className="grid grid-cols-2 gap-3">
          <StatCard
            icon={Wrench}
            label={t("activeJobs", lang)}
            value={stats.activeJobs}
            accentBg="bg-white"
            accentText="text-[#6342D8]"
            to="/repairs"
          />
          <StatCard
            icon={Clock}
            label={t("readyJobs", lang)}
            value={stats.readyJobs}
            accentBg="bg-emerald-50"
            accentText="text-emerald-600"
            to="/repairs"
            pulse={stats.readyJobs > 0}
          />
          <StatCard
            icon={Wrench}
            label={t("jobsToday", lang)}
            value={stats.todayJobs}
            accentBg="bg-[#CBB9FC]"
            accentText="text-[#1F124C]"
            to="/repairs"
          />
          <StatCard
            icon={AlertTriangle}
            label={t("lowStock", lang)}
            value={stats.lowStock}
            accentBg="bg-amber-50"
            accentText="text-amber-600"
            to="/inventory"
          />
        </div>

        {/* Warranty Ending Soon */}
        {warrantyReminders.length > 0 && (
          <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4">
            <h2 className="font-display font-bold text-sm text-[#1F124C] mb-3 flex items-center gap-2">
              ⏰ {t("warrantyEndingSoon", lang)}
            </h2>
            <div className="space-y-2">
              {warrantyReminders.map((r) => {
                const waLink = buildWhatsAppLink(
                  r.phone,
                  `Hi ${r.customerName}, just a heads up — the warranty on your ${r.brand ? r.brand + " " : ""}${r.deviceModel} repair ends on ${r.expiryDate.toLocaleDateString("en-IN")}. Feel free to bring it in for a free checkup before then! — ${shopSettings.shopName || "Dukaan Manager"}`
                );
                return (
                  <div
                    key={r.id}
                    className="flex justify-between items-center bg-white border border-[#E5DDFB] rounded-2xl p-3"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-sm font-bold text-[#1F124C] truncate">{r.customerName}</p>
                      <p className="text-xs text-[#7B7296] truncate">
                        {r.brand} {r.deviceModel} • {t("ends", lang)} {r.expiryDate.toLocaleDateString("en-IN")}
                      </p>
                    </div>
                    {waLink && (
                      <button
                        onClick={() => openExternal(waLink)}
                        className="text-xs font-bold text-white bg-emerald-500 rounded-full px-3.5 py-1.5 hover:bg-emerald-600 active:scale-95 transition-all whitespace-nowrap"
                      >
                        💬 {t("remind", lang)}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div>
          <h2 className="font-display text-base font-extrabold text-[#1F124C] mb-3">{t("quickActions", lang)}</h2>
          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/repairs?new=1"
              className="min-w-0 bg-[#1F124C] text-white rounded-3xl p-3.5 sm:p-4 flex items-center gap-2.5 sm:gap-3 shadow-md hover:bg-[#311F73] active:scale-[0.98] transition-all"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-white/15 flex items-center justify-center text-base sm:text-lg shrink-0">🔧</div>
              <span className="font-display text-xs sm:text-sm font-bold leading-tight">{t("newRepair", lang)}</span>
            </Link>
            <Link
              to="/inventory?sell=1"
              className="min-w-0 bg-[#CBB9FC] text-[#1F124C] rounded-3xl p-3.5 sm:p-4 flex items-center gap-2.5 sm:gap-3 shadow-xs hover:bg-[#BCA5FA] active:scale-[0.98] transition-all"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-white flex items-center justify-center text-base sm:text-lg shrink-0">📦</div>
              <span className="font-display text-xs sm:text-sm font-bold leading-tight">{t("quickSell", lang)}</span>
            </Link>
            <Link
              to="/cashbook?expense=1"
              className="min-w-0 bg-[#F4F0FF] border border-[#E5DDFB] text-[#1F124C] rounded-3xl p-3.5 sm:p-4 flex items-center gap-2.5 sm:gap-3 hover:bg-[#EAE3FF] active:scale-[0.98] transition-all"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-white flex items-center justify-center text-base sm:text-lg shrink-0">💸</div>
              <span className="font-display text-xs sm:text-sm font-bold leading-tight">{t("addExpense", lang)}</span>
            </Link>
            <Link
              to="/phones?new=1"
              className="min-w-0 bg-[#F4F0FF] border border-[#E5DDFB] text-[#1F124C] rounded-3xl p-3.5 sm:p-4 flex items-center gap-2.5 sm:gap-3 hover:bg-[#EAE3FF] active:scale-[0.98] transition-all"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-white flex items-center justify-center text-base sm:text-lg shrink-0">📱</div>
              <span className="font-display text-xs sm:text-sm font-bold leading-tight">{t("addPhone", lang)}</span>
            </Link>
          </div>
        </div>

        {/* Analytics Cards */}
        {topIssues.length > 0 && (() => {
          const maxIssue = topIssues[0][1] || 1;
          return (
            <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4">
              <h2 className="font-display text-sm font-extrabold text-[#1F124C] mb-3 flex items-center gap-2">
                <TrendingUp size={16} className="text-[#6342D8]" /> {t("topIssues", lang)}
              </h2>
              <div className="space-y-2">
                {topIssues.map(([issue, count]) => (
                  <div
                    key={issue}
                    className="bg-white rounded-2xl px-3.5 py-2.5 border border-[#ECE6FC]"
                  >
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs sm:text-sm font-medium text-[#1F124C]">{issue}</span>
                      <span className="text-xs font-bold text-[#1F124C] bg-[#CBB9FC] px-2.5 py-0.5 rounded-full tabular-nums">
                        {count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#F4F0FF] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#6342D8] rounded-full transition-all duration-500 ease-out"
                        style={{ width: `${Math.round((count / maxIssue) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4">
            <h2 className="font-display text-sm font-extrabold text-[#1F124C] mb-3 flex items-center gap-2">
              <Package size={16} className="text-[#6342D8]" /> 🏆 {t("bestSelling", lang)}
            </h2>
            {topSellingItems.length === 0 ? (
              <p className="text-xs text-[#7B7296]">{t("noSalesYet", lang)}</p>
            ) : (
              <div className="space-y-1.5">
                {topSellingItems.map(([name, qty]) => (
                  <div
                    key={name}
                    className="flex justify-between items-center text-xs bg-white rounded-2xl px-3 py-2 border border-[#ECE6FC]"
                  >
                    <span className="text-[#1F124C] font-medium truncate pr-2">{name}</span>
                    <span className="font-bold text-[#6342D8] shrink-0 tabular-nums">{qty} {t("sold", lang)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4">
            <h2 className="font-display text-sm font-extrabold text-[#1F124C] mb-3 flex items-center gap-2">
              <BookOpen size={16} className="text-[#6342D8]" /> 📅 {t("busiestDays", lang)}
            </h2>
            {repairs.length === 0 ? (
              <p className="text-xs text-[#7B7296]">{t("noRepairDataYet", lang)}</p>
            ) : (
              <div className="space-y-1.5">
                {busiestDays.slice(0, 5).map((d) => (
                  <div
                    key={d.key}
                    className="flex justify-between items-center text-xs bg-white rounded-2xl px-3 py-2 border border-[#ECE6FC]"
                  >
                    <span className="text-[#1F124C] font-medium">{d.name}</span>
                    <span className="font-bold text-[#1F124C] tabular-nums">
                      {d.count} {d.count === 1 ? t("job", lang) : t("jobs", lang)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
