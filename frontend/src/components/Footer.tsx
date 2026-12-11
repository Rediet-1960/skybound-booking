import { Plane } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
        <div className="flex items-center gap-2 font-medium text-slate-700">
          <Plane className="w-4 h-4 text-sky-600" />
          <span>SkyBound Flight Booking System</span>
        </div>
        <p>Built from scratch with React, TypeScript, Tailwind CSS &amp; TanStack Query.</p>
      </div>
    </footer>
  );
}
