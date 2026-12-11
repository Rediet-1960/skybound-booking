import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CalendarRange, Filter, PlaneTakeoff } from "lucide-react";
import { getAirports, searchFlights } from "../api/flightsApi";
import SearchForm from "../components/SearchForm";
import FlightCard from "../components/FlightCard";
import { getTomorrowDateInput } from "../data/mockFlights";
import { calculateSeatFare, formatMoney } from "../lib/pricing";
import type { CabinClass, Flight, FlightSearchParams } from "../types/airline";

type DepartureWindow = "all" | "morning" | "afternoon" | "evening";

export default function SearchResultsPage() {
  const [urlParams, setUrlParams] = useSearchParams();
  const navigate = useNavigate();

  const searchParams: FlightSearchParams = {
    originCode: urlParams.get("from") ?? "ADD",
    destinationCode: urlParams.get("to") ?? "LHR",
    departureDate: urlParams.get("date") ?? getTomorrowDateInput(1),
    returnDate: urlParams.get("returnDate") ?? undefined,
    tripType: urlParams.get("trip") === "round-trip" ? "round-trip" : "one-way",
    passengers: Number(urlParams.get("passengers") ?? 1),
    cabinClass: (urlParams.get("cabin") as CabinClass) ?? "ECONOMY",
  };

  const [timeWindow, setTimeWindow] = useState<DepartureWindow>("all");
  const [maxPriceDollars, setMaxPriceDollars] = useState<number>(4000);

  const { data: airports = [] } = useQuery({
    queryKey: ["airports"],
    queryFn: getAirports,
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["flight-search", searchParams],
    queryFn: () => searchFlights(searchParams),
  });

  function handleSearchUpdate(next: FlightSearchParams) {
    const query = new URLSearchParams({
      from: next.originCode,
      to: next.destinationCode,
      date: next.departureDate,
      passengers: String(next.passengers),
      cabin: next.cabinClass,
      trip: next.tripType,
      ...(next.returnDate ? { returnDate: next.returnDate } : {}),
    });
    setUrlParams(query);
  }

  function applyFilters(flights: Flight[]): Flight[] {
    return flights.filter((flight) => {
      const fareCents = calculateSeatFare(
        flight.basePriceCents,
        searchParams.cabinClass,
      ).totalCents;
      if (fareCents > maxPriceDollars * 100) return false;

      if (timeWindow !== "all") {
        const hour = new Date(flight.departureTime).getHours();
        if (timeWindow === "morning" && (hour < 5 || hour >= 12)) return false;
        if (timeWindow === "afternoon" && (hour < 12 || hour >= 18)) return false;
        if (timeWindow === "evening" && hour < 18 && hour >= 5) return false;
      }

      return true;
    });
  }

  const exactMatches = useMemo(
    () => applyFilters(data?.exactMatches ?? []),
    [data?.exactMatches, timeWindow, maxPriceDollars, searchParams.cabinClass],
  );
  const flexibleMatches = useMemo(
    () => applyFilters(data?.flexibleMatches ?? []),
    [data?.flexibleMatches, timeWindow, maxPriceDollars, searchParams.cabinClass],
  );

  function handleSelectFlight(flight: Flight) {
    navigate(
      `/book/${flight.id}?passengers=${searchParams.passengers}&cabin=${searchParams.cabinClass}`,
    );
  }

  const displayedFlights =
    exactMatches.length > 0 ? exactMatches : flexibleMatches;
  const showingFlexible = exactMatches.length === 0 && flexibleMatches.length > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SearchForm
        airports={airports}
        initialValues={searchParams}
        onSearch={handleSearchUpdate}
        compact
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-6 sticky top-24">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <Filter className="w-4 h-4 text-sky-600" />
              <span>Filter Results</span>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Max Price ({formatMoney(maxPriceDollars * 100)})
              </label>
              <input
                type="range"
                min={100}
                max={4000}
                step={50}
                value={maxPriceDollars}
                onChange={(e) => setMaxPriceDollars(Number(e.target.value))}
                className="w-full accent-sky-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Departure Time
              </label>
              <div className="space-y-1.5 text-sm">
                {[
                  { id: "all", label: "Any time" },
                  { id: "morning", label: "Morning (05:00 – 11:59)" },
                  { id: "afternoon", label: "Afternoon (12:00 – 17:59)" },
                  { id: "evening", label: "Evening / Night (18:00+)" },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className="flex items-center gap-2 text-slate-700 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="timeWindow"
                      checked={timeWindow === opt.id}
                      onChange={() => setTimeWindow(opt.id as DepartureWindow)}
                      className="accent-sky-600"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </aside>

        <section className="lg:col-span-9 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-xl font-bold text-slate-900">
              {searchParams.originCode} → {searchParams.destinationCode}
            </h1>
            <span className="text-sm text-slate-500">
              {displayedFlights.length} flight
              {displayedFlights.length === 1 ? "" : "s"} available
            </span>
          </div>

          {showingFlexible && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center gap-3 text-sm text-amber-900">
              <CalendarRange className="w-5 h-5 text-amber-600 shrink-0" />
              <span>
                No flights on <strong>{searchParams.departureDate}</strong>. Showing
                flexible departures within ±3 days.
              </span>
            </div>
          )}

          {isLoading && (
            <div className="space-y-4">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-40 rounded-2xl bg-slate-200/70 animate-pulse"
                />
              ))}
            </div>
          )}

          {isError && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-sm text-rose-700">
              Could not load flights. Please try again.
            </div>
          )}

          {!isLoading && !isError && displayedFlights.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
              <PlaneTakeoff className="w-10 h-10 text-slate-300 mx-auto" />
              <h2 className="text-lg font-semibold text-slate-900">
                No flights match these filters
              </h2>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Try increasing the maximum price slider, choosing &ldquo;Any
                time&rdquo;, or searching a featured route like ADD → LHR or ADD →
                DXB.
              </p>
            </div>
          )}

          <div className="space-y-4">
            {displayedFlights.map((flight) => (
              <FlightCard
                key={flight.id}
                flight={flight}
                cabinClass={searchParams.cabinClass}
                passengers={searchParams.passengers}
                onSelect={handleSelectFlight}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
