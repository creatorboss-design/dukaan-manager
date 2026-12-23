import { Capacitor } from "@capacitor/core";

/**
 * Returns true when running inside the Electron desktop app (Windows/Linux/macOS).
 */
export function isElectronApp() {
  return (
    typeof window !== "undefined" &&
    (Boolean(window.electronAPI) ||
      (typeof navigator !== "undefined" && navigator.userAgent.includes("Electron")))
  );
}

/**
 * Returns true when running inside a downloadable app (Android Capacitor APK or
 * Electron desktop app), and false in a regular web browser.
 */
export function isDownloadableApp() {
  return Capacitor.isNativePlatform() || isElectronApp();
}
