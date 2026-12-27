import { Plane, Printer } from "lucide-react";
import type { Booking, Ticket } from "../types/airline";
import { CABIN_LABELS, formatDate, formatTime } from "../lib/pricing";

interface BoardingPassCardProps {
  booking: Booking;
  ticket: Ticket;
}

export default function BoardingPassCard({
  booking,
  ticket,
}: BoardingPassCardProps) {
  const { flightSnapshot } = booking;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      <div className="bg-gradient-to-r from-sky-700 to-sky-900 text-white px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold text-sm">
          <Plane className="w-4 h-4" />
          <span>{flightSnapshot.airline} · Boarding Pass</span>
        </div>
        <span className="font-mono text-xs bg-white/15 px-2.5 py-1 rounded-md tracking-wider">
          PNR {booking.bookingCode}
        </span>
      </div>

      <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-8 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-2xl font-extrabold text-slate-900">
                {flightSnapshot.originCode}
              </div>
              <div className="text-xs text-slate-500">{flightSnapshot.originCity}</div>
            </div>
            <div className="flex-1 border-t border-dashed border-slate-300 relative mx-2">
              <Plane className="w-4 h-4 text-sky-600 absolute left-1/2 -top-2 -translate-x-1/2 bg-white px-0.5" />
            </div>
            <div className="text-right">
              <div className="text-2xl font-extrabold text-slate-900">
                {flightSnapshot.destinationCode}
              </div>
              <div className="text-xs text-slate-500">
                {flightSnapshot.destinationCity}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-100">
            <div>
              <div className="text-slate-400 uppercase font-semibold">Passenger</div>
              <div className="font-bold text-slate-900 mt-0.5">
                {ticket.passengerName}
              </div>
            </div>
            <div>
              <div className="text-slate-400 uppercase font-semibold">Flight</div>
              <div className="font-bold text-slate-900 mt-0.5">
                {flightSnapshot.flightNumber}
              </div>
            </div>
            <div>
              <div className="text-slate-400 uppercase font-semibold">Departure</div>
              <div className="font-bold text-slate-900 mt-0.5">
                {formatDate(flightSnapshot.departureTime)} ·{" "}
                {formatTime(flightSnapshot.departureTime)}
              </div>
            </div>
            <div>
              <div className="text-slate-400 uppercase font-semibold">Cabin</div>
              <div className="font-bold text-slate-900 mt-0.5">
                {CABIN_LABELS[ticket.cabinClass]}
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-4 md:border-l md:border-dashed md:border-slate-200 md:pl-5 flex flex-row md:flex-col items-center justify-between gap-3">
          <div className="text-center">
            <div className="text-[11px] font-semibold uppercase text-slate-400">
              Seat
            </div>
            <div className="text-3xl font-extrabold text-sky-700">
              {ticket.seatNumber}
            </div>
            <div className="text-[11px] font-mono text-slate-500 mt-1">
              {ticket.ticketNumber}
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer print:hidden"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Pass
          </button>
        </div>
      </div>
    </div>
  );
}
