import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Plus } from "lucide-react";
import {
  batchUpdateFlightStatus,
  createFlight,
  type CreateFlightInput,
} from "../../api/adminApi";
import { getTomorrowDateInput } from "../../lib/dates";
import { formatDate, formatMoney, formatTime } from "../../lib/pricing";
import type { Aircraft, Airport, Flight, FlightStatus } from "../../types/airline";

interface AdminFlightsTabProps {
  flights: Flight[];
  airports: Airport[];
  aircraftList: Aircraft[];
}

const STATUS_STYLE: Record<FlightStatus, string> = {
  SCHEDULED: "bg-emerald-50 text-emerald-700",
  DELAYED: "bg-amber-50 text-amber-700",
  CANCELLED: "bg-rose-50 text-rose-700",
  COMPLETED: "bg-slate-100 text-slate-600",
};

export default function AdminFlightsTab({
  flights,
  airports,
  aircraftList,
}: AdminFlightsTabProps) {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  const [flightNumber, setFlightNumber] = useState("SB-810");
  const [airline, setAirline] = useState("SkyBound Airways");
  const [originCode, setOriginCode] = useState("ADD");
  const [destinationCode, setDestinationCode] = useState("DXB");
  const [aircraftId, setAircraftId] = useState(aircraftList[0]?.id ?? "");
  const [departureTime, setDepartureTime] = useState(
    `${getTomorrowDateInput(3)}T10:00`,
  );
  const [durationMinutes, setDurationMinutes] = useState(240);
  const [basePriceDollars, setBasePriceDollars] = useState(430);
  const selectedAircraftId = aircraftId || aircraftList[0]?.id || "";

  const createMutation = useMutation({
    mutationFn: (input: CreateFlightInput) => createFlight(input),
    onSuccess: () => {
      setError("");
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      queryClient.invalidateQueries({ queryKey: ["flight-search"] });
    },
    onError: (err: Error) => setError(err.message),
  });

  const batchMutation = useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: FlightStatus }) =>
      batchUpdateFlightStatus(ids, status),
    onSuccess: () => {
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      queryClient.invalidateQueries({ queryKey: ["flight-search"] });
    },
  });

  function toggleRow(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    const scope =
      originCode === "ADD" && destinationCode === "BJR"
        ? "DOMESTIC"
        : "INTERNATIONAL";
    createMutation.mutate({
      flightNumber,
      airline,
      originCode,
      destinationCode,
      aircraftId: selectedAircraftId,
      departureTime,
      durationMinutes,
      scope,
      basePriceDollars,
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <>
              <span className="text-xs font-semibold text-slate-600">
                {selectedIds.length} selected:
              </span>
              {(["SCHEDULED", "DELAYED", "CANCELLED"] as FlightStatus[]).map(
                (status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={batchMutation.isPending}
                    onClick={() =>
                      batchMutation.mutate({ ids: selectedIds, status })
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Mark {status}
                  </button>
                ),
              )}
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showForm ? "Close Form" : "Schedule Flight"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
        >
          <h3 className="font-bold text-slate-900">Schedule New Flight</h3>
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 flex items-center gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Flight Number
              </label>
              <input
                type="text"
                value={flightNumber}
                onChange={(e) => setFlightNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Airline
              </label>
              <input
                type="text"
                value={airline}
                onChange={(e) => setAirline(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Origin
              </label>
              <select
                value={originCode}
                onChange={(e) => setOriginCode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                {airports.map((a) => (
                  <option key={a.id} value={a.code}>
                    {a.city} ({a.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Destination
              </label>
              <select
                value={destinationCode}
                onChange={(e) => setDestinationCode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                {airports.map((a) => (
                  <option key={a.id} value={a.code}>
                    {a.city} ({a.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Aircraft
              </label>
              <select
                value={selectedAircraftId}
                onChange={(e) => setAircraftId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                {aircraftList.map((ac) => (
                  <option key={ac.id} value={ac.id}>
                    {ac.registration} · {ac.model} ({ac.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Departure Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Duration (minutes)
              </label>
              <input
                type="number"
                min={20}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Economy Base Price (USD)
              </label>
              <input
                type="number"
                min={20}
                value={basePriceDollars}
                onChange={(e) => setBasePriceDollars(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                required
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              {createMutation.isPending ? "Saving..." : "Create Flight"}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3.5 w-10"></th>
              <th className="p-3.5">Flight</th>
              <th className="p-3.5">Route</th>
              <th className="p-3.5">Departure</th>
              <th className="p-3.5">Aircraft</th>
              <th className="p-3.5">Base Fare</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {flights.map((flight) => (
              <tr key={flight.id} className="hover:bg-slate-50/60">
                <td className="p-3.5">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(flight.id)}
                    onChange={() => toggleRow(flight.id)}
                    className="accent-sky-600"
                  />
                </td>
                <td className="p-3.5 font-semibold text-slate-900">
                  {flight.flightNumber}
                  <div className="text-xs font-normal text-slate-500">
                    {flight.airline}
                  </div>
                </td>
                <td className="p-3.5 font-medium">
                  {flight.origin.code} → {flight.destination.code}
                </td>
                <td className="p-3.5 text-slate-600">
                  {formatDate(flight.departureTime)} ·{" "}
                  {formatTime(flight.departureTime)}
                </td>
                <td className="p-3.5 text-slate-600">{flight.aircraft.model}</td>
                <td className="p-3.5 font-semibold">
                  {formatMoney(flight.basePriceCents)}
                </td>
                <td className="p-3.5">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_STYLE[flight.status]}`}
                  >
                    {flight.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
