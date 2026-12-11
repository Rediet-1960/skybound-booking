import { Plane, Clock, Users, ArrowRight } from "lucide-react";
import type { CabinClass, Flight } from "../types/airline";
import {
  CABIN_LABELS,
  calculateSeatFare,
  formatDate,
  formatDuration,
  formatMoney,
  formatTime,
} from "../lib/pricing";

interface FlightCardProps {
  flight: Flight;
  cabinClass: CabinClass;
  passengers: number;
  onSelect: (flight: Flight) => void;
}

export default function FlightCard({
  flight,
  cabinClass,
  passengers,
  onSelect,
}: FlightCardProps) {
  const singleFare = calculateSeatFare(flight.basePriceCents, cabinClass);
  const totalForGroup = singleFare.totalCents * passengers;

  return (
    <article className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 hover:border-sky-300 hover:shadow-md transition-all">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex-1 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full">
              <Plane className="w-3.5 h-3.5" />
              {flight.airline} · {flight.flightNumber}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
              {flight.aircraft.model}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-medium">
              {flight.scope === "DOMESTIC" ? "Domestic" : "International"}
            </span>
          </div>

          <div className="grid grid-cols-3 items-center gap-4">
            <div>
              <div className="text-2xl font-bold text-slate-900">
                {formatTime(flight.departureTime)}
              </div>
              <div className="text-sm font-semibold text-slate-700">
                {flight.origin.code}
              </div>
              <div className="text-xs text-slate-500">{flight.origin.city}</div>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="flex items-center gap-1 text-xs font-medium text-slate-500 mb-1">
                <Clock className="w-3.5 h-3.5" />
                {formatDuration(flight.durationMinutes)}
              </div>
              <div className="w-full flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-sky-500" />
                <span className="flex-1 border-t border-dashed border-slate-300" />
                <Plane className="w-4 h-4 text-sky-600 shrink-0" />
                <span className="flex-1 border-t border-dashed border-slate-300" />
                <span className="h-2 w-2 rounded-full bg-sky-500" />
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Direct</div>
            </div>

            <div className="text-right">
              <div className="text-2xl font-bold text-slate-900">
                {formatTime(flight.arrivalTime)}
              </div>
              <div className="text-sm font-semibold text-slate-700">
                {flight.destination.code}
              </div>
              <div className="text-xs text-slate-500">
                {flight.destination.city}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
            <span>{formatDate(flight.departureTime)}</span>
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              {flight.availableSeats} seats left
            </span>
            <span>Cabin: {CABIN_LABELS[cabinClass]}</span>
          </div>
        </div>

        <div className="lg:w-56 lg:border-l lg:border-slate-100 lg:pl-6 flex lg:flex-col items-center lg:items-end justify-between gap-3">
          <div className="lg:text-right">
            <div className="text-xs text-slate-500">
              {CABIN_LABELS[cabinClass]} · incl. taxes
            </div>
            <div className="text-2xl font-bold text-slate-900">
              {formatMoney(singleFare.totalCents)}
            </div>
            {passengers > 1 && (
              <div className="text-xs font-medium text-sky-700">
                Total for {passengers}: {formatMoney(totalForGroup)}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelect(flight)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold px-5 py-2.5 text-sm shadow-sm transition-colors cursor-pointer"
          >
            <span>Select Flight</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
