import { DollarSign, Plane, Ticket, TrendingUp } from "lucide-react";
import type { AdminOverviewStats } from "../../api/adminApi";
import type { Booking, Flight } from "../../types/airline";
import { formatDate, formatMoney, formatTime } from "../../lib/pricing";

interface AdminOverviewTabProps {
  stats: AdminOverviewStats;
  bookings: Booking[];
  flights: Flight[];
}

export default function AdminOverviewTab({
  stats,
  bookings,
  flights,
}: AdminOverviewTabProps) {
  const kpis = [
    {
      label: "Confirmed Revenue",
      value: formatMoney(stats.confirmedRevenueCents),
      sub: `${stats.confirmedBookings} paid bookings`,
      icon: DollarSign,
      tone: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Total Bookings",
      value: String(stats.totalBookings),
      sub: `${stats.totalPassengersCount} total passengers`,
      icon: Ticket,
      tone: "bg-sky-50 text-sky-600",
    },
    {
      label: "Scheduled Flights",
      value: String(stats.scheduledFlights),
      sub: `${stats.totalFlights} total in system`,
      icon: Plane,
      tone: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Fleet Occupancy",
      value: `${stats.occupancyPercent}%`,
      sub: "Across all active routes",
      icon: TrendingUp,
      tone: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex items-start justify-between"
            >
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {item.label}
                </div>
                <div className="text-2xl font-bold text-slate-900 mt-1">
                  {item.value}
                </div>
                <div className="text-xs text-slate-500 mt-1">{item.sub}</div>
              </div>
              <div className={`p-2.5 rounded-xl ${item.tone}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Recent Bookings
          </h2>
          {bookings.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              No bookings created yet. Try booking a flight as a passenger!
            </p>
          ) : (
            <div className="space-y-3">
              {bookings.slice(0, 5).map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between text-sm border-b border-slate-100 pb-2.5 last:border-0"
                >
                  <div>
                    <div className="font-semibold text-slate-900">
                      <span className="font-mono text-sky-700">{b.bookingCode}</span>{" "}
                      · {b.flightSnapshot.originCode} →{" "}
                      {b.flightSnapshot.destinationCode}
                    </div>
                    <div className="text-xs text-slate-500">
                      {b.tickets.length} passenger(s) · {b.status}
                    </div>
                  </div>
                  <div className="font-bold text-slate-900">
                    {formatMoney(b.totalAmountCents)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Upcoming Departures
          </h2>
          <div className="space-y-3">
            {flights.slice(0, 5).map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between text-sm border-b border-slate-100 pb-2.5 last:border-0"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {f.flightNumber} · {f.origin.code} → {f.destination.code}
                  </div>
                  <div className="text-xs text-slate-500">
                    {formatDate(f.departureTime)} at {formatTime(f.departureTime)} ·{" "}
                    {f.aircraft.model}
                  </div>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                  {f.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
