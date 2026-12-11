import { Link, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import HomePage from "./pages/HomePage";
import SearchResultsPage from "./pages/SearchResultsPage";

function ComingNextPage({ title, step }: { title: string; step: string }) {
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
      <span className="inline-block px-3 py-1 rounded-full bg-sky-100 text-sky-700 text-xs font-semibold">
        {step}
      </span>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="text-sm text-slate-500">
        This page will be built in the next frontend step.
      </p>
      <Link
        to="/"
        className="inline-block px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-medium hover:bg-sky-700"
      >
        Back to Search
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchResultsPage />} />
          <Route
            path="/book/:flightId"
            element={<ComingNextPage title="Seat Map & Booking Wizard" step="Frontend Step 2" />}
          />
          <Route
            path="/trips"
            element={<ComingNextPage title="My Trips & Boarding Pass" step="Frontend Step 3" />}
          />
          <Route
            path="/login"
            element={<ComingNextPage title="Sign In & Registration" step="Frontend Step 3" />}
          />
          <Route
            path="/admin"
            element={<ComingNextPage title="Operations Dashboard" step="Frontend Step 4" />}
          />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
