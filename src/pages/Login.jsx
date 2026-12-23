import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../contexts/AppContext";
import { t, LANGUAGES } from "../utils/translations";
import AuthFormCard from "../components/auth/AuthFormCard";
import { ArrowLeft, Sparkles, Globe } from "lucide-react";

export default function Login() {
  const nav = useNavigate();
  const { lang, toggleLang } = useApp();
  const [mode, setMode] = useState("login");

  if (mode === "select" || mode === "forgot") {
    return (
      <div className="min-h-screen bg-[#EAE3FF] flex flex-col items-center justify-center p-5">
        <div className="w-full max-w-sm bg-white rounded-[2rem] shadow-xl p-7 border border-[#E5DDFB]">
          <AuthFormCard mode={mode} onModeChange={setMode} onSuccess={() => nav("/dashboard")} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-violet-hero flex flex-col justify-between">
      {/* Screen-1 inspired top hero band */}
      <div className="px-6 pt-10 pb-8 max-w-md mx-auto w-full text-white">
        <div className="flex items-center justify-between gap-2 mb-6">
          {mode !== "login" ? (
            <button
              onClick={() => setMode("select")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 backdrop-blur-md border border-white/20 px-3.5 py-1.5 rounded-full hover:bg-white/25 transition-all"
            >
              <ArrowLeft size={14} className="rtl:rotate-180" /> {t("back", lang)}
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-md border border-white/25 rounded-full px-3.5 py-1.5 text-xs font-semibold">
              <span>{t("appName", lang)}</span>
              <Sparkles size={13} />
            </div>
          )}
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-md border border-white/25 rounded-full px-3 py-1.5 text-xs font-bold hover:bg-white/30 transition-all"
          >
            <Globe size={13} />
            <span>{LANGUAGES.find((l) => l.code === lang)?.short || "EN"}</span>
          </button>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
          {mode === "login"
            ? t("manageEveryRepair", lang)
            : mode === "owner"
            ? t("launchYourShop", lang)
            : t("joinYourTeam", lang)}
        </h1>
        <p className="text-white/80 text-sm mt-2">
          {mode === "login" ? t("signInDesc", lang) : t("setupDesc", lang)}
        </p>
      </div>

      {/* Crisp white curved bottom sheet */}
      <div className="bg-white rounded-t-[2.25rem] shadow-[0_-16px_45px_-12px_rgba(31,18,76,0.35)] px-6 pt-8 pb-10 w-full max-w-md mx-auto flex-1 sm:flex-none sm:mb-8 sm:rounded-[2.25rem]">
        <AuthFormCard mode={mode} onModeChange={setMode} onSuccess={() => nav("/dashboard")} />
      </div>
    </div>
  );
}
