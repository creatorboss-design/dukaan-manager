const FEATURES = [
  { emoji: "🔧", title: "Repair Tracker", desc: "Know exactly what stage every phone is at — no more \"let me check and call you back.\"" },
  { emoji: "📦", title: "Inventory", desc: "See what's running low before a customer asks for the one earphone you're out of." },
  { emoji: "📱", title: "Phone Ledger", desc: "Every second-hand phone logged by IMEI — never argue about \"we never sold you this\" again." },
  { emoji: "💰", title: "Hisab & Udhaar", desc: "Daily cash, credit customers, and supplier dues — all in one place, not three notebooks." },
  { emoji: "🧾", title: "PDF Invoices", desc: "A proper bill with your shop name on it, generated in one tap." },
  { emoji: "☁️", title: "Works Offline", desc: "Patchy shop wifi? Keep working. It syncs the moment you're back online." },
];

export default function FeaturesGrid() {
  return (
    <div className="max-w-6xl mx-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {FEATURES.map((feature, idx) => (
        <div
          key={idx}
          className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-6 hover:shadow-lg hover:-translate-y-1 transition-all"
        >
          <div className="text-3xl mb-4 bg-white w-14 h-14 rounded-2xl flex items-center justify-center shadow-xs">
            {feature.emoji}
          </div>
          <h3 className="font-display text-lg font-extrabold text-[#1F124C] mb-1.5">{feature.title}</h3>
          <p className="text-[#7B7296] text-sm leading-relaxed">{feature.desc}</p>
        </div>
      ))}
    </div>
  );
}
