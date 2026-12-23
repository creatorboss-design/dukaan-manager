import { useLocation } from "react-router-dom";
import Header from "./Header";
import BottomNav from "./BottomNav";
import OfflineBanner from "../shared/OfflineBanner";

export default function PageWrapper({ children, title }) {
  const { pathname } = useLocation();

  return (
    <div className="min-h-dvh w-full bg-[#EAE3FF] flex flex-col overflow-x-clip">
      <Header title={title} />
      <OfflineBanner />
      <main className="flex-1 w-full max-w-2xl mx-auto bg-white rounded-t-[2rem] shadow-[0_-8px_30px_-12px_rgba(31,18,76,0.12)] px-4 pt-3 pb-28 overflow-x-hidden">
        <div key={pathname} className="animate-sheet-enter">
          {children}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
