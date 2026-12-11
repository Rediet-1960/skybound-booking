import { useState, type FormEvent } from "react";
import { ArrowLeftRight, Calendar, Search, Users } from "lucide-react";
import type { Airport, CabinClass, FlightSearchParams } from "../types/airline";
import { getTodayDateInput, getTomorrowDateInput } from "../data/mockFlights";

interface SearchFormProps {
  airports: Airport[];
  initialValues?: Partial<FlightSearchParams>;
  onSearch: (params: FlightSearchParams) => void;
  compact?: boolean;
}

export default function SearchForm({
  airports,
  initialValues,
  onSearch,
  compact = false,
}: SearchFormProps) {
  const [tripType, setTripType] = useState<"one-way" | "round-trip">(
    initialValues?.tripType ?? "one-way",
  );
  const [originCode, setOriginCode] = useState(initialValues?.originCode ?? "ADD");
  const [destinationCode, setDestinationCode] = useState(
    initialValues?.destinationCode ?? "LHR",
  );
  const [departureDate, setDepartureDate] = useState(
    initialValues?.departureDate ?? getTomorrowDateInput(1),
  );
  const [returnDate, setReturnDate] = useState(
    initialValues?.returnDate ?? getTomorrowDateInput(4),
  );
  const [passengers, setPassengers] = useState(initialValues?.passengers ?? 1);
  const [cabinClass, setCabinClass] = useState<CabinClass>(
    initialValues?.cabinClass ?? "ECONOMY",
  );
  const [validationError, setValidationError] = useState("");

  function handleSwapAirports() {
    setOriginCode(destinationCode);
    setDestinationCode(originCode);
    setValidationError("");
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!originCode || !destinationCode) {
      setValidationError("Please choose both departure and arrival airports.");
      return;
    }
    if (originCode === destinationCode) {
      setValidationError("Departure and arrival airports cannot be the same.");
      return;
    }
    if (tripType === "round-trip" && returnDate < departureDate) {
      setValidationError("Return date must be on or after the departure date.");
      return;
    }
    setValidationError("");
    onSearch({
      originCode,
      destinationCode,
      departureDate,
      returnDate: tripType === "round-trip" ? returnDate : undefined,
      tripType,
      passengers,
      cabinClass,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-white rounded-2xl border border-slate-200 shadow-lg ${
        compact ? "p-4 sm:p-5" : "p-5 sm:p-7"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          {(["one-way", "round-trip"] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTripType(type)}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${
                tripType === type
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {type.replace("-", " ")}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <select
            aria-label="Cabin class"
            value={cabinClass}
            onChange={(e) => setCabinClass(e.target.value as CabinClass)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="ECONOMY">Economy</option>
            <option value="BUSINESS">Business</option>
            <option value="FIRST">First Class</option>
          </select>

          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-700">
            <Users className="w-4 h-4 text-slate-400" />
            <select
              aria-label="Number of passengers"
              value={passengers}
              onChange={(e) => setPassengers(Number(e.target.value))}
              className="bg-transparent font-medium focus:outline-none"
            >
              {[1, 2, 3, 4, 5, 6].map((count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? "Passenger" : "Passengers"}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {validationError && (
        <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
          {validationError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            From
          </label>
          <select
            value={originCode}
            onChange={(e) => setOriginCode(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {airports.map((apt) => (
              <option key={apt.id} value={apt.code}>
                {apt.city} ({apt.code}) — {apt.country}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-1 flex justify-center">
          <button
            type="button"
            onClick={handleSwapAirports}
            title="Swap origin and destination"
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200 transition-colors"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        <div className="lg:col-span-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            To
          </label>
          <select
            value={destinationCode}
            onChange={(e) => setDestinationCode(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {airports.map((apt) => (
              <option key={apt.id} value={apt.code}>
                {apt.city} ({apt.code}) — {apt.country}
              </option>
            ))}
          </select>
        </div>

        <div className={tripType === "round-trip" ? "lg:col-span-2" : "lg:col-span-3"}>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            Departure
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              min={getTodayDateInput()}
              value={departureDate}
              onChange={(e) => setDepartureDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-3 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              required
            />
          </div>
        </div>

        {tripType === "round-trip" && (
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Return
            </label>
            <input
              type="date"
              min={departureDate}
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              required
            />
          </div>
        )}

        <div className={tripType === "round-trip" ? "lg:col-span-1" : "lg:col-span-2"}>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold px-4 py-3 text-sm shadow-sm transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Search</span>
          </button>
        </div>
      </div>
    </form>
  );
}
