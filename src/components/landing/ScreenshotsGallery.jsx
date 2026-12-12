const SCREENSHOTS = [
  { src: "/screenshots/dashboard.png", label: "Dashboard" },
  { src: "/screenshots/repairs.png", label: "Repair Tracking" },
  { src: "/screenshots/inventory.png", label: "Inventory" },
  { src: "/screenshots/cashbook.png", label: "Cash Book" },
];

export default function ScreenshotsGallery() {
  return (
    <div className="py-4">
      <div className="flex justify-center gap-6 md:gap-8 flex-wrap">
        {SCREENSHOTS.map((s, idx) => (
          <div key={idx} className="relative mx-auto w-56">
            <div className="rounded-[2.2rem] border-[10px] border-[#1F124C] bg-[#1F124C] shadow-2xl overflow-hidden">
              <div className="w-full aspect-[9/19.5] bg-white overflow-hidden">
                <img
                  src={s.src}
                  alt={s.label}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
            </div>
            <div className="absolute top-[10px] left-1/2 -translate-x-1/2 w-16 h-4 bg-[#1F124C] rounded-b-xl" />
            <p className="text-center text-xs font-display font-bold text-[#1F124C] mt-3">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
