import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useApp } from "../contexts/AppContext";
import { t, LANGUAGES } from "../utils/translations";
import BigButton from "../components/shared/BigButton";
import Input from "../components/shared/Input";
import { Wrench, Store, Users, ArrowLeft, Sparkles, Globe } from "lucide-react";

export default function Login() {
  const { login, registerOwner, registerStaff, resetPassword } = useAuth();
  const { lang, toggleLang } = useApp();
  const nav = useNavigate();

  // mode can be "login", "select", "owner", "staff", or "forgot"
  const [mode, setMode] = useState("login");

  const [form, setForm] = useState({
    email: "",
    password: "",
    name: "",
    shopName: "",
    shopId: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "owner") {
        await registerOwner(form.email, form.password, form.name, form.shopName);
      } else if (mode === "staff") {
        await registerStaff(form.email, form.password, form.name, form.shopId);
      } else {
        await login(form.email, form.password);
      }
      nav("/dashboard");
    } catch (err) {
      if (err.code === "auth/email-already-in-use") {
        setError("This email is already registered.");
      } else if (err.code === "auth/invalid-credential") {
        setError("Incorrect email or password.");
      } else {
        setError(err.message);
      }
    }
    setLoading(false);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await resetPassword(form.email);
      setResetSent(true);
    } catch (err) {
      if (err.code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else {
        setResetSent(true);
      }
    }
    setLoading(false);
  };

  if (mode === "select") {
    return (
      <div className="min-h-screen bg-[#EAE3FF] flex flex-col items-center justify-center p-5">
        <div className="w-full max-w-sm bg-white rounded-[2rem] shadow-xl p-7 border border-[#E5DDFB]">
          <button
            onClick={() => setMode("login")}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7B7296] mb-6 hover:text-[#1F124C] transition-colors bg-[#F4F0FF] px-3 py-1.5 rounded-full"
          >
            <ArrowLeft size={14} className="rtl:rotate-180" /> {t("backToLogin", lang)}
          </button>

          <h2 className="font-display text-2xl font-extrabold text-[#1F124C] mb-1">{t("createAccount", lang)}</h2>
          <p className="text-sm text-[#7B7296] mb-6">{t("chooseRoleDesc", lang)}</p>

          <button
            onClick={() => setMode("owner")}
            className="w-full bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-5 mb-3.5 hover:border-[#6342D8] hover:shadow-md transition-all text-left flex items-start gap-4 group active:scale-[0.99]"
          >
            <div className="bg-[#1F124C] text-white p-3 rounded-2xl shrink-0 shadow-sm group-hover:bg-[#6342D8] transition-colors">
              <Store size={22} />
            </div>
            <div>
              <h3 className="font-display font-bold text-[#1F124C] text-base">{t("shopOwner", lang)}</h3>
              <p className="text-xs text-[#7B7296] mt-1 leading-relaxed">
                {t("shopOwnerDesc", lang)}
              </p>
            </div>
          </button>

          <button
            onClick={() => setMode("staff")}
            className="w-full bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-5 hover:border-[#6342D8] hover:shadow-md transition-all text-left flex items-start gap-4 group active:scale-[0.99]"
          >
            <div className="bg-[#CBB9FC] text-[#1F124C] p-3 rounded-2xl shrink-0 shadow-sm group-hover:bg-[#6342D8] group-hover:text-white transition-colors">
              <Users size={22} />
            </div>
            <div>
              <h3 className="font-display font-bold text-[#1F124C] text-base">{t("staffMember", lang)}</h3>
              <p className="text-xs text-[#7B7296] mt-1 leading-relaxed">
                {t("staffMemberDesc", lang)}
              </p>
            </div>
          </button>
        </div>
      </div>
    );
  }

  if (mode === "forgot") {
    return (
      <div className="min-h-screen bg-[#EAE3FF] flex flex-col items-center justify-center p-5">
        <div className="w-full max-w-sm bg-white rounded-[2rem] shadow-xl p-7 border border-[#E5DDFB]">
          <button
            onClick={() => { setMode("login"); setResetSent(false); setError(""); }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7B7296] mb-6 hover:text-[#1F124C] transition-colors bg-[#F4F0FF] px-3 py-1.5 rounded-full"
          >
            <ArrowLeft size={14} className="rtl:rotate-180" /> {t("backToLogin", lang)}
          </button>

          <div className="text-center mb-6">
            <div className="w-14 h-14 bg-violet-hero rounded-2xl mx-auto flex items-center justify-center shadow-lg mb-4">
              <Wrench size={26} className="text-white" />
            </div>
            <h1 className="font-display text-2xl font-extrabold text-[#1F124C]">{t("resetPassword", lang)}</h1>
            <p className="text-[#7B7296] text-xs mt-1">{t("resetPassDesc", lang)}</p>
          </div>

          {resetSent ? (
            <div className="text-center">
              <p className="text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs font-medium mb-4 leading-relaxed">
                If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.
              </p>
              <button
                onClick={() => { setMode("login"); setResetSent(false); }}
                className="text-[#6342D8] font-bold text-sm hover:underline"
              >
                {t("backToLogin", lang)}
              </button>
            </div>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-3">
              <Input label={t("emailAddress", lang)} type="email" value={form.email} onChange={set("email")} placeholder="you@example.com" required />
              {error && <p className="text-rose-600 text-xs bg-rose-50 border border-rose-200 p-3 rounded-2xl font-medium">{error}</p>}
              <BigButton type="submit" disabled={loading} className="mt-2">
                {loading ? t("sending", lang) : t("sendResetLink", lang)}
              </BigButton>
            </form>
          )}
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
        <form onSubmit={handleSubmit} className="space-y-3">
          {mode !== "login" && (
            <Input label={t("yourName", lang)} value={form.name} onChange={set("name")} placeholder={t("yourName", lang)} required />
          )}

          {mode === "owner" && (
            <Input label={t("shopName", lang)} value={form.shopName} onChange={set("shopName")} placeholder="e.g. Rahul Mobile Repair" required />
          )}

          {mode === "staff" && (
            <Input
              label={t("shopCode", lang)}
              value={form.shopId}
              onChange={set("shopId")}
              placeholder="e.g. A1B2C3"
              required
              className="uppercase tracking-widest font-bold"
            />
          )}

          <Input label={t("emailAddress", lang)} type="email" value={form.email} onChange={set("email")} placeholder="you@example.com" required />
          <Input label={t("password", lang)} type="password" value={form.password} onChange={set("password")} placeholder="••••••••" required />

          {mode === "login" && (
            <div className="flex justify-end -mt-1 pb-1">
              <button
                type="button"
                onClick={() => { setMode("forgot"); setError(""); }}
                className="text-xs font-semibold text-[#6342D8] hover:underline"
              >
                {t("forgotPassword", lang)}
              </button>
            </div>
          )}

          {error && (
            <p className="text-rose-600 text-xs bg-rose-50 border border-rose-200 p-3 rounded-2xl font-medium">
              {error}
            </p>
          )}

          <BigButton type="submit" disabled={loading} className="mt-2">
            {loading ? t("pleaseWait", lang) : mode === "login" ? t("loginToShop", lang) : t("createAccount", lang)}
          </BigButton>
        </form>

        {mode === "login" && (
          <div className="mt-6 pt-5 border-t border-[#F0ECFC] text-center">
            <p className="text-[#7B7296] text-xs">{t("noAccount", lang)}</p>
            <button
              onClick={() => setMode("select")}
              className="mt-2 w-full py-3 rounded-full bg-[#F4F0FF] text-[#1F124C] font-display font-bold text-sm hover:bg-[#EAE3FF] transition-colors"
            >
              {t("createFreeAccount", lang)}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
