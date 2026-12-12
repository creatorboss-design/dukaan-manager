import { useAuth } from "../contexts/AuthContext";
import { Clock } from "lucide-react";

export default function PendingApproval() {
  const { logout } = useAuth();

  return (
    <div className="min-h-screen bg-violet-hero flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm bg-white rounded-[2rem] shadow-2xl p-8 text-center border border-white/50">
        <div className="w-16 h-16 rounded-3xl bg-[#F4F0FF] text-[#6342D8] flex items-center justify-center mx-auto mb-5">
          <Clock size={30} />
        </div>
        <h1 className="font-display text-2xl font-extrabold text-[#1F124C] mb-2">
          Pending Approval
        </h1>
        <p className="text-[#7B7296] text-sm mb-4 leading-relaxed">
          Your account has been created, and is waiting for your shop owner to approve access.
        </p>
        <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-2xl p-3.5 text-xs text-[#1F124C] font-medium mb-6">
          ✅ This screen updates <strong>automatically</strong> once approved — no refresh needed.
        </div>
        <button
          onClick={logout}
          className="w-full bg-[#1F124C] text-white rounded-full px-6 py-3.5 font-display font-bold text-sm shadow-lg active:scale-95 transition-all hover:bg-[#311F73]"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}
