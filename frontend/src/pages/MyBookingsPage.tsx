import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Plane,
  Search,
  Ticket as TicketIcon,
  XCircle,
} from "lucide-react";
import {
  calculateRefundEstimate,
  cancelBooking,
  getAllBookings,
} from "../api/bookingsApi";
import { useAuth } from "../context/AuthContext";
import BoardingPassCard from "../components/BoardingPassCard";
import {
  CABIN_LABELS,
  formatDate,
  formatMoney,
  formatTime,
} from "../lib/pricing";
import type { Booking, BookingStatus } from "../types/airline";

const STATUS_BADGES: Record<BookingStatus, string> = {
  CONFIRMED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  HELD: "bg-amber-50 text-amber-800 border-amber-200",
  CANCELLED: "bg-slate-100 text-slate-600 border-slate-200",
  REFUNDED: "bg-sky-50 text-sky-700 border-sky-200",
  EXPIRED: "bg-rose-50 text-rose-700 border-rose-200",
};

export default function MyBookingsPage() {
  const queryClient = useQueryClient();
  const { user, isLoading: authLoading } = useAuth();
  const [pnrQuery, setPnrQuery] = useState("");
  const [selectedPassBooking, setSelectedPassBooking] = useState<Booking | null>(
    null,
  );
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ["bookings"],
    queryFn: getAllBookings,
    enabled: Boolean(user),
  });

  const cancelMutation = useMutation({
    mutationFn: cancelBooking,
    onSuccess: () => {
      setCancelTarget(null);
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
  });

  const filteredBookings = useMemo(() => {
    const q = pnrQuery.trim().toUpperCase();
    if (!q) return bookings;
    return bookings.filter(
      (b) =>
        b.bookingCode.includes(q) ||
        b.flightSnapshot.flightNumber.toUpperCase().includes(q) ||
        b.tickets.some((t) => t.passengerName.toUpperCase().includes(q)),
    );
  }, [bookings, pnrQuery]);

  const refundEstimate = cancelTarget
    ? calculateRefundEstimate(cancelTarget)
    : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Trips</h1>
          <p className="text-sm text-slate-500">
            View boarding passes, lookup by PNR code, or manage cancellations.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={pnrQuery}
            onChange={(e) => setPnrQuery(e.target.value)}
            placeholder="Search PNR, flight, or name..."
            className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
      </div>

      {authLoading || isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : !user ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <TicketIcon className="w-10 h-10 text-slate-300 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900">
            Sign in to view your trips
          </h2>
          <p className="text-sm text-slate-500">
            Access your boarding passes, PNR codes, and cancellation options from your account.
          </p>
          <Link
            to="/login?next=%2Ftrips"
            className="inline-block mt-2 px-5 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
          >
            Sign In
          </Link>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <TicketIcon className="w-10 h-10 text-slate-300 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900">
            {bookings.length === 0 ? "No bookings yet" : "No matching trips found"}
          </h2>
          <p className="text-sm text-slate-500">
            {bookings.length === 0
              ? "Search for a flight and pick your seats to create your first reservation."
              : "Try clearing the PNR search box."}
          </p>
          <Link
            to="/"
            className="inline-block mt-2 px-5 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
          >
            Search Flights
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <article
              key={booking.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-bold px-3 py-1 rounded-lg bg-slate-900 text-white">
                    {booking.bookingCode}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${STATUS_BADGES[booking.status]}`}
                  >
                    {booking.status}
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Total</div>
                  <div className="text-lg font-bold text-slate-900">
                    {formatMoney(booking.totalAmountCents)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 py-2 border-y border-slate-100">
                <div className="flex items-center gap-3">
                  <Plane className="w-5 h-5 text-sky-600" />
                  <div>
                    <div className="font-bold text-slate-900">
                      {booking.flightSnapshot.originCity} (
                      {booking.flightSnapshot.originCode}) →{" "}
                      {booking.flightSnapshot.destinationCity} (
                      {booking.flightSnapshot.destinationCode})
                    </div>
                    <div className="text-xs text-slate-500">
                      {booking.flightSnapshot.airline} ·{" "}
                      {booking.flightSnapshot.flightNumber} ·{" "}
                      {formatDate(booking.flightSnapshot.departureTime)} at{" "}
                      {formatTime(booking.flightSnapshot.departureTime)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  {booking.tickets.map((t) => (
                    <span
                      key={t.id}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium"
                    >
                      {t.passengerName} · Seat {t.seatNumber} (
                      {CABIN_LABELS[t.cabinClass]})
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-500">
                  {booking.payment
                    ? `Paid via ${booking.payment.method.replace("_", " ")} (${booking.payment.transactionRef})`
                    : "Awaiting payment"}
                </div>

                <div className="flex items-center gap-2">
                  {booking.status === "CONFIRMED" && (
                    <button
                      type="button"
                      onClick={() => setSelectedPassBooking(booking)}
                      className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      View Boarding Pass
                    </button>
                  )}

                  {(booking.status === "CONFIRMED" || booking.status === "HELD") && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(booking)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel Trip
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Boarding Pass Modal */}
      {selectedPassBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="max-w-3xl w-full bg-slate-50 rounded-2xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Digital Boarding Passes — {selectedPassBooking.bookingCode}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedPassBooking(null)}
                className="text-sm font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-4">
              {selectedPassBooking.tickets.map((ticket) => (
                <BoardingPassCard
                  key={ticket.id}
                  booking={selectedPassBooking}
                  ticket={ticket}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Confirmation Modal */}
      {cancelTarget && refundEstimate && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2.5 text-amber-700">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="text-lg font-bold text-slate-900">
                Cancel Booking {cancelTarget.bookingCode}?
              </h2>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Hours until departure</span>
                <span className="font-semibold">
                  {refundEstimate.hoursUntilDeparture}h
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">
                  Cancellation fee ({refundEstimate.feePercentage}%)
                </span>
                <span className="font-semibold text-rose-600">
                  -{formatMoney(refundEstimate.feeCents)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 font-bold">
                <span>Estimated Refund</span>
                <span className="text-emerald-700">
                  {cancelTarget.payment
                    ? formatMoney(refundEstimate.refundCents)
                    : "$0.00 (Unpaid hold)"}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Seats will immediately become available to other passengers.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Keep Trip
              </button>
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate(cancelTarget.bookingCode)}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {cancelMutation.isPending ? "Cancelling..." : "Confirm Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
