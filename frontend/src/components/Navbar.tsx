import { Link, NavLink } from "react-router-dom";
import { Plane, Ticket, ShieldCheck, LogIn, Menu, X } from "lucide-react";
import { useState } from "react";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
    isActive
      ? "bg-sky-50 text-sky-700"
      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
  }`;

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-sm group-hover:bg-sky-700 transition-colors">
            <Plane className="w-5 h-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              SkyBound
            </span>
            <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-100 text-sky-700">
              Airways
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/" end className={navLinkClass}>
            <Plane className="w-4 h-4" />
            Search Flights
          </NavLink>
          <NavLink to="/trips" className={navLinkClass}>
            <Ticket className="w-4 h-4" />
            My Trips
          </NavLink>
          <NavLink to="/admin" className={navLinkClass}>
            <ShieldCheck className="w-4 h-4" />
            Operations
          </NavLink>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Sign In
          </Link>
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <NavLink
            to="/"
            end
            className={navLinkClass}
            onClick={() => setMobileOpen(false)}
          >
            <Plane className="w-4 h-4" />
            Search Flights
          </NavLink>
          <NavLink
            to="/trips"
            className={navLinkClass}
            onClick={() => setMobileOpen(false)}
          >
            <Ticket className="w-4 h-4" />
            My Trips
          </NavLink>
          <NavLink
            to="/admin"
            className={navLinkClass}
            onClick={() => setMobileOpen(false)}
          >
            <ShieldCheck className="w-4 h-4" />
            Operations
          </NavLink>
          <Link
            to="/login"
            onClick={() => setMobileOpen(false)}
            className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium"
          >
            <LogIn className="w-4 h-4" />
            Sign In
          </Link>
        </div>
      )}
    </header>
  );
}
