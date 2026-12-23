import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/config";
import { useCollection } from "../hooks/useFirestore";
import { useAuth } from "../contexts/AuthContext";
import { useApp } from "../contexts/AppContext";
import { formatINR } from "../utils/formatCurrency";
import { t, tl } from "../utils/translations";
import PageWrapper from "../components/layout/PageWrapper";
import Skeleton from "../components/shared/Skeleton";
import {
  TrendingUp,
  Users,
  Wrench,
  Package,
  Smartphone,
  Wallet,
  ArrowUpRight,
  Clock,
  AlertTriangle,
  ShieldAlert,
} from "lucide-react";

const STATUSES = ["Received", "Diagnosing", "Parts Ordered", "Repairing", "Ready", "Delivered"];

function toJsDate(record) {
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

export default function Analytics() {
  const { lang } = useApp();
  const { user, userProfile, isOwner, openLoginModal } = useAuth();
  const [period, setPeriod] = useState("month");
  const [tab, setTab] = useState("dukaan");
  const [teamUsers, setTeamUsers] = useState([]);
  const [teamLoading, setTeamLoading] = useState(true);

  const { data: repairs, loading: repairsLoading } = useCollection("repairs", [], [], { enabled: isOwner });
  const { data: inventory } = useCollection("inventory", [], [], { enabled: isOwner });
  const { data: inventorySales } = useCollection("inventory_sales", [], [], { enabled: isOwner });
  const { data: phones } = useCollection("phones", [], [], { enabled: isOwner });
  const { data: cashbook } = useCollection("cashbook", [], [], { enabled: isOwner });
  const { data: credits } = useCollection("credit_tracker", [], [], { enabled: isOwner });
  const { data: suppliers } = useCollection("suppliers", [], [], { enabled: isOwner });

  useEffect(() => {
    if (!isOwner || !userProfile?.shopId) return;
    const q = query(collection(db, "users"), where("shopId", "==", userProfile.shopId));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        setTeamUsers(list.sort((a, b) => (a.role === "owner" ? -1 : b.role === "owner" ? 1 : 0)));
        setTeamLoading(false);
      },
      () => setTeamLoading(false)
    );
    return unsub;
  }, [isOwner, userProfile?.shopId]);

  const filtered = useMemo(() => ({
    repairs: repairs.filter((r) => inPeriod(toJsDate(r), period)),
    sales: inventorySales.filter((s) => inPeriod(toJsDate(s), period)),
    phones: phones.filter((p) => inPeriod(toJsDate(p), period)),
    cashbook: cashbook.filter((c) => inPeriod(toJsDate(c), period)),
  }), [repairs, inventorySales, phones, cashbook, period]);

  const metrics = useMemo(() => {
    const income = filtered.cashbook
      .filter((c) => c.type === "income")
      .reduce((s, c) => s + Number(c.amount || 0), 0);
    const expense = filtered.cashbook
      .filter((c) => c.type === "expense")
      .reduce((s, c) => s + Number(c.amount || 0), 0);
    const profit = income - expense;
    const margin = income > 0 ? Math.round((profit / income) * 100) : 0;

    const deliveredRepairs = filtered.repairs.filter((r) => r.status === "Delivered").length;
    const pendingBalance = repairs
      .filter((r) => r.status !== "Delivered")
      .reduce((s, r) => s + Math.max(Number(r.finalCost || r.estimatedCost || 0) - Number(r.advancePaid || 0), 0), 0);

    const unitsSold = filtered.sales.reduce((s, x) => s + Number(x.quantitySold || 0), 0);
    const itemsSalesValue = filtered.sales.reduce(
      (s, x) => s + Number(x.quantitySold || 0) * Number(x.salePrice || 0),
      0
    );

    const soldPhones = phones.filter((p) => p.status === "Sold" && inPeriod(toJsDate(p), period));
    const phonesRevenue = soldPhones.reduce((s, p) => s + Number(p.salePrice || 0), 0);
    const phonesProfit = soldPhones.reduce(
      (s, p) => s + (Number(p.salePrice || 0) - Number(p.purchasePrice || 0)),
      0
    );

    const stockCostValue = inventory.reduce((s, i) => s + Number(i.quantity || 0) * Number(i.costPrice || 0), 0);
    const stockRetailValue = inventory.reduce((s, i) => s + Number(i.quantity || 0) * Number(i.sellingPrice || 0), 0);
    const lowStockCount = inventory.filter((i) => Number(i.quantity) <= Number(i.lowStockThreshold || 2)).length;

    const udhaarDue = credits.filter((c) => !c.paidStatus).reduce((s, c) => s + Number(c.amountOwed || 0), 0);
    const supplierDue = suppliers.reduce((s, sp) => s + Number(sp.pendingPayment || 0), 0);

    return {
      income,
      expense,
      profit,
      margin,
      repairsCount: filtered.repairs.length,
      deliveredRepairs,
      pendingBalance,
      unitsSold,
      itemsSalesValue,
      soldPhonesCount: soldPhones.length,
      phonesRevenue,
      phonesProfit,
      stockCostValue,
      stockRetailValue,
      lowStockCount,
      udhaarDue,
      supplierDue,
    };
  }, [filtered, repairs, phones, inventory, credits, suppliers, period]);

  // Last 7 days income vs expense bars
  const last7Days = useMemo(() => {
    const days = [];
    const now = new Date();
    const locale = lang === "hi" ? "hi-IN" : lang === "ur" ? "ur-PK" : "en-IN";
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toDateString();
      const label = d.toLocaleDateString(locale, { weekday: "short" });
      const dayIncome = cashbook
        .filter((c) => c.type === "income" && toJsDate(c)?.toDateString() === key)
        .reduce((s, c) => s + Number(c.amount || 0), 0);
      const dayExpense = cashbook
        .filter((c) => c.type === "expense" && toJsDate(c)?.toDateString() === key)
        .reduce((s, c) => s + Number(c.amount || 0), 0);
      days.push({ label, dayIncome, dayExpense });
    }
    const maxVal = Math.max(...days.flatMap((d) => [d.dayIncome, d.dayExpense]), 1);
    return { days, maxVal };
  }, [cashbook, lang]);

  const pipelineCounts = useMemo(() => {
    const total = Math.max(repairs.length, 1);
    return STATUSES.map((status) => {
      const count = repairs.filter((r) => r.status === status).length;
      return { status, count, pct: Math.round((count / total) * 100) };
    });
  }, [repairs]);

  const topIssues = useMemo(() => {
    const map = {};
    filtered.repairs.forEach((r) => {
      if (r.issue) map[r.issue] = (map[r.issue] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [filtered.repairs]);

  const teamStats = useMemo(() => {
    const activeMembers = teamUsers.filter((u) => u.role !== "pending");
    const pendingCount = teamUsers.filter((u) => u.role === "pending").length;

    const perMember = activeMembers.map((member) => {
      const uid = member.id;
      const repairsLogged = filtered.repairs.filter((r) => r.createdByUid === uid).length;
      const repairsDelivered = filtered.repairs.filter(
        (r) => r.status === "Delivered" && (r.updatedByUid === uid || r.createdByUid === uid)
      ).length;
      const memberSales = filtered.sales.filter((s) => s.createdByUid === uid);
      const salesUnits = memberSales.reduce((sum, s) => sum + Number(s.quantitySold || 0), 0);
      const salesRevenue = memberSales.reduce(
        (sum, s) => sum + Number(s.quantitySold || 0) * Number(s.salePrice || 0),
        0
      );
      const phonesHandled = filtered.phones.filter((p) => p.createdByUid === uid || p.updatedByUid === uid).length;
      const cashLogged = filtered.cashbook.filter((c) => c.createdByUid === uid).length;
      const totalActions = repairsLogged + memberSales.length + phonesHandled + cashLogged;

      return {
        ...member,
        repairsLogged,
        repairsDelivered,
        salesUnits,
        salesRevenue,
        phonesHandled,
        cashLogged,
        totalActions,
      };
    }).sort((a, b) => b.totalActions - a.totalActions);

    const legacyCount =
      filtered.repairs.filter((r) => !r.createdByUid).length +
      filtered.sales.filter((s) => !s.createdByUid).length +
      filtered.phones.filter((p) => !p.createdByUid).length +
      filtered.cashbook.filter((c) => !c.createdByUid).length;

    return { perMember, pendingCount, legacyCount };
  }, [teamUsers, filtered]);

  const periodLabel =
    period === "today"
      ? t("today", lang)
      : period === "week"
      ? t("thisWeek", lang)
      : period === "month"
      ? t("thisMonth", lang)
      : t("allTime", lang);

  if (!isOwner) {
    return (
      <PageWrapper title={t("analytics", lang)}>
        <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-8 text-center mt-4">
          <ShieldAlert size={32} className="mx-auto text-[#6342D8] mb-3" />
          <p className="font-display font-bold text-[#1F124C] text-base">{t("ownerAccessOnly", lang)}</p>
          <p className="text-xs text-[#7B7296] mt-1">
            {user ? t("ownerAnalyticsMsg", lang) : t("loginToViewOwner", lang)}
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
    <PageWrapper title={t("analytics", lang)}>
      <div className="pt-2 space-y-4">
        {/* Section Tabs */}
        <div className="flex gap-2">
          {[
            ["dukaan", `📊 ${t("dukaanOverview", lang)}`],
            ["team", `👥 ${t("teamWork", lang)}`],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex-1 py-2.5 px-4 rounded-full text-xs font-display font-bold transition-all ${
                tab === key
                  ? "bg-[#1F124C] text-white shadow-xs"
                  : "bg-[#F4F0FF] border border-[#E5DDFB] text-[#1F124C] hover:bg-[#EAE3FF]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Period Filter */}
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
                  ? "bg-[#CBB9FC] text-[#1F124C]"
                  : "bg-white border border-[#E2DCF8] text-[#7B7296] hover:text-[#1F124C]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {repairsLoading ? (
          <Skeleton count={4} />
        ) : tab === "dukaan" ? (
          <div className="space-y-4">
            {/* Net Profit Hero Card */}
            <div className="bg-violet-hero rounded-[1.75rem] p-5 text-white shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full">
                  {t("netProfit", lang)} ({periodLabel})
                </span>
                <span className="text-xs font-mono font-bold bg-white/20 px-2.5 py-1 rounded-full">
                  {metrics.margin}% {t("margin", lang)}
                </span>
              </div>
              <p className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums">
                {formatINR(metrics.profit)}
              </p>
              <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-white/15 text-xs">
                <div>
                  <p className="text-white/75">{t("totalIncome", lang)}</p>
                  <p className="font-display font-bold text-base tabular-nums">{formatINR(metrics.income)}</p>
                </div>
                <div>
                  <p className="text-white/75">{t("totalExpenses", lang)}</p>
                  <p className="font-display font-bold text-base tabular-nums">{formatINR(metrics.expense)}</p>
                </div>
              </div>
            </div>

            {/* 2x2 Operational KPIs */}
            <div className="grid grid-cols-2 gap-3">
              <Link to="/repairs" className="min-w-0 bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-3.5 sm:p-4 hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-9 h-9 rounded-2xl bg-white flex items-center justify-center text-[#6342D8]">
                    <Wrench size={17} />
                  </div>
                  <ArrowUpRight size={15} className="text-[#7B7296]" />
                </div>
                <p className="text-[11px] text-[#7B7296] font-semibold">{t("repairs", lang)}</p>
                <p className="font-display text-xl font-extrabold text-[#1F124C] tabular-nums">
                  {metrics.repairsCount}
                </p>
                <p className="text-[11px] text-[#6342D8] font-semibold mt-0.5">
                  {metrics.deliveredRepairs} {t("delivered", lang)} • {t("due", lang)} {formatINR(metrics.pendingBalance)}
                </p>
              </Link>

              <Link to="/sales" className="min-w-0 bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-3.5 sm:p-4 hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-9 h-9 rounded-2xl bg-white flex items-center justify-center text-emerald-600">
                    <Package size={17} />
                  </div>
                  <ArrowUpRight size={15} className="text-[#7B7296]" />
                </div>
                <p className="text-[11px] text-[#7B7296] font-semibold">{t("itemsSold", lang)}</p>
                <p className="font-display text-xl font-extrabold text-[#1F124C] tabular-nums">
                  {formatINR(metrics.itemsSalesValue)}
                </p>
                <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                  {metrics.unitsSold} {t("unitsSold", lang)}
                </p>
              </Link>

              <Link to="/phones" className="min-w-0 bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-3.5 sm:p-4 hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-9 h-9 rounded-2xl bg-white flex items-center justify-center text-[#1F124C]">
                    <Smartphone size={17} />
                  </div>
                  <ArrowUpRight size={15} className="text-[#7B7296]" />
                </div>
                <p className="text-[11px] text-[#7B7296] font-semibold">{t("phonesSold", lang)}</p>
                <p className="font-display text-xl font-extrabold text-[#1F124C] tabular-nums">
                  {formatINR(metrics.phonesRevenue)}
                </p>
                <p className="text-[11px] text-[#6342D8] font-semibold mt-0.5">
                  {metrics.soldPhonesCount} {t("sold", lang)} • {t("profit", lang)} {formatINR(metrics.phonesProfit)}
                </p>
              </Link>

              <Link to="/inventory" className="min-w-0 bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-3.5 sm:p-4 hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-2">
                  <div className="w-9 h-9 rounded-2xl bg-white flex items-center justify-center text-amber-600">
                    <AlertTriangle size={17} />
                  </div>
                  <ArrowUpRight size={15} className="text-[#7B7296]" />
                </div>
                <p className="text-[11px] text-[#7B7296] font-semibold">{t("stockValue", lang)}</p>
                <p className="font-display text-xl font-extrabold text-[#1F124C] tabular-nums">
                  {formatINR(metrics.stockRetailValue)}
                </p>
                <p className="text-[11px] text-amber-700 font-semibold mt-0.5">
                  {t("cost", lang)} {formatINR(metrics.stockCostValue)} • {metrics.lowStockCount} {t("low", lang)}
                </p>
              </Link>
            </div>

            {/* Dues Row */}
            <div className="grid grid-cols-2 gap-3">
              <Link to="/cashbook" className="bg-amber-50 border border-amber-200 rounded-3xl p-3.5 flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-white flex items-center justify-center text-amber-600 shrink-0">
                  <Clock size={17} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-amber-800 font-semibold">{t("udhaarPending", lang)}</p>
                  <p className="font-display text-base font-extrabold text-amber-900 tabular-nums">
                    {formatINR(metrics.udhaarDue)}
                  </p>
                </div>
              </Link>
              <Link to="/cashbook" className="bg-rose-50 border border-rose-200 rounded-3xl p-3.5 flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-white flex items-center justify-center text-rose-600 shrink-0">
                  <Wallet size={17} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-rose-800 font-semibold">{t("supplierDues", lang)}</p>
                  <p className="font-display text-base font-extrabold text-rose-900 tabular-nums">
                    {formatINR(metrics.supplierDue)}
                  </p>
                </div>
              </Link>
            </div>

            {/* 7-Day Cashflow Chart */}
            <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-sm font-extrabold text-[#1F124C] flex items-center gap-2">
                  <TrendingUp size={16} className="text-[#6342D8]" /> {t("last7DaysCashflow", lang)}
                </h2>
                <div className="flex items-center gap-3 text-[10px] font-bold">
                  <span className="flex items-center gap-1 text-emerald-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> {t("inLabel", lang)}
                  </span>
                  <span className="flex items-center gap-1 text-rose-600">
                    <span className="w-2 h-2 rounded-full bg-rose-400" /> {t("outLabel", lang)}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-1.5 items-end h-28 bg-white rounded-2xl p-3 border border-[#ECE6FC]">
                {last7Days.days.map((d, idx) => (
                  <div key={idx} className="flex flex-col items-center justify-end h-full gap-1">
                    <div className="w-full flex items-end justify-center gap-0.5 flex-1">
                      <div
                        title={`Income: ${formatINR(d.dayIncome)}`}
                        className="w-2.5 bg-emerald-500 rounded-t-full transition-all duration-500"
                        style={{ height: `${Math.max((d.dayIncome / last7Days.maxVal) * 100, d.dayIncome > 0 ? 10 : 4)}%` }}
                      />
                      <div
                        title={`Expense: ${formatINR(d.dayExpense)}`}
                        className="w-2.5 bg-rose-400 rounded-t-full transition-all duration-500"
                        style={{ height: `${Math.max((d.dayExpense / last7Days.maxVal) * 100, d.dayExpense > 0 ? 10 : 4)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-[#7B7296]">{d.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Repair Pipeline Funnel */}
            <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4">
              <h2 className="font-display text-sm font-extrabold text-[#1F124C] mb-3">
                🔧 {t("liveRepairPipeline", lang)} ({repairs.length} {t("total", lang).toLowerCase()})
              </h2>
              <div className="space-y-2">
                {pipelineCounts.map((s) => (
                  <div key={s.status} className="bg-white rounded-2xl px-3.5 py-2.5 border border-[#ECE6FC]">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-[#1F124C]">{tl(s.status, lang)}</span>
                      <span className="font-bold text-[#6342D8] tabular-nums">{s.count}</span>
                    </div>
                    <div className="h-1.5 bg-[#F4F0FF] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#6342D8] rounded-full transition-all duration-500"
                        style={{ width: `${s.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Issues */}
            {topIssues.length > 0 && (
              <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4">
                <h2 className="font-display text-sm font-extrabold text-[#1F124C] mb-3">
                  🛠️ {t("topIssues", lang)} ({periodLabel})
                </h2>
                <div className="space-y-2">
                  {topIssues.map(([issue, count]) => (
                    <div key={issue} className="flex justify-between items-center bg-white rounded-2xl px-3.5 py-2 border border-[#ECE6FC] text-xs">
                      <span className="font-medium text-[#1F124C]">{issue}</span>
                      <span className="font-bold bg-[#CBB9FC] text-[#1F124C] px-2.5 py-0.5 rounded-full tabular-nums">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Team Work Tab */
          <div className="space-y-4">
            <div className="bg-violet-hero rounded-3xl p-4 text-white flex items-center justify-between shadow-md">
              <div>
                <p className="text-xs text-white/75 font-semibold">{t("teamMembers", lang)}</p>
                <p className="font-display text-2xl font-extrabold">
                  {teamStats.perMember.length} {t("active", lang)}
                  {teamStats.pendingCount > 0 ? ` · ${teamStats.pendingCount} ${t("pending", lang)}` : ""}
                </p>
              </div>
              <Link
                to="/team"
                className="bg-white text-[#1F124C] rounded-full px-4 py-2 text-xs font-display font-bold hover:bg-[#F4F0FF] transition-colors"
              >
                {t("manageTeam", lang)}
              </Link>
            </div>

            {teamLoading ? (
              <Skeleton count={3} />
            ) : (
              <div className="space-y-3">
                {teamStats.perMember.map((m) => (
                  <div
                    key={m.id}
                    className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4 animate-card-reveal"
                  >
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-[#1F124C] text-white flex items-center justify-center font-display font-bold text-sm shrink-0">
                          {(m.name || "U").slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-display font-extrabold text-[#1F124C] text-sm truncate">
                              {m.name}
                            </p>
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                m.role === "owner" ? "bg-[#1F124C] text-white" : "bg-[#CBB9FC] text-[#1F124C]"
                              }`}
                            >
                              {tl(m.role, lang)}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#7B7296] truncate">{m.email}</p>
                        </div>
                      </div>
                      <span className="bg-white border border-[#E5DDFB] text-[#6342D8] text-xs font-bold px-3 py-1 rounded-full shrink-0 tabular-nums">
                        {m.totalActions} {t("actions", lang)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                      <div className="bg-white rounded-2xl p-2.5 border border-[#ECE6FC]">
                        <p className="text-[10px] text-[#7B7296] font-semibold">{t("repairs", lang)}</p>
                        <p className="font-display font-extrabold text-sm text-[#1F124C] tabular-nums">
                          {m.repairsLogged}
                        </p>
                        <p className="text-[10px] text-emerald-600 font-semibold">{m.repairsDelivered} {t("done", lang)}</p>
                      </div>
                      <div className="bg-white rounded-2xl p-2.5 border border-[#ECE6FC]">
                        <p className="text-[10px] text-[#7B7296] font-semibold">{t("itemSales", lang)}</p>
                        <p className="font-display font-extrabold text-sm text-[#1F124C] tabular-nums">
                          {formatINR(m.salesRevenue)}
                        </p>
                        <p className="text-[10px] text-[#6342D8] font-semibold">{m.salesUnits} {t("units", lang)}</p>
                      </div>
                      <div className="bg-white rounded-2xl p-2.5 border border-[#ECE6FC]">
                        <p className="text-[10px] text-[#7B7296] font-semibold">{t("phones", lang)}</p>
                        <p className="font-display font-extrabold text-sm text-[#1F124C] tabular-nums">
                          {m.phonesHandled}
                        </p>
                      </div>
                      <div className="bg-white rounded-2xl p-2.5 border border-[#ECE6FC]">
                        <p className="text-[10px] text-[#7B7296] font-semibold">{t("cashEntries", lang)}</p>
                        <p className="font-display font-extrabold text-sm text-[#1F124C] tabular-nums">
                          {m.cashLogged}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}

                {teamStats.legacyCount > 0 && (
                  <div className="bg-white border border-[#E5DDFB] rounded-2xl p-3.5 text-xs text-[#7B7296] flex items-center gap-2">
                    <Users size={15} className="text-[#6342D8] shrink-0" />
                    <span>
                      <strong>{teamStats.legacyCount}</strong> older records in this period were saved before staff-level attribution was enabled; all new repairs, sales, phones, and entries are tracked per team member automatically.
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
