import { useState } from "react";
import { db } from "../firebase/config";
import { doc, setDoc } from "firebase/firestore";
import { useAuth } from "../contexts/AuthContext";
import { useApp } from "../contexts/AppContext";
import { t } from "../utils/translations";
import { generateUniqueShopCode } from "../utils/shopCode";
import { KeyRound, Store, Link2 } from "lucide-react";

export default function AccountRecovery() {
  const { user, logout } = useAuth();
  const { lang } = useApp();
  const [mode, setMode] = useState("choice"); // "choice" | "recover" | "newShop"
  const [shopCode, setShopCode] = useState("");
  const [shopName, setShopName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleRecover = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const id = shopCode.trim().toUpperCase();
    if (!id || id.length < 4) {
      setError("Please enter a valid shop code.");
      setLoading(false);
      return;
    }

    const baseProfile = {
      name: user.displayName || user.email.split("@")[0],
      email: user.email,
      shopId: id,
    };

    try {
      await setDoc(doc(db, "users", user.uid), { ...baseProfile, role: "owner" });
      setSuccess("✅ Account recovered as owner! Loading your shop...");
    } catch (err) {
      if (err.code === "permission-denied") {
        try {
          await setDoc(doc(db, "users", user.uid), { ...baseProfile, role: "pending" });
          setSuccess("📨 Request sent — waiting for the shop owner to approve you.");
        } catch (innerErr) {
          setError(`Failed: ${innerErr.message}`);
        }
      } else {
        setError(`Failed: ${err.message}`);
      }
    }
    setLoading(false);
  };

  const handleNewShop = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const name = shopName.trim();
    if (!name) {
      setError("Please enter a shop name.");
      setLoading(false);
      return;
    }

    try {
      const newShopId = await generateUniqueShopCode();
      await setDoc(doc(db, "shops", newShopId), {
        name,
        ownerId: user.uid,
        createdAt: new Date(),
      });
      await setDoc(doc(db, "users", user.uid), {
        name: user.displayName || user.email.split("@")[0],
        email: user.email,
        role: "owner",
        shopId: newShopId,
      });
      setSuccess(`✅ New shop created! Your shop code is: ${newShopId}`);
    } catch (err) {
      setError(`Failed: ${err.message}`);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-violet-hero flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-sm bg-white rounded-[2rem] shadow-2xl p-7 border border-white/60">
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-[#F4F0FF] text-[#6342D8] flex items-center justify-center mx-auto mb-3">
            <Link2 size={26} />
          </div>
          <h1 className="font-display text-xl font-extrabold text-[#1F124C]">{t("accountNotLinked", lang)}</h1>
          <p className="text-xs text-[#7B7296] mt-1">
            {t("loggedInAs", lang)} <span className="font-semibold text-[#1F124C]">{user?.email}</span>
          </p>
          <p className="text-xs text-[#A399C2] mt-1">
            {t("notLinkedDesc", lang)}
          </p>
        </div>

        {success ? (
          <div className="text-center">
            <p className="text-emerald-800 font-semibold text-sm bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
              {success}
            </p>
            <p className="text-xs text-[#7B7296] mt-3">Updating automatically…</p>
          </div>
        ) : mode === "choice" ? (
          <div className="space-y-3">
            <button
              onClick={() => setMode("recover")}
              className="w-full bg-[#1F124C] text-white rounded-full py-3.5 px-5 font-display font-bold text-sm shadow-md active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <KeyRound size={16} /> {t("iHaveShopCode", lang)}
            </button>
            <button
              onClick={() => setMode("newShop")}
              className="w-full bg-[#CBB9FC] text-[#1F124C] rounded-full py-3.5 px-5 font-display font-bold text-sm active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <Store size={16} /> {t("createNewShop", lang)}
            </button>
            <button
              onClick={logout}
              className="w-full text-[#7B7296] text-xs font-semibold py-2 hover:text-rose-600 transition-colors"
            >
              {t("signOut", lang)}
            </button>
          </div>
        ) : mode === "recover" ? (
          <form onSubmit={handleRecover} className="space-y-4">
            <p className="text-xs text-[#7B7296] text-center">
              {t("enterShopCodeMsg", lang)}
            </p>
            <input
              className="w-full bg-[#F8F6FF] border border-[#E5DDFB] rounded-2xl px-4 py-3.5 text-center text-xl font-mono font-bold tracking-widest text-[#1F124C] uppercase focus:outline-none focus:ring-2 focus:ring-[#6342D8]/30"
              placeholder={t("shopCode", lang)}
              value={shopCode}
              onChange={(e) => setShopCode(e.target.value.toUpperCase())}
              maxLength={6}
            />
            {error && <p className="text-rose-600 text-xs text-center font-medium">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1F124C] text-white rounded-full py-3.5 font-display font-bold text-sm disabled:opacity-50"
            >
              {loading ? t("recovering", lang) : t("recoverAccount", lang)}
            </button>
            <button
              type="button"
              onClick={() => { setMode("choice"); setError(""); }}
              className="w-full text-[#7B7296] text-xs font-semibold py-1"
            >
              ← {t("back", lang)}
            </button>
          </form>
        ) : (
          <form onSubmit={handleNewShop} className="space-y-4">
            <p className="text-xs text-[#7B7296] text-center">
              {t("createShopDesc", lang)}
            </p>
            <input
              className="w-full bg-[#F8F6FF] border border-[#E5DDFB] rounded-2xl px-4 py-3.5 text-sm text-[#1F124C] focus:outline-none focus:ring-2 focus:ring-[#6342D8]/30"
              placeholder={t("shopName", lang)}
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
            />
            {error && <p className="text-rose-600 text-xs text-center font-medium">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1F124C] text-white rounded-full py-3.5 font-display font-bold text-sm disabled:opacity-50"
            >
              {loading ? t("creating", lang) : t("createNewShop", lang)}
            </button>
            <button
              type="button"
              onClick={() => { setMode("choice"); setError(""); }}
              className="w-full text-[#7B7296] text-xs font-semibold py-1"
            >
              ← {t("back", lang)}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
