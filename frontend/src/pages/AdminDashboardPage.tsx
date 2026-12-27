import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Plane,
  PlaneTakeoff,
  ShieldAlert,
  Ticket,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  getAdminBookings,
  getAdminOverview,
  getCrewAssignments,
  getManagedAircraft,
  getManagedFlights,
  getStaffMembers,
} from "../api/adminApi";
import { getAirports } from "../api/flightsApi";
import AdminOverviewTab from "../components/admin/AdminOverviewTab";
import AdminFlightsTab from "../components/admin/AdminFlightsTab";
import {
  AdminAircraftTab,
  AdminBookingsTab,
  AdminStaffTab,
} from "../components/admin/AdminFleetAndStaffTabs";

type AdminTab = "overview" | "flights" | "fleet" | "bookings" | "staff";

const TABS: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "flights", label: "Flights", icon: PlaneTakeoff },
  { id: "fleet", label: "Aircraft Fleet", icon: Plane },
  { id: "bookings", label: "Bookings", icon: Ticket },
  { id: "staff", label: "Staff & Crew", icon: Users },
];

export default function AdminDashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  const isAuthorized = user?.role === "ADMIN" || user?.role === "STAFF";

  const { data: stats } = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: getAdminOverview,
    enabled: isAuthorized,
  });

  const { data: flights = [] } = useQuery({
    queryKey: ["admin", "flights"],
    queryFn: getManagedFlights,
    enabled: isAuthorized,
  });

  const { data: airports = [] } = useQuery({
    queryKey: ["airports"],
    queryFn: getAirports,
    enabled: isAuthorized,
  });

  const { data: aircraftList = [] } = useQuery({
    queryKey: ["admin", "aircraft"],
    queryFn: getManagedAircraft,
    enabled: isAuthorized,
  });

  const { data: bookings = [] } = useQuery({
    queryKey: ["admin", "bookings"],
    queryFn: getAdminBookings,
    enabled: isAuthorized,
  });

  const { data: staff = [] } = useQuery({
    queryKey: ["admin", "staff"],
    queryFn: getStaffMembers,
    enabled: isAuthorized,
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ["admin", "assignments"],
    queryFn: getCrewAssignments,
    enabled: isAuthorized,
  });

  if (authLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-sm text-slate-500">
        Checking permissions...
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            Operations Access Required
          </h1>
          <p className="text-sm text-slate-500">
            Sign in with an <strong>Admin</strong> or <strong>Staff</strong> account
            to manage flights, aircraft, and bookings. (Use the{" "}
            <strong>Demo Admin</strong> button on the Sign In page.)
          </p>
          <Link
            to="/login"
            className="inline-block px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Airline Operations Center
          </h1>
          <p className="text-sm text-slate-500">
            Signed in as {user.fullName} ({user.jobTitle ?? user.role})
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-2xl p-1.5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === "overview" && stats && (
        <AdminOverviewTab stats={stats} bookings={bookings} flights={flights} />
      )}
      {activeTab === "flights" && (
        <AdminFlightsTab
          flights={flights}
          airports={airports}
          aircraftList={aircraftList}
        />
      )}
      {activeTab === "fleet" && <AdminAircraftTab aircraftList={aircraftList} />}
      {activeTab === "bookings" && <AdminBookingsTab bookings={bookings} />}
      {activeTab === "staff" && (
        <AdminStaffTab
          staff={staff}
          flights={flights}
          assignments={assignments}
        />
      )}
    </div>
  );
}
