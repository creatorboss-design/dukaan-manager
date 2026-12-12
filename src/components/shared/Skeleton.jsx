export default function Skeleton({ count = 3 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-[#F4F0FF] rounded-3xl p-4 flex gap-3 animate-pulse">
          <div className="flex-1 space-y-2.5">
            <div className="h-4 bg-[#E2DCF8] rounded-full w-1/3"></div>
            <div className="h-3 bg-[#E9E3FA] rounded-full w-1/4"></div>
            <div className="h-2.5 bg-[#E2DCF8] rounded-full w-full mt-3"></div>
          </div>
          <div className="w-12 h-12 bg-[#E2DCF8] rounded-2xl"></div>
        </div>
      ))}
    </div>
  );
}
