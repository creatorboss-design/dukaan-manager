import { createContext, useContext, useEffect, useState } from "react";
import { db } from "../firebase/config";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { useAuth } from "./AuthContext";

const AppContext = createContext(null);
const VALID_LANGS = ["en", "hi", "ur"];

const DEFAULT_SHOP_SETTINGS = {
  shopName: "My Repair Shop",
  gst: "",
  branch: "Main",
  logo: "",
  warrantyDays: 30,
};

export function AppProvider({ children }) {
  const { userProfile } = useAuth();
  const shopId = userProfile?.shopId;

  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem("lang");
    return VALID_LANGS.includes(saved) ? saved : "en";
  });
  const [shopSettings, setShopSettings] = useState(DEFAULT_SHOP_SETTINGS);

  const setLanguage = (next) => {
    const resolved = VALID_LANGS.includes(next) ? next : "en";
    setLang(resolved);
    localStorage.setItem("lang", resolved);
  };

  const toggleLang = () => {
    const idx = VALID_LANGS.indexOf(lang);
    const next = VALID_LANGS[(idx + 1) % VALID_LANGS.length];
    setLanguage(next);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
  }, [lang]);

  const saveSettings = async (settings) => {
    if (!shopId) return { ok: false, error: "Shop ID missing" };
    try {
      const updateData = { ...settings, name: settings.shopName };
      await updateDoc(doc(db, "shops", shopId), updateData);
      setShopSettings((prev) => ({ ...prev, ...settings }));
      return { ok: true };
    } catch (err) {
      console.error("Failed to save settings:", err);
      return { ok: false, error: err.message };
    }
  };

  useEffect(() => {
    if (!shopId) return;

    getDoc(doc(db, "shops", shopId)).then((snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setShopSettings((prev) => ({
          ...prev,
          ...data,
          shopName: data.name || prev.shopName,
        }));
      }
    });
  }, [shopId]);

  const resolvedShopSettings = shopId ? shopSettings : DEFAULT_SHOP_SETTINGS;

  return (
    <AppContext.Provider value={{ lang, setLanguage, toggleLang, shopSettings: resolvedShopSettings, saveSettings }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
