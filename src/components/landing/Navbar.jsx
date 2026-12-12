import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#screenshots", label: "Screenshots" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-30 bg-[#1F124C]/90 backdrop-blur-md border-b border-white/10 font-body">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-white font-display font-extrabold text-lg shrink-0 hover:opacity-90 transition-opacity"
        >
          <span className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center text-lg">🔧</span>
          <span className="tracking-tight">Dukaan Manager</span>
        </Link>

        <div className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              className="text-[#D4C9FA] hover:text-white text-sm font-medium transition-colors"
            >
              {label}
            </a>
          ))}

          <div className="h-4 w-px bg-white/20" />

          <Link
            to="/login"
            className="text-white text-sm font-semibold hover:text-[#CBB9FC] transition-colors"
          >
            Login
          </Link>

          <Link
            to="/download"
            id="navbar-download-btn"
            className="bg-[#CBB9FC] text-[#1F124C] rounded-full px-5 py-2 text-sm font-display font-bold shadow-md hover:bg-white active:scale-95 transition-all"
          >
            ⬇ Download
          </Link>
        </div>

        <button
          id="navbar-hamburger"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden text-white p-1.5 rounded-full hover:bg-white/10 transition-colors"
          aria-label="Toggle menu"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="md:hidden bg-[#1F124C] border-t border-white/10 px-4 py-4 flex flex-col gap-1.5">
          {NAV_LINKS.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="text-[#D4C9FA] hover:text-white text-sm font-medium py-2 px-3 rounded-xl hover:bg-white/5 transition-colors"
            >
              {label}
            </a>
          ))}
          <div className="my-1 h-px bg-white/10" />
          <Link
            to="/login"
            onClick={() => setOpen(false)}
            className="text-white text-sm font-semibold py-2 px-3 rounded-xl hover:bg-white/5 transition-colors"
          >
            Login
          </Link>
          <Link
            to="/download"
            onClick={() => setOpen(false)}
            className="bg-[#CBB9FC] text-[#1F124C] rounded-full py-3 text-sm font-display font-bold text-center mt-1 hover:bg-white active:scale-95 transition-all"
          >
            ⬇ Download
          </Link>
        </div>
      )}
    </nav>
  );
}
