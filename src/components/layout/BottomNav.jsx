import { NavLink } from "react-router-dom";
import { LayoutDashboard, Wrench, Package, BookOpen, Users, Settings } from "lucide-react";
import { useApp } from "../../contexts/AppContext";
import { useAuth } from "../../contexts/AuthContext";
import { t } from "../../utils/translations";
import { prefetchRoute } from "../../utils/prefetchRoutes";

export default function BottomNav() {
  const { lang } = useApp();
  const { isOwner } = useAuth();

  const links = [
    { to: "/dashboard", icon: LayoutDashboard, key: "dashboard" },
    { to: "/repairs", icon: Wrench, key: "repairs" },
    { to: "/inventory", icon: Package, key: "inventory" },
    { to: "/cashbook", icon: BookOpen, key: "cashbook" },
  ];

  if (isOwner) links.push({ to: "/team", icon: Users, key: "team" });
  links.push({ to: "/settings", icon: Settings, key: "settings" });

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 px-2.5 pb-3 pt-1 pointer-events-none safe-area-pb">
      <nav
        aria-label="Primary Navigation"
        className="pointer-events-auto max-w-lg mx-auto bg-[#1F124C]/95 backdrop-blur-md rounded-full px-1.5 py-1.5 shadow-[0_14px_34px_-8px_rgba(31,18,76,0.6)] border border-white/10 flex items-center justify-between gap-0.5"
      >
        {links.map(({ to, icon: Icon, key }) => {
          const label =
            key === "team"
              ? "Team"
              : key === "settings"
              ? "Settings"
              : lang === "en" && key === "cashbook"
              ? "Cashbook"
              : t(key, lang);

          return (
            <NavLink
              key={to}
              to={to}
              end={to === "/dashboard"}
              onPointerEnter={() => prefetchRoute(to)}
              onTouchStart={() => prefetchRoute(to)}
              className={({ isActive }) =>
                `flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded-full transition-all duration-300 ease-out active:scale-90 ${
                  isActive
                    ? "bg-[#CBB9FC] text-[#1F124C] shadow-sm scale-[1.03]"
                    : "text-[#C5B9EE] hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={17}
                    strokeWidth={isActive ? 2.4 : 1.9}
                    className={`transition-transform duration-300 ${isActive ? "scale-105" : ""}`}
                  />
                  <span className="text-[9px] sm:text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap">
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
