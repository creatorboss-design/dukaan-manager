import { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useApp } from "../../contexts/AppContext";
import { t } from "../../utils/translations";
import Modal from "./Modal";
import AuthFormCard from "../auth/AuthFormCard";

/**
 * Global Login / Sign-up popup triggered before a guest saves data or taps Login.
 */
export default function LoginModal() {
  const { loginModalOpen, closeLoginModal } = useAuth();
  const { lang } = useApp();
  const [mode, setMode] = useState("login");

  const handleClose = () => {
    setMode("login");
    closeLoginModal();
  };

  const title =
    mode === "select" || mode === "owner" || mode === "staff"
      ? t("createAccount", lang)
      : mode === "forgot"
      ? t("resetPassword", lang)
      : t("loginRequired", lang);

  return (
    <Modal open={loginModalOpen} onClose={handleClose} title={title} zClass="z-[120]">
      <AuthFormCard
        compact
        mode={mode}
        onModeChange={setMode}
        onSuccess={handleClose}
      />
    </Modal>
  );
}
