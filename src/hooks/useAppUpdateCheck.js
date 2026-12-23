import { useState, useEffect } from "react";
import { doc, getDoc } from "firebase/firestore";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { db } from "../firebase/config";

// Keep this in sync with the "version" in package.json.
const WEB_VERSION = "1.1.7";

/**
 * Returns true if `latest` is strictly newer than `current` (e.g. "1.1.2" > "1.1.1").
 */
function isNewerVersion(latest, current) {
  if (!latest || !current) return false;
  const a = String(latest).replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const b = String(current).replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const x = a[i] || 0;
    const y = b[i] || 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}

function isElectronApp() {
  return (
    typeof window !== "undefined" &&
    (Boolean(window.electronAPI) ||
      (typeof navigator !== "undefined" && navigator.userAgent.includes("Electron")))
  );
}

/**
 * Checks Firestore's app_config/latest_release document.
 *
 * Android:
 *   Compares latest.versionCode with the installed Android versionCode.
 *
 * Website:
 *   Compares latest.versionName with the current website version.
 *
 * Electron:
 *   Update checking remains disabled for now.
 */
export function useAppUpdateCheck() {
  const isElectron = isElectronApp();
  const [state, setState] = useState({
    checking: !isElectron,
    updateAvailable: false,
    latest: null,
    currentVersionName: null,
  });

  useEffect(() => {
    // Keep Electron out of the update system for now.
    if (isElectron) return;

    (async () => {
      try {
        const snap = await getDoc(doc(db, "app_config", "latest_release"));

        if (!snap.exists()) {
          setState({
            checking: false,
            updateAvailable: false,
            latest: null,
            currentVersionName: Capacitor.isNativePlatform() ? null : WEB_VERSION,
          });
          return;
        }

        const latest = snap.data();

        // Android
        if (Capacitor.isNativePlatform()) {
          const info = await CapacitorApp.getInfo();
          const currentVersionCode = Number(info.build);
          const updateAvailable = Number(latest.versionCode) > currentVersionCode;

          setState({
            checking: false,
            updateAvailable,
            latest,
            currentVersionName: info.version,
          });
          return;
        }

        // Website
        const updateAvailable = isNewerVersion(latest.versionName, WEB_VERSION);

        setState({
          checking: false,
          updateAvailable,
          latest,
          currentVersionName: WEB_VERSION,
        });
      } catch (err) {
        // An update check should never prevent normal app use.
        console.error("Update check failed:", err);
        setState((s) => ({
          ...s,
          checking: false,
        }));
      }
    })();
  }, [isElectron]);

  return state;
}
