import { useState, useEffect } from "react";
import Navbar from "../components/landing/Navbar";
import { Sparkles } from "lucide-react";

const REPO_API = "https://api.github.com/repos/creatorboss-design/dukaan-manager/releases/latest";
const RELEASE_BASE = "https://github.com/creatorboss-design/dukaan-manager/releases/latest/download";

const FALLBACK_DOWNLOADS = [
  {
    key: "windows",
    label: "Windows",
    icon: "💻",
    ext: ".exe",
    url: `${RELEASE_BASE}/Dukaan.Manager-1.1.6.Setup.exe`,
    note: "Windows 10 & above · 64-bit",
    badge: "Free",
  },
  {
    key: "linux",
    label: "Linux",
    icon: "🐧",
    ext: ".deb",
    url: `${RELEASE_BASE}/dukaan-manager_1.1.6_amd64.deb`,
    note: "Ubuntu, Debian & derivatives",
    badge: "Free",
  },
  {
    key: "android",
    label: "Android",
    icon: "🤖",
    ext: ".apk",
    url: `${RELEASE_BASE}/dukaan-manager.apk`,
    note: "Android 8.0 & above",
    badge: "Free",
  },
];

export default function Download() {
  const [copied, setCopied] = useState(false);
  const [downloads, setDownloads] = useState(FALLBACK_DOWNLOADS);
  const [latestTag, setLatestTag] = useState("v1.1.6");

  useEffect(() => {
    let active = true;
    fetch(REPO_API)
      .then((res) => (res.ok ? res.json() : null))
      .then((release) => {
        if (!active || !release?.assets?.length) return;
        if (release.tag_name) setLatestTag(release.tag_name);
        setDownloads((prev) =>
          prev.map((item) => {
            const match = release.assets.find((a) =>
              a.name?.toLowerCase().endsWith(item.ext)
            );
            return match?.browser_download_url
              ? { ...item, url: match.browser_download_url }
              : item;
          })
        );
      })
      .catch(() => {
        // Keep fallback URLs if offline or rate-limited
      });
    return () => {
      active = false;
    };
  }, []);

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-dvh bg-violet-hero flex flex-col">
      <Navbar />

      <div className="text-center pt-14 pb-10 px-6">
        <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md text-white text-xs font-semibold rounded-full px-4 py-1.5 mb-5 border border-white/25">
          <Sparkles size={13} />
          <span>Native desktop & mobile app ({latestTag}) — fast & offline-ready</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white mb-3 tracking-tight">
          Download Dukaan Manager
        </h1>
        <p className="text-white/80 max-w-md mx-auto text-sm sm:text-base leading-relaxed">
          Run your shop smoothly across Windows, Linux, and Android. Syncs automatically when connected.
        </p>
      </div>

      <div className="flex-1 bg-white rounded-t-[2.25rem] px-4 pt-10 pb-14 shadow-2xl">
        <div className="max-w-4xl mx-auto">
          <div className="grid sm:grid-cols-3 gap-4">
            {downloads.map((d) => (
              <div
                key={d.key}
                className="group bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-6 text-center hover:shadow-lg hover:-translate-y-0.5 transition-all"
              >
                <div className="w-16 h-16 rounded-2xl bg-white shadow-xs flex items-center justify-center text-4xl mx-auto mb-4">
                  {d.icon}
                </div>
                <div className="flex items-center justify-center gap-2 mb-1">
                  <h3 className="font-display text-[#1F124C] font-extrabold text-lg">{d.label}</h3>
                  <span className="bg-[#CBB9FC] text-[#1F124C] text-[10px] font-bold rounded-full px-2.5 py-0.5">
                    {d.badge}
                  </span>
                </div>
                <p className="text-[#7B7296] text-xs mb-5">{d.note}</p>
                <a
                  id={`download-${d.key}`}
                  href={d.url}
                  className="block bg-[#1F124C] text-white rounded-full py-3 font-display font-bold text-sm hover:bg-[#311F73] active:scale-95 transition-all shadow-md"
                >
                  Download {d.ext.toUpperCase()}
                </a>
              </div>
            ))}
          </div>

          <div className="mt-6 bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 items-start max-w-2xl mx-auto">
            <span className="text-amber-600 text-base shrink-0">⚠</span>
            <p className="text-amber-900 text-xs leading-relaxed">
              <strong>Windows users:</strong> Windows SmartScreen may show
              &quot;Windows protected your PC&quot; on first run — this is normal for new apps.
              Click <em>More info</em> → <em>Run anyway</em> to install.
            </p>
          </div>

          <div className="mt-5 flex items-center justify-center gap-2 max-w-sm mx-auto">
            <div className="flex-1 bg-[#F4F0FF] border border-[#E5DDFB] rounded-full px-4 py-2.5 text-xs text-[#7B7296] font-mono truncate">
              {typeof window !== "undefined" ? window.location.host + "/download" : ""}
            </div>
            <button
              onClick={copyLink}
              className="bg-[#CBB9FC] hover:bg-[#BCA5FA] text-[#1F124C] text-xs font-display font-bold rounded-full px-4 py-2.5 transition-colors shrink-0"
            >
              {copied ? "✓ Copied" : "Copy link"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
