import React from "react";
import { t } from "../../utils/translations";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const lang = localStorage.getItem("lang") || "en";
      return (
        <div className="min-h-screen bg-[#EAE3FF] flex flex-col items-center justify-center p-6 text-center">
          <div className="bg-white rounded-[2rem] p-8 max-w-sm w-full shadow-xl border border-[#E5DDFB]">
            <div className="w-16 h-16 rounded-2xl bg-[#F4F0FF] flex items-center justify-center text-3xl mx-auto mb-4">
              ⚠️
            </div>
            <p className="font-display font-extrabold text-lg mb-2 text-[#1F124C]">{t("somethingWrong", lang)}</p>
            <p className="text-[#7B7296] text-sm mb-6">
              An unexpected error occurred. Try reloading the app — your data is safe in the cloud.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full bg-[#1F124C] text-white rounded-full px-8 py-3.5 font-display font-bold text-sm shadow-lg active:scale-95 transition-all hover:bg-[#311F73]"
            >
              {t("reloadApp", lang)}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
