import { Link } from "react-router-dom";

const INCLUDED = [
  "Repair tracking & warranty log",
  "Inventory & spare parts",
  "Phone buy/sell ledger",
  "Cash book, udhaar & supplier tracker",
  "PDF invoices & CSV export",
  "Works offline, syncs automatically",
];

export default function FreeForever() {
  return (
    <section className="bg-[#EAE3FF] py-16 px-4">
      <div className="max-w-md mx-auto bg-white rounded-[2rem] shadow-xl p-8 text-center border border-[#E5DDFB]">
        <p className="font-mono text-[#6342D8] text-xs font-bold tracking-wider mb-2">FOR YOUR SHOP</p>
        <h2 className="font-display font-extrabold text-4xl text-[#1F124C] mb-1">Free.</h2>
        <p className="text-[#7B7296] text-sm mb-6">No catch, no trial period, no card required.</p>
        <ul className="text-left space-y-2.5 mb-8">
          {INCLUDED.map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-sm text-[#1F124C]">
              <span className="w-5 h-5 rounded-full bg-[#F4F0FF] text-[#6342D8] font-bold flex items-center justify-center text-xs shrink-0 mt-0.5">✓</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <Link
          to="/download"
          className="block bg-[#1F124C] text-white font-display font-bold rounded-full py-3.5 hover:bg-[#311F73] transition-colors shadow-lg"
        >
          Get the App
        </Link>
      </div>
    </section>
  );
}
