import { useState, useMemo } from "react";
import { formatINR } from "../utils/formatCurrency";
import { useCollection } from "../hooks/useFirestore";
import { useApp } from "../contexts/AppContext";
import { t, tl } from "../utils/translations";
import PageWrapper from "../components/layout/PageWrapper";
import Modal from "../components/shared/Modal";
import StatusBadge from "../components/shared/StatusBadge";
import { Search, ShieldCheck, ShieldX, Wrench, Package, Smartphone } from "lucide-react";

function WarrantyStatus({ repair, lang }) {
  if (!repair.warrantyDays || !repair.deliveredAt) return null;
  const deliveredDate = repair.deliveredAt?.toDate?.() || new Date();
  const expiryDate = new Date(deliveredDate);
  expiryDate.setDate(expiryDate.getDate() + Number(repair.warrantyDays));
  const valid = expiryDate > new Date();
  return (
    <div className={`flex items-center gap-1 text-[11px] font-semibold mt-1.5 ${valid ? "text-emerald-600" : "text-rose-500"}`}>
      {valid ? <ShieldCheck size={13} /> : <ShieldX size={13} />}
      {valid ? `${t("warrantyValidTill", lang)} ${expiryDate.toLocaleDateString("en-IN")}` : t("warrantyExpired", lang)}
    </div>
  );
}

function byNewest(records) {
  return [...records].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
}

