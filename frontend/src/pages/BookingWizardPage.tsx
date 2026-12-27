import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  ArrowLeft,
  UserCheck,
  AlertCircle,
} from "lucide-react";
import { getFlightById } from "../api/flightsApi";
import {
  createBookingHold,
  processBookingPayment,
} from "../api/bookingsApi";
import { useAuth } from "../context/AuthContext";
import SeatMapPicker, { type AssignedSeat } from "../components/SeatMapPicker";
import {
  CABIN_LABELS,
  calculateSeatFare,
  formatDate,
  formatDuration,
  formatMoney,
  formatTime,
} from "../lib/pricing";
import type {
  Booking,
  CabinClass,
  PaymentMethod,
} from "../types/airline";

interface PassengerFormState {
  passengerName: string;
  passportNumber: string;
}

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  description: string;
}> = [
  { id: "CREDIT_CARD", label: "Credit Card", description: "Visa, Mastercard, Amex" },
  { id: "DEBIT_CARD", label: "Debit Card", description: "Direct bank card" },
  { id: "PAYPAL", label: "PayPal", description: "Fast wallet checkout" },
  { id: "BANK_TRANSFER", label: "Bank Transfer", description: "Instant bank reference" },
];

export default function BookingWizardPage() {
  const { flightId = "" } = useParams();
  const [urlParams] = useSearchParams();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { user, isLoading: authLoading } = useAuth();
  const loginNext = encodeURIComponent(`${location.pathname}${location.search}`);

  const passengerCount = Math.min(
    6,
    Math.max(1, Number(urlParams.get("passengers") ?? 1)),
  );
  const initialCabin = (urlParams.get("cabin") as CabinClass) ?? "ECONOMY";

  const { data: flight, isLoading } = useQuery({
    queryKey: ["flight", flightId],
    queryFn: () => getFlightById(flightId),
    enabled: Boolean(flightId),
  });

  const [step, setStep] = useState<"seats" | "payment" | "confirmed">("seats");
  const [activePassengerIdx, setActivePassengerIdx] = useState(0);
  const [passengers, setPassengers] = useState<PassengerFormState[]>(() =>
    Array.from({ length: passengerCount }, () => ({
      passengerName: "",
      passportNumber: "",
    })),
  );
  const [selectedSeats, setSelectedSeats] = useState<Array<AssignedSeat | null>>(
    () => Array.from({ length: passengerCount }, () => null),
  );
  const [heldBooking, setHeldBooking] = useState<Booking | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CREDIT_CARD");
  const [cardLast4Input, setCardLast4Input] = useState("4242 4242 4242 4242");
  const [formError, setFormError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  // Live 15-minute hold countdown while on the payment step
  useEffect(() => {
    if (step !== "payment" || !heldBooking) return;

    const updateTimer = () => {
      const remainingMs =
        new Date(heldBooking.holdExpiresAt).getTime() - Date.now();
      setSecondsLeft(Math.max(0, Math.floor(remainingMs / 1000)));
    };

    updateTimer();
    const timer = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(timer);
  }, [step, heldBooking]);

  const holdMutation = useMutation({
    mutationFn: createBookingHold,
    onSuccess: (booking) => {
      setHeldBooking(booking);
      setFormError("");
      setStep("payment");
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: (err: Error) => {
      setFormError(err.message);
    },
  });

  const paymentMutation = useMutation({
    mutationFn: processBookingPayment,
    onSuccess: (booking) => {
      setConfirmedBooking(booking);
      setFormError("");
      setStep("confirmed");
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["flight", flightId] });
    },
    onError: (err: Error) => {
      setFormError(err.message);
    },
  });

  const takenSeats = useMemo(
    () => flight?.takenSeats ?? [],
    [flight],
  );

  const livePricing = useMemo(() => {
    if (!flight) return { items: [], totalCents: 0 };
    const items = selectedSeats.map((seat, idx) => {
      const cabin = seat?.cabinClass ?? initialCabin;
      const fare = calculateSeatFare(flight.basePriceCents, cabin);
      return {
        passengerIndex: idx,
        seatNumber: seat?.seatNumber ?? "Not selected",
        cabin,
        ...fare,
      };
    });
    const totalCents = items.reduce((sum, item) => sum + item.totalCents, 0);
    return { items, totalCents };
  }, [flight, selectedSeats, initialCabin]);

  function handleSelectSeat(seatNumber: string, cabinClass: CabinClass) {
    setFormError("");
    setSelectedSeats((prev) => {
      const next = [...prev];
      const existingOwner = next.findIndex((s) => s?.seatNumber === seatNumber);

      // Clicking a seat already owned by the active passenger unselects it
      if (existingOwner === activePassengerIdx) {
        next[activePassengerIdx] = null;
        return next;
      }

      // If another passenger had this seat, move it cleanly to the active passenger
      if (existingOwner !== -1) {
        next[existingOwner] = null;
      }

      next[activePassengerIdx] = { seatNumber, cabinClass };

      // Auto-advance focus to the next passenger without a seat
      const nextEmpty = next.findIndex((s) => s === null);
      if (nextEmpty !== -1) {
        setActivePassengerIdx(nextEmpty);
      }
      return next;
    });
  }

  function handlePassengerChange(
    index: number,
    field: keyof PassengerFormState,
    value: string,
  ) {
    setPassengers((prev) =>
      prev.map((p, idx) => (idx === index ? { ...p, [field]: value } : p)),
    );
  }

  function handleHoldSubmit(e: FormEvent) {
    e.preventDefault();
    if (!flight) return;

    if (!user) {
      setFormError("Please sign in before holding seats and proceeding to payment.");
      return;
    }

    for (let i = 0; i < passengers.length; i++) {
      const p = passengers[i]!;
      const seat = selectedSeats[i];
      if (!p.passengerName.trim()) {
        setFormError(`Please enter full name for Passenger ${i + 1}.`);
        return;
      }
      if (!p.passportNumber.trim()) {
        setFormError(`Please enter passport/ID number for Passenger ${i + 1}.`);
        return;
      }
      if (!seat) {
        setFormError(`Please choose a seat on the map for Passenger ${i + 1}.`);
        setActivePassengerIdx(i);
        return;
      }
    }

    holdMutation.mutate({
      flight,
      passengers: passengers.map((p, i) => ({
        passengerName: p.passengerName,
        passportNumber: p.passportNumber,
        seatNumber: selectedSeats[i]!.seatNumber,
        cabinClass: selectedSeats[i]!.cabinClass,
      })),
    });
  }

  function handlePaymentSubmit(e: FormEvent) {
    e.preventDefault();
    if (!heldBooking) return;
    if (secondsLeft <= 0) {
      setFormError("Your 15-minute hold has expired. Please restart seat selection.");
      return;
    }
    paymentMutation.mutate({
      bookingCode: heldBooking.bookingCode,
      method: paymentMethod,
    });
  }

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 text-sm text-slate-500">
        Loading flight details and cabin seat map...
      </div>
    );
  }

  if (!flight) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Flight Not Found</h1>
        <p className="text-sm text-slate-500">
          This flight may no longer be scheduled.
        </p>
        <Link
          to="/"
          className="inline-block px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-medium"
        >
          Back to Search
        </Link>
      </div>
    );
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to={`/search?from=${flight.origin.code}&to=${flight.destination.code}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to results
        </Link>

        <div className="flex items-center gap-2 text-xs font-semibold">
          {["1. Seats & Passengers", "2. Payment", "3. Confirmed"].map(
            (label, idx) => {
              const currentIdx =
                step === "seats" ? 0 : step === "payment" ? 1 : 2;
              return (
                <span
                  key={label}
                  className={`px-3 py-1 rounded-full ${
                    idx === currentIdx
                      ? "bg-sky-600 text-white"
                      : idx < currentIdx
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {label}
                </span>
              );
            },
          )}
        </div>
      </div>

      {!authLoading && !user && step === "seats" && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-amber-900">
          <span>Sign in to hold seats and complete your reservation.</span>
          <Link
            to={`/login?next=${loginNext}`}
            className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
          >
            Sign In
          </Link>
        </div>
      )}

      {formError && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-center gap-2.5 text-sm text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {step === "seats" && (
        <form
          onSubmit={handleHoldSubmit}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8"
        >
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h1 className="text-xl font-bold text-slate-900 mb-1">
                Passenger Details &amp; Seat Selection
              </h1>
              <p className="text-sm text-slate-500 mb-5">
                Select a passenger below, then click any available seat on the{" "}
                {flight.aircraft.model} cabin map.
              </p>

              <div className="space-y-4">
                {passengers.map((passenger, idx) => {
                  const assigned = selectedSeats[idx];
                  const isActive = idx === activePassengerIdx;

                  return (
                    <div
                      key={idx}
                      onClick={() => setActivePassengerIdx(idx)}
                      className={`rounded-xl border p-4 transition-all cursor-pointer ${
                        isActive
                          ? "border-sky-500 bg-sky-50/40 ring-1 ring-sky-200"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <UserCheck className="w-4 h-4 text-sky-600" />
                          Passenger {idx + 1} (P{idx + 1})
                        </span>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                            assigned
                              ? "bg-sky-600 text-white"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {assigned
                            ? `Seat ${assigned.seatNumber} · ${CABIN_LABELS[assigned.cabinClass]}`
                            : "Select seat on map →"}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Full Name (as on Passport)
                          </label>
                          <input
                            type="text"
                            value={passenger.passengerName}
                            onChange={(e) =>
                              handlePassengerChange(idx, "passengerName", e.target.value)
                            }
                            placeholder="e.g. Abebe Bikila"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Passport / National ID
                          </label>
                          <input
                            type="text"
                            value={passenger.passportNumber}
                            onChange={(e) =>
                              handlePassengerChange(idx, "passportNumber", e.target.value)
                            }
                            placeholder="e.g. EP4928172"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-sky-500"
                            required
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">
                Cabin Seat Map — Selecting for Passenger {activePassengerIdx + 1}
              </h2>
              <SeatMapPicker
                cabinLayout={flight.aircraft.cabinLayout}
                takenSeats={takenSeats}
                basePriceCents={flight.basePriceCents}
                selectedSeats={selectedSeats}
                activePassengerIndex={activePassengerIdx}
                onSelectSeat={handleSelectSeat}
              />
            </div>
          </div>

          <aside className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 sticky top-24">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-sky-600">
                  {flight.airline} · {flight.flightNumber}
                </div>
                <div className="text-lg font-bold text-slate-900 mt-1">
                  {flight.origin.city} ({flight.origin.code}) →{" "}
                  {flight.destination.city} ({flight.destination.code})
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {formatDate(flight.departureTime)} ·{" "}
                  {formatTime(flight.departureTime)} –{" "}
                  {formatTime(flight.arrivalTime)} (
                  {formatDuration(flight.durationMinutes)})
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-2.5 text-sm">
                {livePricing.items.map((item) => (
                  <div
                    key={item.passengerIndex}
                    className="flex items-center justify-between text-slate-600"
                  >
                    <span>
                      P{item.passengerIndex + 1} · Seat {item.seatNumber} (
                      {CABIN_LABELS[item.cabin]})
                    </span>
                    <span className="font-medium text-slate-900">
                      {formatMoney(item.totalCents)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500">Total (incl. 12% taxes)</div>
                  <div className="text-2xl font-bold text-slate-900">
                    {formatMoney(livePricing.totalCents)}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={holdMutation.isPending}
                  className="rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-semibold px-5 py-3 text-sm shadow-sm transition-colors cursor-pointer"
                >
                  {holdMutation.isPending ? "Holding Seats..." : "Continue to Payment"}
                </button>
              </div>
            </div>
          </aside>
        </form>
      )}

      {step === "payment" && heldBooking && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="rounded-2xl bg-amber-50 border border-amber-200 px-5 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-amber-900">
              <Clock className="w-5 h-5 text-amber-600 shrink-0" />
              <div className="text-sm">
                <strong>Seats Held!</strong> Complete payment to confirm PNR{" "}
                <span className="font-mono font-bold">{heldBooking.bookingCode}</span>.
              </div>
            </div>
            <div className="font-mono text-lg font-bold text-amber-900">
              {mins}:{secs}
            </div>
          </div>

          <form
            onSubmit={handlePaymentSubmit}
            className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Simulated Payment Checkout
                </h2>
                <p className="text-sm text-slate-500">
                  Demo checkout — no real card charge occurs.
                </p>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">Amount Due</div>
                <div className="text-2xl font-bold text-sky-700">
                  {formatMoney(heldBooking.totalAmountCents)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PAYMENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaymentMethod(opt.id)}
                  className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                    paymentMethod === opt.id
                      ? "border-sky-600 bg-sky-50/60 ring-1 ring-sky-200"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-slate-900 text-sm">
                    <CreditCard className="w-4 h-4 text-sky-600" />
                    {opt.label}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{opt.description}</div>
                </button>
              ))}
            </div>

            {(paymentMethod === "CREDIT_CARD" || paymentMethod === "DEBIT_CARD") && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Demo Card Number
                  </label>
                  <input
                    type="text"
                    value={cardLast4Input}
                    onChange={(e) => setCardLast4Input(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Expiry / CVV
                  </label>
                  <input
                    type="text"
                    defaultValue="08/29 · 742"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-mono"
                    required
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={paymentMutation.isPending || secondsLeft <= 0}
              className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-3.5 text-sm shadow-sm transition-colors cursor-pointer"
            >
              {paymentMutation.isPending
                ? "Confirming Payment..."
                : `Pay ${formatMoney(heldBooking.totalAmountCents)} & Issue Tickets`}
            </button>
          </form>
        </div>
      )}

      {step === "confirmed" && confirmedBooking && (
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-emerald-200 p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="w-8 h-8 shrink-0" />
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Booking Confirmed!
              </h1>
              <p className="text-sm text-slate-500">
                Your tickets are issued and saved under My Trips.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-xs text-slate-500">Booking Reference (PNR)</div>
              <div className="text-xl font-mono font-bold text-sky-700">
                {confirmedBooking.bookingCode}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Flight</div>
              <div className="font-semibold text-slate-900">
                {confirmedBooking.flightSnapshot.flightNumber} (
                {confirmedBooking.flightSnapshot.originCode} →{" "}
                {confirmedBooking.flightSnapshot.destinationCode})
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Total Paid</div>
              <div className="font-bold text-slate-900">
                {formatMoney(confirmedBooking.totalAmountCents)}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">Issued Tickets</h3>
            {confirmedBooking.tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {ticket.passengerName}
                  </div>
                  <div className="text-xs text-slate-500 font-mono">
                    {ticket.ticketNumber} · Passport {ticket.passportNumber}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-sky-700">
                    Seat {ticket.seatNumber}
                  </div>
                  <div className="text-xs text-slate-500">
                    {CABIN_LABELS[ticket.cabinClass]}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/trips"
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold"
            >
              View in My Trips
            </Link>
            <Link
              to="/"
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold"
            >
              Book Another Flight
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
