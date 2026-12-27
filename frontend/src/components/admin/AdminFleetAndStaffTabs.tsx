import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import {
  assignCrewToFlight,
  createStaffMember,
  updateAircraftStatus,
  type CrewAssignment,
  type StaffMember,
} from "../../api/adminApi";
import { cancelBooking } from "../../api/bookingsApi";
import { formatDate, formatMoney, formatTime } from "../../lib/pricing";
import type { Aircraft, Booking, Flight } from "../../types/airline";

export function AdminAircraftTab({ aircraftList }: { aircraftList: Aircraft[] }) {
  const queryClient = useQueryClient();

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Aircraft["status"] }) =>
      updateAircraftStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th className="p-3.5">Tail #</th>
            <th className="p-3.5">Model</th>
            <th className="p-3.5">Manufacturer</th>
            <th className="p-3.5">Capacity</th>
            <th className="p-3.5">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {aircraftList.map((ac) => (
            <tr key={ac.id}>
              <td className="p-3.5 font-mono font-bold text-slate-900">
                {ac.registration}
              </td>
              <td className="p-3.5 font-medium">{ac.model}</td>
              <td className="p-3.5 text-slate-600">{ac.manufacturer}</td>
              <td className="p-3.5">{ac.totalSeats} seats</td>
              <td className="p-3.5">
                <select
                  value={ac.status}
                  onChange={(e) =>
                    statusMutation.mutate({
                      id: ac.id,
                      status: e.target.value as Aircraft["status"],
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value="OPERATIONAL">OPERATIONAL</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                  <option value="RETIRED">RETIRED</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminBookingsTab({ bookings }: { bookings: Booking[] }) {
  const queryClient = useQueryClient();

  const refundMutation = useMutation({
    mutationFn: cancelBooking,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });

  if (bookings.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        No customer bookings recorded yet.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
          <tr>
            <th className="p-3.5">PNR</th>
            <th className="p-3.5">Route &amp; Date</th>
            <th className="p-3.5">Passengers</th>
            <th className="p-3.5">Amount</th>
            <th className="p-3.5">Status</th>
            <th className="p-3.5">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {bookings.map((b) => (
            <tr key={b.id}>
              <td className="p-3.5 font-mono font-bold text-sky-700">
                {b.bookingCode}
              </td>
              <td className="p-3.5">
                <div className="font-medium">
                  {b.flightSnapshot.flightNumber} ({b.flightSnapshot.originCode} →{" "}
                  {b.flightSnapshot.destinationCode})
                </div>
                <div className="text-xs text-slate-500">
                  {formatDate(b.flightSnapshot.departureTime)} ·{" "}
                  {formatTime(b.flightSnapshot.departureTime)}
                </div>
              </td>
              <td className="p-3.5 text-xs text-slate-600">
                {b.tickets.map((t) => `${t.passengerName} (${t.seatNumber})`).join(", ")}
              </td>
              <td className="p-3.5 font-semibold">
                {formatMoney(b.totalAmountCents)}
              </td>
              <td className="p-3.5">
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                  {b.status}
                </span>
              </td>
              <td className="p-3.5">
                {(b.status === "CONFIRMED" || b.status === "HELD") && (
                  <button
                    type="button"
                    disabled={refundMutation.isPending}
                    onClick={() => refundMutation.mutate(b.bookingCode)}
                    className="px-3 py-1 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                  >
                    Refund / Cancel
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminStaffTab({
  staff,
  flights,
  assignments,
}: {
  staff: StaffMember[];
  flights: Flight[];
  assignments: CrewAssignment[];
}) {
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [jobTitle, setJobTitle] = useState("Flight Attendant");

  const [assignFlightId, setAssignFlightId] = useState(flights[0]?.id ?? "");
  const [assignStaffId, setAssignStaffId] = useState(staff[0]?.id ?? "");
  const [assignedRole, setAssignedRole] = useState("Captain");
  const [staffError, setStaffError] = useState("");
  const [assignError, setAssignError] = useState("");

  const effectiveFlightId = assignFlightId || flights[0]?.id || "";
  const effectiveStaffId = assignStaffId || staff[0]?.id || "";

  const addStaffMutation = useMutation({
    mutationFn: createStaffMember,
    onSuccess: () => {
      setStaffError("");
      setFullName("");
      setEmail("");
      setPhone("");
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (err: Error) => setStaffError(err.message),
  });

  const assignMutation = useMutation({
    mutationFn: assignCrewToFlight,
    onSuccess: () => {
      setAssignError("");
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (err: Error) => setAssignError(err.message),
  });

  function handleAddStaff(e: FormEvent) {
    e.preventDefault();
    setStaffError("");
    addStaffMutation.mutate({ fullName, email, phone, jobTitle });
  }

  function handleAssignCrew(e: FormEvent) {
    e.preventDefault();
    setAssignError("");
    if (!effectiveFlightId || !effectiveStaffId) return;
    assignMutation.mutate({
      flightId: effectiveFlightId,
      staffId: effectiveStaffId,
      assignedRole,
    });
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="font-bold text-slate-900">Crew &amp; Staff Directory</h2>
        <div className="space-y-2.5">
          {staff.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm"
            >
              <div>
                <div className="font-semibold text-slate-900">{member.fullName}</div>
                <div className="text-xs text-slate-500">
                  {member.email} · {member.phone}
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                {member.jobTitle}
              </span>
            </div>
          ))}
        </div>

        {assignments.length > 0 && (
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Recent Flight Crew Assignments
            </h3>
            {assignments.map((a) => {
              const flt = flights.find((f) => f.id === a.flightId);
              const stf = staff.find((s) => s.id === a.staffId);
              return (
                <div
                  key={`${a.flightId}-${a.staffId}`}
                  className="text-xs text-slate-600 flex justify-between"
                >
                  <span>
                    <strong>{stf?.fullName ?? a.staffId}</strong> →{" "}
                    {flt?.flightNumber ?? a.flightId}
                  </span>
                  <span className="font-semibold text-sky-700">{a.assignedRole}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="lg:col-span-5 space-y-5">
        <form
          onSubmit={handleAssignCrew}
          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-sm"
        >
          <h3 className="font-bold text-slate-900">Assign Crew to Flight</h3>
          {assignError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {assignError}
            </div>
          )}
          <select
            value={effectiveFlightId}
            onChange={(e) => setAssignFlightId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          >
            {flights.map((f) => (
              <option key={f.id} value={f.id}>
                {f.flightNumber} ({f.origin.code} → {f.destination.code})
              </option>
            ))}
          </select>
          <select
            value={effectiveStaffId}
            onChange={(e) => setAssignStaffId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          >
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.jobTitle})
              </option>
            ))}
          </select>
          <input
            type="text"
            value={assignedRole}
            onChange={(e) => setAssignedRole(e.target.value)}
            placeholder="Role on flight"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-white py-2 font-semibold cursor-pointer"
          >
            Assign Crew
          </button>
        </form>

        <form
          onSubmit={handleAddStaff}
          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-sm"
        >
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-sky-600" />
            Add Staff Member
          </h3>
          {staffError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {staffError}
            </div>
          )}
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full Name"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone (+251...)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <input
            type="text"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="Job Title"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <button
            type="submit"
            disabled={addStaffMutation.isPending}
            className="w-full rounded-xl bg-sky-600 hover:bg-sky-700 text-white py-2 font-semibold cursor-pointer"
          >
            Add Staff
          </button>
        </form>
      </div>
    </div>
  );
}
