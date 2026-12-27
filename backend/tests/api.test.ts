import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

process.env.NODE_ENV = "test";

function extractCookie(setCookieHeader: string | string[] | undefined): string {
  assert.ok(setCookieHeader, "Expected Set-Cookie header");
  const raw = Array.isArray(setCookieHeader) ? setCookieHeader[0]! : setCookieHeader;
  return raw.split(";")[0]!;
}

describe("SkyBound Backend API", () => {
  let app: FastifyInstance;
  const runId = Date.now();
  const passengerEmail = `test-passenger-${runId}@skybound.test`;
  const staffEmail = `test-staff-${runId}@skybound.test`;
  const testFlightNumber = `SB-T${String(runId).slice(-4)}`;

  let passengerCookie = "";
  let adminCookie = "";
  let staffCookie = "";
  let targetFlightId = "";
  let targetFlightDate = "";
  let createdFlightId = "";
  let createdStaffId = "";
  let heldBookingCode = "";
  let targetSeat = "12A";

  before(async () => {
    app = await buildApp();
    await app.ready();
  });

  after(async () => {
    await prisma.booking.deleteMany({
      where: { user: { email: passengerEmail } },
    });
    if (createdFlightId) {
      await prisma.flight.deleteMany({ where: { id: createdFlightId } });
    }
    await prisma.user.deleteMany({
      where: { email: { in: [passengerEmail, staffEmail] } },
    });
    await app.close();
    await prisma.$disconnect();
  });

  it("reports healthy status with seeded counts", async () => {
    const res = await app.inject({ method: "GET", url: "/api/health" });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.status, "ok");
    assert.ok(body.counts.airports >= 6);
    assert.ok(body.counts.flights >= 1);
  });

  it("lists airports and searches seeded flights", async () => {
    const airportsRes = await app.inject({ method: "GET", url: "/api/airports" });
    assert.equal(airportsRes.statusCode, 200);
    assert.ok(airportsRes.json().airports.length >= 6);

    const tomorrow = new Date();
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    targetFlightDate = tomorrow.toISOString().slice(0, 10);

    const searchRes = await app.inject({
      method: "GET",
      url: `/api/flights/search?from=ADD&to=LHR&date=${targetFlightDate}&passengers=1`,
    });
    assert.equal(searchRes.statusCode, 200);
    const results = searchRes.json();
    const candidates =
      results.exactMatches.length > 0
        ? results.exactMatches
        : results.flexibleMatches;
    assert.ok(candidates.length > 0, "Expected at least one ADD->LHR flight");
    targetFlightId = candidates[0].id;

    // Pick a seat that is currently available
    const taken = new Set<string>(candidates[0].takenSeats);
    const fallbackSeats = ["12A", "12B", "12C", "14A", "14B", "15A"];
    targetSeat = fallbackSeats.find((seat) => !taken.has(seat)) ?? "16A";

    const detailsRes = await app.inject({
      method: "GET",
      url: `/api/flights/${targetFlightId}`,
    });
    assert.equal(detailsRes.statusCode, 200);
    assert.equal(detailsRes.json().flight.id, targetFlightId);
    assert.ok(detailsRes.json().seatPricing.BUSINESS.totalCents > 0);
  });

  it("handles passenger registration, duplicate rejection, and auth guards", async () => {
    const unauthMe = await app.inject({ method: "GET", url: "/api/auth/me" });
    assert.equal(unauthMe.statusCode, 401);

    const regRes = await app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: {
        fullName: "Test Traveler",
        email: passengerEmail,
        password: "Password123!",
        phone: "+251911223344",
        passportNumber: "EP9988776",
        role: "ADMIN", // Should be ignored; backend forces PASSENGER
      },
    });
    assert.equal(regRes.statusCode, 201);
    assert.equal(regRes.json().user.role, "PASSENGER");
    passengerCookie = extractCookie(regRes.headers["set-cookie"]);

    const dupRes = await app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: {
        fullName: "Duplicate Traveler",
        email: passengerEmail,
        password: "Password123!",
      },
    });
    assert.equal(dupRes.statusCode, 409);

    const meRes = await app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: passengerCookie },
    });
    assert.equal(meRes.statusCode, 200);
    assert.equal(meRes.json().user.email, passengerEmail);
  });

  it("blocks unauthenticated bookings and supports hold -> conflict -> pay -> cancel", async () => {
    const unauthHold = await app.inject({
      method: "POST",
      url: "/api/bookings/hold",
      payload: {
        flightId: targetFlightId,
        passengers: [
          {
            passengerName: "No Auth",
            passportNumber: "EP111111",
            seatNumber: targetSeat,
          },
        ],
      },
    });
    assert.equal(unauthHold.statusCode, 401);

    const holdRes = await app.inject({
      method: "POST",
      url: "/api/bookings/hold",
      headers: { cookie: passengerCookie },
      payload: {
        flightId: targetFlightId,
        passengers: [
          {
            passengerName: "Test Traveler",
            passportNumber: "EP9988776",
            seatNumber: targetSeat,
          },
        ],
      },
    });
    assert.equal(holdRes.statusCode, 201);
    const held = holdRes.json().booking;
    heldBookingCode = held.bookingCode;
    assert.equal(held.status, "HELD");
    assert.ok(held.totalAmountCents > 0);

    // Double-booking the same seat must fail with 409
    const conflictRes = await app.inject({
      method: "POST",
      url: "/api/bookings/hold",
      headers: { cookie: passengerCookie },
      payload: {
        flightId: targetFlightId,
        passengers: [
          {
            passengerName: "Second Traveler",
            passportNumber: "EP222222",
            seatNumber: targetSeat,
          },
        ],
      },
    });
    assert.equal(conflictRes.statusCode, 409);

    // Pay for the held booking
    const payRes = await app.inject({
      method: "POST",
      url: `/api/bookings/${heldBookingCode}/pay`,
      headers: { cookie: passengerCookie },
      payload: { method: "CREDIT_CARD" },
    });
    assert.equal(payRes.statusCode, 200);
    assert.equal(payRes.json().booking.status, "CONFIRMED");
    assert.equal(payRes.json().booking.payment.status, "COMPLETED");

    // Verify it appears in My Bookings
    const listRes = await app.inject({
      method: "GET",
      url: "/api/bookings",
      headers: { cookie: passengerCookie },
    });
    assert.equal(listRes.statusCode, 200);
    assert.ok(
      listRes.json().bookings.some((b: { bookingCode: string }) => b.bookingCode === heldBookingCode),
    );

    // Cancel and refund; seat should be released immediately
    const cancelRes = await app.inject({
      method: "POST",
      url: `/api/bookings/${heldBookingCode}/cancel`,
      headers: { cookie: passengerCookie },
    });
    assert.equal(cancelRes.statusCode, 200);
    assert.equal(cancelRes.json().booking.status, "REFUNDED");

    const rebookRes = await app.inject({
      method: "POST",
      url: "/api/bookings/hold",
      headers: { cookie: passengerCookie },
      payload: {
        flightId: targetFlightId,
        passengers: [
          {
            passengerName: "Rebook Traveler",
            passportNumber: "EP333333",
            seatNumber: targetSeat,
          },
        ],
      },
    });
    assert.equal(rebookRes.statusCode, 201);
  });

  it("enforces admin/staff RBAC and supports operations endpoints", async () => {
    // Passenger cannot access admin endpoints
    const forbiddenOverview = await app.inject({
      method: "GET",
      url: "/api/admin/overview",
      headers: { cookie: passengerCookie },
    });
    assert.equal(forbiddenOverview.statusCode, 403);

    // Login as seeded admin
    const adminLogin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: {
        email: "admin@skybound.aero",
        password: "Admin123!",
      },
    });
    assert.equal(adminLogin.statusCode, 200);
    adminCookie = extractCookie(adminLogin.headers["set-cookie"]);

    // Login as seeded staff member
    const staffLogin = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: {
        email: "captain.abebe@skybound.aero",
        password: "Crew123!",
      },
    });
    assert.equal(staffLogin.statusCode, 200);
    staffCookie = extractCookie(staffLogin.headers["set-cookie"]);

    // Staff can read overview, but only ADMIN can add new staff
    const staffOverview = await app.inject({
      method: "GET",
      url: "/api/admin/overview",
      headers: { cookie: staffCookie },
    });
    assert.equal(staffOverview.statusCode, 200);

    const staffCreateAttempt = await app.inject({
      method: "POST",
      url: "/api/admin/staff",
      headers: { cookie: staffCookie },
      payload: {
        fullName: "Blocked Staff",
        email: staffEmail,
        phone: "+251900000000",
        jobTitle: "Flight Attendant",
      },
    });
    assert.equal(staffCreateAttempt.statusCode, 403);

    // Admin can list aircraft, create a flight, update status, create staff, assign crew
    const aircraftRes = await app.inject({
      method: "GET",
      url: "/api/admin/aircraft",
      headers: { cookie: adminCookie },
    });
    assert.equal(aircraftRes.statusCode, 200);
    const aircraftId = aircraftRes.json().aircraft[0].id as string;

    const dep = new Date();
    dep.setUTCDate(dep.getUTCDate() + 10);
    const createFlightRes = await app.inject({
      method: "POST",
      url: "/api/admin/flights",
      headers: { cookie: adminCookie },
      payload: {
        flightNumber: testFlightNumber,
        airline: "SkyBound Airways",
        originCode: "ADD",
        destinationCode: "DXB",
        aircraftId,
        departureTime: dep.toISOString(),
        durationMinutes: 250,
        scope: "INTERNATIONAL",
        basePriceDollars: 450,
      },
    });
    assert.equal(createFlightRes.statusCode, 201);
    createdFlightId = createFlightRes.json().flight.id;

    const batchRes = await app.inject({
      method: "PATCH",
      url: "/api/admin/flights/status",
      headers: { cookie: adminCookie },
      payload: {
        flightIds: [createdFlightId],
        status: "DELAYED",
      },
    });
    assert.equal(batchRes.statusCode, 200);
    const updatedFlight = batchRes
      .json()
      .flights.find((f: { id: string; status: string }) => f.id === createdFlightId);
    assert.equal(updatedFlight.status, "DELAYED");

    const createStaffRes = await app.inject({
      method: "POST",
      url: "/api/admin/staff",
      headers: { cookie: adminCookie },
      payload: {
        fullName: "Test Crew Member",
        email: staffEmail,
        phone: "+251911556677",
        jobTitle: "Flight Attendant",
      },
    });
    assert.equal(createStaffRes.statusCode, 201);
    createdStaffId = createStaffRes.json().staff.id;

    const crewRes = await app.inject({
      method: "POST",
      url: "/api/admin/crew",
      headers: { cookie: adminCookie },
      payload: {
        flightId: createdFlightId,
        staffId: createdStaffId,
        assignedRole: "Cabin Crew",
      },
    });
    assert.equal(crewRes.statusCode, 200);
    assert.ok(
      crewRes
        .json()
        .assignments.some(
          (a: { flightId: string; staffId: string }) =>
            a.flightId === createdFlightId && a.staffId === createdStaffId,
        ),
    );

    const bookingsRes = await app.inject({
      method: "GET",
      url: "/api/admin/bookings",
      headers: { cookie: adminCookie },
    });
    assert.equal(bookingsRes.statusCode, 200);
    assert.ok(Array.isArray(bookingsRes.json().bookings));
  });
});