export default function Customers() {
  const { lang } = useApp();
  const { data: repairs } = useCollection("repairs");
  const { data: inventorySales } = useCollection("inventory_sales");
  const { data: phones } = useCollection("phones");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  const customers = useMemo(() => {
    const map = {};

    const getOrCreate = (phone, name) => {
      if (!map[phone]) {
        map[phone] = { phone, name: name || "", repairs: [], sales: [], phoneSales: [] };
      } else if (!map[phone].name && name) {
        map[phone].name = name;
      }
      return map[phone];
    };

    repairs.forEach((r) => {
      if (!r.phone) return;
      getOrCreate(r.phone, r.customerName).repairs.push(r);
    });

    inventorySales.forEach((s) => {
      if (!s.phone) return;
      getOrCreate(s.phone, s.customerName).sales.push(s);
    });

    phones
      .filter((p) => p.status === "Sold" && p.buyerPhone)
      .forEach((p) => {
        getOrCreate(p.buyerPhone, p.buyerName).phoneSales.push(p);
      });

    return Object.values(map);
  }, [repairs, inventorySales, phones]);

  const filtered = useMemo(() => customers.filter((c) =>
    !search || c.name?.toLowerCase().includes(search.toLowerCase()) || c.phone?.includes(search)
  ), [customers, search]);

  const totalInteractions = (c) => c.repairs.length + c.sales.length + c.phoneSales.length;

  const selectedRepairs = useMemo(() => selected ? byNewest(selected.repairs) : [], [selected]);
  const selectedSales = useMemo(() => selected ? byNewest(selected.sales) : [], [selected]);
  const selectedPhoneSales = useMemo(() => selected ? byNewest(selected.phoneSales) : [], [selected]);

  return (
    <PageWrapper title={t("customers", lang)}>
      <div className="pt-2 space-y-4">
        <div className="relative">
          <Search size={16} className="absolute start-4 top-1/2 -translate-y-1/2 text-[#7B7296]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchCustomersPlaceholder", lang)}
            className="w-full ps-10 pe-4 py-3 bg-[#F4F0FF] border border-[#E5DDFB] rounded-full text-sm text-[#1F124C] placeholder:text-[#9A90B8] focus:outline-none focus:ring-2 focus:ring-[#6342D8]/30"
          />
        </div>

        <p className="text-xs font-semibold text-[#7B7296] px-1">{customers.length} {t("customers", lang)}</p>

        <div className="space-y-2.5">
          {filtered.map((c) => {
            const lastRepair = c.repairs.length ? byNewest(c.repairs)[0] : null;
            return (
              <button
                key={c.phone}
                onClick={() => setSelected(c)}
                className="w-full bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4 text-left hover:shadow-md hover:border-[#CBB9FC] active:scale-[0.99] transition-all duration-200 cv-auto animate-card-reveal"
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-display font-extrabold text-[#1F124C] text-base">{c.name || t("unknown", lang)}</p>
                    <p className="text-xs text-[#7B7296] mt-0.5">{c.phone}</p>
                  </div>
                  <span className="bg-[#CBB9FC] text-[#1F124C] text-[11px] font-bold px-3 py-1 rounded-full shrink-0">
                    {totalInteractions(c)} {t("visits", lang)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 mt-2.5">
                  {c.repairs.length > 0 && (
                    <span className="flex items-center gap-1 text-xs font-semibold text-[#1F124C] bg-white px-2.5 py-1 rounded-full border border-[#ECE6FC]">
                      <Wrench size={11} className="text-[#6342D8]" /> {c.repairs.length}
                    </span>
                  )}
                  {c.sales.length > 0 && (
                    <span className="flex items-center gap-1 text-xs font-semibold text-[#1F124C] bg-white px-2.5 py-1 rounded-full border border-[#ECE6FC]">
                      <Package size={11} className="text-[#6342D8]" /> {c.sales.length}
                    </span>
                  )}
                  {c.phoneSales.length > 0 && (
                    <span className="flex items-center gap-1 text-xs font-semibold text-[#1F124C] bg-white px-2.5 py-1 rounded-full border border-[#ECE6FC]">
                      <Smartphone size={11} className="text-[#6342D8]" /> {c.phoneSales.length}
                    </span>
                  )}
                </div>
                {lastRepair && (
                  <p className="text-xs text-[#7B7296] mt-2">
                    {t("lastRepair", lang)}: <strong className="text-[#1F124C]">{lastRepair.issue}</strong> • {tl(lastRepair.status, lang)}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl text-center py-12 px-6">
            <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-3xl mx-auto mb-3 shadow-xs">
              👥
            </div>
            <p className="font-display font-bold text-[#1F124C] text-sm">{t("noCustomersYet", lang)}</p>
            <p className="text-xs text-[#7B7296] mt-1">
              {t("customersAutoMsg", lang)}
            </p>
          </div>
        )}
      </div>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.name || t("customer", lang)}>
        {selected && (
          <div className="space-y-4">
            <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-2xl p-3.5 flex items-center justify-between">
              <p className="text-sm font-semibold text-[#1F124C]">📞 {selected.phone}</p>
              <span className="bg-[#1F124C] text-white text-xs font-bold px-3 py-1 rounded-full">
                {totalInteractions(selected)} {t("total", lang)}
              </span>
            </div>

            {selectedRepairs.length > 0 && (
              <div>
                <h3 className="font-display font-bold text-sm text-[#1F124C] mb-2 flex items-center gap-2">
                  <Wrench size={15} className="text-[#6342D8]" /> {t("repairHistory", lang)}
                </h3>
                <div className="space-y-2">
                  {selectedRepairs.map((r) => (
                    <div key={r.id} className="bg-[#F8F6FF] border border-[#E5DDFB] rounded-2xl p-3">
                      <div className="flex justify-between items-center mb-1">
                        <p className="font-display font-bold text-[#1F124C] text-sm">{r.deviceModel}</p>
                        <StatusBadge status={r.status} />
                      </div>
                      <p className="text-xs text-[#7B7296]">
                        {r.issue} • <strong className="text-[#1F124C]">{formatINR(r.estimatedCost)}</strong>
                      </p>
                      <WarrantyStatus repair={r} lang={lang} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedSales.length > 0 && (
              <div>
                <h3 className="font-display font-bold text-sm text-[#1F124C] mb-2 flex items-center gap-2">
                  <Package size={15} className="text-[#6342D8]" /> {t("purchaseHistory", lang)}
                </h3>
                <div className="space-y-2">
                  {selectedSales.map((s) => (
                    <div key={s.id} className="bg-[#F8F6FF] border border-[#E5DDFB] rounded-2xl p-3 flex justify-between items-center">
                      <div>
                        <p className="font-display font-bold text-[#1F124C] text-sm">{s.itemName}</p>
                        <p className="text-xs text-[#7B7296]">{formatINR(s.salePrice)} {t("each", lang)}</p>
                      </div>
                      <span className="text-xs font-bold bg-[#EAE3FF] text-[#1F124C] px-2.5 py-1 rounded-full">
                        {t("qty", lang)} {s.quantitySold}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedPhoneSales.length > 0 && (
              <div>
                <h3 className="font-display font-bold text-sm text-[#1F124C] mb-2 flex items-center gap-2">
                  <Smartphone size={15} className="text-[#6342D8]" /> {t("phonesPurchased", lang)}
                </h3>
                <div className="space-y-2">
                  {selectedPhoneSales.map((p) => (
                    <div key={p.id} className="bg-[#F8F6FF] border border-[#E5DDFB] rounded-2xl p-3 flex justify-between items-center">
                      <div>
                        <p className="font-display font-bold text-[#1F124C] text-sm">{p.brand} {p.model}</p>
                        <p className="text-xs text-[#7B7296]">{tl(p.condition, lang)}</p>
                      </div>
                      <span className="font-display font-bold text-sm text-[#1F124C] tabular-nums">
                        {formatINR(p.salePrice)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </PageWrapper>
  );
}
