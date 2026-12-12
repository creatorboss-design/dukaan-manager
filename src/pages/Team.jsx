import { useState, useEffect } from "react";
import { collection, query, onSnapshot, doc, updateDoc, where } from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { friendlyError } from "../utils/friendlyError";
import PageWrapper from "../components/layout/PageWrapper";
import Skeleton from "../components/shared/Skeleton";
import { Copy, Check, Users, UserCheck, UserMinus, ShieldAlert } from "lucide-react";

export default function Team() {
  const { user, userProfile, isOwner } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOwner || !userProfile?.shopId) return;
    const q = query(collection(db, "users"), where("shopId", "==", userProfile.shopId));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const data = [];
        snap.forEach((d) => data.push({ id: d.id, ...d.data() }));
        setUsers(data.sort((a, b) => (a.role === "owner" ? -1 : b.role === "owner" ? 1 : 0)));
        setLoading(false);
      },
      (err) => {
        console.error("Failed to fetch users", err);
        setLoading(false);
      }
    );
    return unsub;
  }, [isOwner, userProfile?.shopId]);

  const updateRole = async (userId, newRole) => {
    try {
      await updateDoc(doc(db, "users", userId), { role: newRole });
      setUsers(users.map((u) => (u.id === userId ? { ...u, role: newRole } : u)));
      showToast(
        newRole === "staff"
          ? "Team member approved"
          : newRole === "pending"
          ? "Access revoked"
          : "Role updated",
        "success"
      );
    } catch (err) {
      console.error("Failed to update role", err);
      showToast(friendlyError(err), "error");
    }
  };

  const copyShopCode = () => {
    navigator.clipboard.writeText(userProfile?.shopId || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOwner) {
    return (
      <PageWrapper title="Team">
        <div className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-8 text-center mt-4 text-sm text-[#7B7296]">
          Access Denied. Only Shop Owners can manage the team.
        </div>
      </PageWrapper>
    );
  }

  const pendingUsers = users.filter((u) => u.role === "pending");
  const activeUsers = users.filter((u) => u.role !== "pending");

  return (
    <PageWrapper title="Team Management">
      <div className="pt-2 space-y-5">
        {/* Shop Code Hero Card */}
        <div className="bg-violet-hero rounded-[1.75rem] p-6 text-white text-center shadow-lg">
          <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto mb-3 border border-white/25">
            <Users size={22} />
          </div>
          <h2 className="font-display text-lg font-extrabold">Invite Staff</h2>
          <p className="text-xs text-white/80 mt-1 mb-4">
            Share this Shop Code with your staff so they can join your team.
          </p>

          <div className="flex items-center justify-center gap-2 bg-white rounded-full px-4 py-2.5 max-w-xs mx-auto shadow-md">
            <span className="font-mono text-2xl font-extrabold tracking-widest text-[#1F124C] pl-2">
              {userProfile?.shopId}
            </span>
            <button
              onClick={copyShopCode}
              aria-label="Copy shop code"
              className="w-9 h-9 rounded-full bg-[#EAE3FF] text-[#1F124C] flex items-center justify-center hover:bg-[#CBB9FC] transition-colors shrink-0"
            >
              {copied ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
            </button>
          </div>
        </div>

        {/* Pending Approvals */}
        {pendingUsers.length > 0 && (
          <div>
            <h3 className="font-display text-sm font-extrabold text-[#1F124C] flex items-center gap-2 mb-3">
              <ShieldAlert size={16} className="text-amber-500" /> Pending Approvals
            </h3>
            <div className="space-y-2.5">
              {pendingUsers.map((u) => (
                <div
                  key={u.id}
                  className="bg-amber-50 border border-amber-200 rounded-3xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[#1F124C] truncate">{u.name}</p>
                    <p className="text-xs text-[#7B7296] truncate">{u.email}</p>
                  </div>
                  <button
                    onClick={() => updateRole(u.id, "staff")}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-full text-xs font-display font-bold hover:bg-emerald-700 shadow-sm shrink-0"
                  >
                    Approve
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active Team */}
        <div>
          <h3 className="font-display text-sm font-extrabold text-[#1F124C] flex items-center gap-2 mb-3">
            <UserCheck size={16} className="text-[#6342D8]" /> Active Team
          </h3>

          {loading ? (
            <Skeleton count={3} />
          ) : (
            <div className="space-y-2.5">
              {activeUsers.map((u) => (
                <div
                  key={u.id}
                  className="bg-[#F4F0FF] border border-[#E5DDFB] rounded-3xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-display font-bold text-[#1F124C] truncate">
                      {u.name}{" "}
                      {u.id === user?.uid && (
                        <span className="text-xs font-normal text-[#7B7296]">(You)</span>
                      )}
                    </p>
                    <p className="text-xs text-[#7B7296] truncate">{u.email}</p>
                    <span
                      className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        u.role === "owner"
                          ? "bg-[#1F124C] text-white"
                          : "bg-[#CBB9FC] text-[#1F124C]"
                      }`}
                    >
                      {u.role}
                    </span>
                  </div>
                  {u.id !== user?.uid && (
                    <button
                      onClick={() => updateRole(u.id, "pending")}
                      className="text-rose-500 bg-white border border-rose-200 p-2.5 hover:bg-rose-50 rounded-full transition-colors shrink-0"
                      title="Revoke Access"
                    >
                      <UserMinus size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
