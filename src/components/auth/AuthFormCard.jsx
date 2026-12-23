import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useApp } from "../../contexts/AppContext";
import { t } from "../../utils/translations";
import BigButton from "../shared/BigButton";
import Input from "../shared/Input";
import { Wrench, Store, Users, ArrowLeft } from "lucide-react";

/**
 * Shared authentication flow (login, role selection, owner/staff signup, password reset).
 * Used both on the full Login page and inside the in-app LoginModal popup.
 */
export default function AuthFormCard({
  onSuccess,
  mode: controlledMode,
  onModeChange,
  compact = false,
}) {
  const { login, registerOwner, registerStaff, resetPassword } = useAuth();
  const { lang } = useApp();

  const [internalMode, setInternalMode] = useState("login");
  const mode = controlledMode ?? internalMode;
  const setMode = (next) => {
    if (onModeChange) onModeChange(next);
    else setInternalMode(next);
  };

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
      onSuccess?.();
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
      <div>
        <button
          type="button"
          onClick={() => setMode("login")}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7B7296] mb-5 hover:text-[#1F124C] transition-colors bg-[#F4F0FF] px-3 py-1.5 rounded-full"
        >
          <ArrowLeft size={14} className="rtl:rotate-180" /> {t("backToLogin", lang)}
        </button>

        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#1F124C] mb-1">
          {t("createAccount", lang)}
        </h2>
        <p className="text-sm text-[#7B7296] mb-5">{t("chooseRoleDesc", lang)}</p>

        <button
          type="button"
          onClick={() => setMode("owner")}
          className="w-full bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4 sm:p-5 mb-3 hover:border-[#6342D8] hover:shadow-md transition-all text-left flex items-start gap-3.5 group active:scale-[0.99]"
        >
          <div className="bg-[#1F124C] text-white p-3 rounded-2xl shrink-0 shadow-sm group-hover:bg-[#6342D8] transition-colors">
            <Store size={20} />
          </div>
          <div>
            <h3 className="font-display font-bold text-[#1F124C] text-base">{t("shopOwner", lang)}</h3>
            <p className="text-xs text-[#7B7296] mt-1 leading-relaxed">{t("shopOwnerDesc", lang)}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMode("staff")}
          className="w-full bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4 sm:p-5 hover:border-[#6342D8] hover:shadow-md transition-all text-left flex items-start gap-3.5 group active:scale-[0.99]"
        >
          <div className="bg-[#CBB9FC] text-[#1F124C] p-3 rounded-2xl shrink-0 shadow-sm group-hover:bg-[#6342D8] group-hover:text-white transition-colors">
            <Users size={20} />
          </div>
          <div>
            <h3 className="font-display font-bold text-[#1F124C] text-base">{t("staffMember", lang)}</h3>
            <p className="text-xs text-[#7B7296] mt-1 leading-relaxed">{t("staffMemberDesc", lang)}</p>
          </div>
        </button>
      </div>
    );
  }

  if (mode === "forgot") {
    return (
      <div>
        <button
          type="button"
          onClick={() => { setMode("login"); setResetSent(false); setError(""); }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7B7296] mb-5 hover:text-[#1F124C] transition-colors bg-[#F4F0FF] px-3 py-1.5 rounded-full"
        >
          <ArrowLeft size={14} className="rtl:rotate-180" /> {t("backToLogin", lang)}
        </button>

        <div className="text-center mb-5">
          <div className="w-12 h-12 bg-violet-hero rounded-2xl mx-auto flex items-center justify-center shadow-lg mb-3">
            <Wrench size={22} className="text-white" />
          </div>
          <h2 className="font-display text-xl font-extrabold text-[#1F124C]">{t("resetPassword", lang)}</h2>
          <p className="text-[#7B7296] text-xs mt-1">{t("resetPassDesc", lang)}</p>
        </div>

        {resetSent ? (
          <div className="text-center">
            <p className="text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs font-medium mb-4 leading-relaxed">
              If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.
            </p>
            <button
              type="button"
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
    );
  }

  return (
    <div>
      {compact && (
        <div className="mb-4">
          {mode !== "login" ? (
            <button
              type="button"
              onClick={() => { setMode("select"); setError(""); }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7B7296] mb-3 hover:text-[#1F124C] transition-colors bg-[#F4F0FF] px-3 py-1.5 rounded-full"
            >
              <ArrowLeft size={14} className="rtl:rotate-180" /> {t("back", lang)}
            </button>
          ) : (
            <p className="text-xs text-[#5E547D] bg-[#F4F0FF] border border-[#E5DDFB] rounded-2xl px-3.5 py-2.5 font-medium">
              {t("loginToSave", lang)}
            </p>
          )}
        </div>
      )}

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
        <div className="mt-5 pt-4 border-t border-[#F0ECFC] text-center">
          <p className="text-[#7B7296] text-xs">{t("noAccount", lang)}</p>
          <button
            type="button"
            onClick={() => { setMode("select"); setError(""); }}
            className="mt-2 w-full py-3 rounded-full bg-[#F4F0FF] text-[#1F124C] font-display font-bold text-sm hover:bg-[#EAE3FF] transition-colors"
          >
            {t("createFreeAccount", lang)}
          </button>
        </div>
      )}
    </div>
  );
}
