import { useState, useEffect, useRef } from "react";
import {
  Globe,
  LogOut,
  LogIn,
  ChevronLeft,
  Menu,
  X,
  LayoutDashboard,
  Wrench,
  Package,
  Smartphone,
  BookOpen,
  Users,
  Settings,
  UserCheck,
  BarChart3,
  ShoppingBag,
} from "lucide-react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useApp } from "../../contexts/AppContext";
import { t, tl, LANGUAGES } from "../../utils/translations";
import { prefetchRoute } from "../../utils/prefetchRoutes";

export default function Header({ title }) {
  const { user, logout, userProfile, isOwner, openLoginModal } = useAuth();
  const { lang, toggleLang, shopSettings } = useApp();
  const nav = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const isDashboard = location.pathname === "/dashboard";

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    nav("/login");
  };

  const handleBack = () => {
    if (window.history.state?.idx > 0) {
      nav(-1);
    } else {
      nav("/dashboard");
    }
  };

  const displayName = userProfile?.name || shopSettings.shopName || "D";
  const initials = displayName
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const quickNavItems = [
    { to: "/dashboard", icon: LayoutDashboard, label: t("dashboard", lang) },
    { to: "/repairs", icon: Wrench, label: t("repairs", lang) },
    { to: "/inventory", icon: Package, label: t("inventory", lang) },
    { to: "/phones", icon: Smartphone, label: t("phones", lang) },
    { to: "/cashbook", icon: BookOpen, label: t("cashbook", lang) },
    { to: "/customers", icon: Users, label: t("customers", lang) },
    ...(isOwner
      ? [
          { to: "/analytics", icon: BarChart3, label: t("analytics", lang) },
          { to: "/sales", icon: ShoppingBag, label: t("sales", lang) },
          { to: "/team", icon: UserCheck, label: t("team", lang) },
        ]
      : []),
    { to: "/settings", icon: Settings, label: t("settings", lang) },
  ];

  return (
    <header className="sticky top-0 z-30 w-full bg-[#EAE3FF]/95 backdrop-blur-md safe-area-pt">
      <div className="max-w-2xl mx-auto flex items-center justify-between px-4 h-16 relative" ref={menuRef}>
        <div className="flex items-center gap-3 min-w-0">
          {isDashboard ? (
            <Link
              to="/settings"
              onPointerEnter={() => prefetchRoute("/settings")}
              className="w-10 h-10 rounded-full bg-[#1F124C] text-white flex items-center justify-center font-display font-bold text-sm shadow-sm shrink-0 border-2 border-white hover:scale-105 active:scale-95 transition-transform"
              title={t("settings", lang)}
            >
              {initials}
            </Link>
          ) : (
            <button
              onClick={handleBack}
              aria-label="Go back"
              className="w-10 h-10 rounded-full bg-white text-[#1F124C] flex items-center justify-center shadow-sm border border-[#E5DDFB] hover:bg-[#F4F0FF] active:scale-90 transition-all shrink-0"
            >
              <ChevronLeft size={20} className="rtl:rotate-180" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="font-display font-extrabold text-base text-[#1F124C] leading-tight truncate">
              {title || shopSettings.shopName}
            </h1>
            <p className="text-[#7B7296] text-[11px] font-medium truncate">
              {shopSettings.shopName && title && title !== shopSettings.shopName
                ? shopSettings.shopName
                : t("appName", lang)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!user && (
            <button
              onClick={openLoginModal}
              className="h-9 px-3 rounded-full bg-[#1F124C] text-white flex items-center gap-1.5 text-xs font-display font-bold shadow-sm hover:bg-[#311F73] active:scale-95 transition-all"
            >
              <LogIn size={13} />
              <span>{t("login", lang)}</span>
            </button>
          )}
          <button
            onClick={toggleLang}
            title="Toggle Language"
            className="h-9 px-3 rounded-full bg-white text-[#1F124C] flex items-center gap-1.5 text-xs font-bold shadow-sm border border-[#E5DDFB] hover:bg-[#F4F0FF] active:scale-95 transition-all"
          >
            <Globe size={15} className="text-[#6342D8]" />
            <span>{LANGUAGES.find((l) => l.code === lang)?.short || "EN"}</span>
          </button>

          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Quick navigation menu"
            aria-expanded={menuOpen}
            className={`w-9 h-9 rounded-full flex items-center justify-center shadow-sm border transition-all active:scale-90 ${
              menuOpen
                ? "bg-[#1F124C] text-white border-[#1F124C]"
                : "bg-white text-[#1F124C] border-[#E5DDFB] hover:bg-[#F4F0FF]"
            }`}
          >
            {menuOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>

        {/* Screen-3 inspired floating Quick Navigation Menu */}
        {menuOpen && (
          <div className="absolute end-4 top-16 w-72 bg-white rounded-[1.75rem] shadow-[0_20px_50px_-12px_rgba(31,18,76,0.35)] border border-[#E5DDFB] p-3.5 z-50 animate-pop-in">
            <div className="flex items-center justify-between px-1.5 pb-2.5 mb-2.5 border-b border-[#F0ECFC]">
              <div className="min-w-0">
                <p className="font-display font-extrabold text-xs text-[#1F124C] truncate">
                  {user ? (userProfile?.name || t("user", lang)) : t("guest", lang)}
                </p>
                <p className="text-[10px] text-[#7B7296] uppercase font-bold tracking-wider">
                  {user ? tl(userProfile?.role || "staff", lang) : t("loginRequired", lang)}
                </p>
              </div>
              {user ? (
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 text-[11px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 rounded-full transition-colors"
                >
                  <LogOut size={12} /> {t("logout", lang)}
                </button>
              ) : (
                <button
                  onClick={() => { setMenuOpen(false); openLoginModal(); }}
                  className="flex items-center gap-1 text-[11px] font-bold text-white bg-[#1F124C] hover:bg-[#311F73] px-2.5 py-1.5 rounded-full transition-colors"
                >
                  <LogIn size={12} /> {t("login", lang)}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {quickNavItems.map(({ to, icon: Icon, label }) => {
                const active = location.pathname === to;
                return (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setMenuOpen(false)}
                    onPointerEnter={() => prefetchRoute(to)}
                    onTouchStart={() => prefetchRoute(to)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-2xl text-xs font-display font-bold transition-all active:scale-95 ${
                      active
                        ? "bg-[#1F124C] text-white shadow-xs"
                        : "bg-[#F4F0FF] text-[#1F124C] hover:bg-[#EAE3FF]"
                    }`}
                  >
                    <Icon size={14} className={active ? "text-[#CBB9FC]" : "text-[#6342D8]"} />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
