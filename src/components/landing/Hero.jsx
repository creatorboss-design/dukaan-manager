import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Sparkles } from "lucide-react";

const TICKET_STATES = [
  { label: "Received", color: "bg-[#6342D8]", progress: "22%" },
  { label: "Diagnosing", color: "bg-amber-500", progress: "48%" },
  { label: "Repairing", color: "bg-indigo-600", progress: "74%" },
  { label: "Ready", color: "bg-emerald-500", progress: "100%" },
];

function LiveTicket() {
  const [step, setStep] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 3 : 0
  );

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setStep((s) => (s + 1) % TICKET_STATES.length), 2200);
    return () => clearInterval(id);
  }, []);

  const current = TICKET_STATES[step];

  return (
    <div className="bg-white rounded-[2rem] p-6 shadow-2xl w-full max-w-sm mx-auto border border-white/60 animate-float-slow">
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="text-[11px] text-[#7B7296] font-mono font-semibold">TICKET #DM-0417</p>
          <p className="font-display font-extrabold text-[#1F124C] text-xl mt-0.5">Redmi Note 12</p>
        </div>
        <span className={`${current.color} text-white text-xs font-bold px-3.5 py-1 rounded-full transition-colors duration-500`}>
          {current.label}
        </span>
      </div>
      <div className="bg-[#F4F0FF] rounded-2xl p-3.5 mb-4">
        <p className="text-sm font-semibold text-[#1F124C] mb-2">Screen replacement</p>
        <div className="w-full h-2 bg-white rounded-full overflow-hidden">
          <div
            className="h-full bg-[#6342D8] transition-all duration-700 ease-out rounded-full"
            style={{ width: current.progress }}
          />
        </div>
      </div>
      <div className="flex justify-between items-center text-xs text-[#7B7296] font-mono font-semibold">
        <span>Advance: ₹500</span>
        <span className="text-[#1F124C] bg-[#CBB9FC] px-3 py-1 rounded-full">Est: ₹1,800</span>
      </div>
    </div>
  );
}

export default function Hero() {
  return (
    <section className="bg-violet-hero pt-14 pb-20 px-4 overflow-hidden relative">
      <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-md border border-white/25 text-white rounded-full px-4 py-1.5 text-xs font-semibold mb-5">
            <span>For Mobile Repair Shops</span>
            <Sparkles size={13} />
          </div>
          <h1 className="font-display font-extrabold text-4xl md:text-5xl text-white leading-tight tracking-tight mb-5">
            Run your shop from your pocket.
          </h1>
          <p className="text-white/85 text-base sm:text-lg mb-8 max-w-md leading-relaxed">
            Track repairs, manage stock, log every sale, and keep your hisab straight —
            all in one free app that works even offline.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/download"
              className="bg-white text-[#1F124C] font-display font-bold rounded-full px-7 py-3.5 shadow-xl hover:bg-[#F4F0FF] transition-all active:scale-95"
            >
              Get the App — Free
            </Link>
            <a
              href="#screenshots"
              className="border border-white/35 bg-white/10 backdrop-blur-xs text-white font-semibold rounded-full px-7 py-3.5 hover:bg-white/20 transition-all"
            >
              See it in action
            </a>
          </div>
        </div>
        <LiveTicket />
      </div>
    </section>
  );
}
