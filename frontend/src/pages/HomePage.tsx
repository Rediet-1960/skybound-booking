import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Compass, Shield, Sparkles, Clock } from "lucide-react";
import { getAirports } from "../api/flightsApi";
import SearchForm from "../components/SearchForm";
import { getTomorrowDateInput } from "../data/mockFlights";
import type { FlightSearchParams } from "../types/airline";

const FEATURED_ROUTES = [
  {
    from: "ADD",
    to: "LHR",
    city: "London",
    country: "United Kingdom",
    fromPrice: "$720",
    daysAhead: 1,
    tag: "Popular",
  },
  {
    from: "ADD",
    to: "JFK",
    city: "New York",
    country: "United States",
    fromPrice: "$890",
    daysAhead: 1,
    tag: "Long Haul",
  },
  {
    from: "ADD",
    to: "DXB",
    city: "Dubai",
    country: "UAE",
    fromPrice: "$410",
    daysAhead: 2,
    tag: "Daily",
  },
  {
    from: "ADD",
    to: "BJR",
    city: "Bahir Dar",
    country: "Ethiopia",
    fromPrice: "$115",
    daysAhead: 1,
    tag: "Domestic",
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { data: airports = [], isLoading } = useQuery({
    queryKey: ["airports"],
    queryFn: getAirports,
  });

  function handleSearch(params: FlightSearchParams) {
    const query = new URLSearchParams({
      from: params.originCode,
      to: params.destinationCode,
      date: params.departureDate,
      passengers: String(params.passengers),
      cabin: params.cabinClass,
      trip: params.tripType,
      ...(params.returnDate ? { returnDate: params.returnDate } : {}),
    });
    navigate(`/search?${query.toString()}`);
  }

  function handleFeaturedRoute(route: (typeof FEATURED_ROUTES)[number]) {
    handleSearch({
      originCode: route.from,
      destinationCode: route.to,
      departureDate: getTomorrowDateInput(route.daysAhead),
      tripType: "one-way",
      passengers: 1,
      cabinClass: "ECONOMY",
    });
  }

  return (
    <div>
      <section className="relative bg-gradient-to-br from-sky-950 via-sky-900 to-slate-900 text-white pt-14 pb-28 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-sky-200 mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              Next-Gen Airline Reservation
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Fly smarter with instant seat maps &amp; clear fares.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-sky-100/85">
              Search domestic and international routes, pick your exact cabin seat,
              and manage every boarding pass in one place.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 relative z-10">
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-lg text-sm text-slate-500">
            Loading airports...
          </div>
        ) : (
          <SearchForm airports={airports} onSearch={handleSearch} />
        )}
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Featured Routes</h2>
            <p className="text-sm text-slate-500 mt-1">
              Click any destination to jump straight into live search results.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURED_ROUTES.map((route) => (
            <button
              key={`${route.from}-${route.to}`}
              type="button"
              onClick={() => handleFeaturedRoute(route)}
              className="text-left bg-white rounded-2xl border border-slate-200 p-5 hover:border-sky-300 hover:shadow-md transition-all group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700">
                  {route.tag}
                </span>
                <span className="text-xs font-medium text-slate-400">
                  {route.from} → {route.to}
                </span>
              </div>
              <div className="text-lg font-bold text-slate-900 group-hover:text-sky-700 transition-colors">
                {route.city}
              </div>
              <div className="text-xs text-slate-500 mb-4">{route.country}</div>
              <div className="text-sm text-slate-600">
                From <span className="text-lg font-bold text-slate-900">{route.fromPrice}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white border-t border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-sky-50 text-sky-600 shrink-0">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Visual Cabin Seat Picker</h3>
              <p className="text-sm text-slate-500 mt-1">
                See First, Business, and Economy rows visually and lock your exact seat.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">15-Minute Seat Hold</h3>
              <p className="text-sm text-slate-500 mt-1">
                Your selected seats stay reserved during checkout so nobody else takes them.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Clear Cancellation Policy</h3>
              <p className="text-sm text-slate-500 mt-1">
                Manage bookings with instant PNR lookup and transparent refund tracking.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
