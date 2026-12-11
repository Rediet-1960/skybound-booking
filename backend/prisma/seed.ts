import "dotenv/config";
import { PrismaClient, UserRole, AircraftStatus, FlightScope, FlightStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function addDays(base: Date, days: number, hourUtc: number, minuteUtc = 0): Date {
  const date = new Date(base);
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hourUtc, minuteUtc, 0, 0);
  return date;
}

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

async function main() {
  console.log("Seeding SkyBound database...");

  // Clear existing data in dependency order so seeding is idempotent
  await prisma.payment.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.flightCrew.deleteMany();
  await prisma.flight.deleteMany();
  await prisma.aircraft.deleteMany();
  await prisma.airport.deleteMany();
  await prisma.user.deleteMany();

  // 1. Seed Users (Admin, Crew, and Sample Passenger)
  const adminPassword = await bcrypt.hash("Admin123!", 10);
  const staffPassword = await bcrypt.hash("Crew123!", 10);
  const passengerPassword = await bcrypt.hash("Passenger123!", 10);

  await prisma.user.create({
    data: {
      email: "admin@skybound.aero",
      passwordHash: adminPassword,
      fullName: "System Administrator",
      role: UserRole.ADMIN,
      jobTitle: "Operations Director",
      phone: "+251911000001",
    },
  });

  const pilot = await prisma.user.create({
    data: {
      email: "captain.abebe@skybound.aero",
      passwordHash: staffPassword,
      fullName: "Capt. Abebe Bekele",
      role: UserRole.STAFF,
      jobTitle: "Senior Captain",
      phone: "+251911000002",
    },
  });

  const firstOfficer = await prisma.user.create({
    data: {
      email: "sara.tadesse@skybound.aero",
      passwordHash: staffPassword,
      fullName: "Sara Tadesse",
      role: UserRole.STAFF,
      jobTitle: "First Officer",
      phone: "+251911000003",
    },
  });

  const cabinLead = await prisma.user.create({
    data: {
      email: "daniel.kebede@skybound.aero",
      passwordHash: staffPassword,
      fullName: "Daniel Kebede",
      role: UserRole.STAFF,
      jobTitle: "Purser / Cabin Lead",
      phone: "+251911000004",
    },
  });

  await prisma.user.create({
    data: {
      email: "passenger@skybound.aero",
      passwordHash: passengerPassword,
      fullName: "Liya Mekonnen",
      role: UserRole.PASSENGER,
      phone: "+251922112233",
      passportNumber: "EP4928172",
      address: "Bole Sub-City, Addis Ababa",
    },
  });

  // 2. Seed Airports
  const airportsData = [
    {
      code: "ADD",
      name: "Addis Ababa Bole International Airport",
      city: "Addis Ababa",
      country: "Ethiopia",
      timezone: "Africa/Addis_Ababa",
    },
    {
      code: "LHR",
      name: "Heathrow Airport",
      city: "London",
      country: "United Kingdom",
      timezone: "Europe/London",
    },
    {
      code: "JFK",
      name: "John F. Kennedy International Airport",
      city: "New York",
      country: "United States",
      timezone: "America/New_York",
    },
    {
      code: "DXB",
      name: "Dubai International Airport",
      city: "Dubai",
      country: "United Arab Emirates",
      timezone: "Asia/Dubai",
    },
    {
      code: "CAI",
      name: "Cairo International Airport",
      city: "Cairo",
      country: "Egypt",
      timezone: "Africa/Cairo",
    },
    {
      code: "BJR",
      name: "Bahir Dar Airport",
      city: "Bahir Dar",
      country: "Ethiopia",
      timezone: "Africa/Addis_Ababa",
    },
  ];

  const airports: Record<string, string> = {};
  for (const airport of airportsData) {
    const created = await prisma.airport.create({ data: airport });
    airports[created.code] = created.id;
  }

  // 3. Seed Aircraft with structured cabin layouts
  const widebodyLayout = JSON.stringify({
    first: { rows: [1, 2], columns: ["A", "D", "G", "K"] },
    business: { rows: [3, 4, 5, 6], columns: ["A", "C", "D", "G", "H", "K"] },
    economy: {
      rows: Array.from({ length: 16 }, (_, i) => i + 7),
      columns: ["A", "B", "C", "D", "E", "F"],
    },
  });

  const narrowbodyLayout = JSON.stringify({
    first: { rows: [], columns: [] },
    business: { rows: [1, 2, 3], columns: ["A", "C", "D", "F"] },
    economy: {
      rows: Array.from({ length: 15 }, (_, i) => i + 4),
      columns: ["A", "B", "C", "D", "E", "F"],
    },
  });

  const regionalLayout = JSON.stringify({
    first: { rows: [], columns: [] },
    business: { rows: [1, 2], columns: ["A", "C", "D", "F"] },
    economy: {
      rows: Array.from({ length: 12 }, (_, i) => i + 3),
      columns: ["A", "B", "C", "D"],
    },
  });

  const b787 = await prisma.aircraft.create({
    data: {
      registration: "ET-AOR",
      model: "Boeing 787-9 Dreamliner",
      manufacturer: "Boeing",
      totalSeats: 128,
      cabinLayout: widebodyLayout,
      status: AircraftStatus.OPERATIONAL,
    },
  });

  const a350 = await prisma.aircraft.create({
    data: {
      registration: "ET-AYB",
      model: "Airbus A350-900",
      manufacturer: "Airbus",
      totalSeats: 128,
      cabinLayout: widebodyLayout,
      status: AircraftStatus.OPERATIONAL,
    },
  });

  const b737 = await prisma.aircraft.create({
    data: {
      registration: "ET-AWN",
      model: "Boeing 737 MAX 8",
      manufacturer: "Boeing",
      totalSeats: 102,
      cabinLayout: narrowbodyLayout,
      status: AircraftStatus.OPERATIONAL,
    },
  });

  const q400 = await prisma.aircraft.create({
    data: {
      registration: "ET-AQD",
      model: "De Havilland Dash 8 Q400",
      manufacturer: "De Havilland",
      totalSeats: 56,
      cabinLayout: regionalLayout,
      status: AircraftStatus.OPERATIONAL,
    },
  });

  // 4. Seed Upcoming Flights (always relative to today)
  const today = new Date();

  const flightDefinitions = [
    {
      flightNumber: "SB-500",
      airline: "SkyBound Airways",
      origin: "ADD",
      dest: "JFK",
      aircraftId: b787.id,
      dep: addDays(today, 1, 22, 30),
      durationMins: 780,
      scope: FlightScope.INTERNATIONAL,
      basePriceCents: 89000,
    },
    {
      flightNumber: "SB-700",
      airline: "SkyBound Airways",
      origin: "ADD",
      dest: "LHR",
      aircraftId: a350.id,
      dep: addDays(today, 1, 9, 15),
      durationMins: 465,
      scope: FlightScope.INTERNATIONAL,
      basePriceCents: 72000,
    },
    {
      flightNumber: "SB-602",
      airline: "SkyBound Airways",
      origin: "ADD",
      dest: "DXB",
      aircraftId: b737.id,
      dep: addDays(today, 2, 11, 0),
      durationMins: 255,
      scope: FlightScope.INTERNATIONAL,
      basePriceCents: 41000,
    },
    {
      flightNumber: "SB-452",
      airline: "SkyBound Airways",
      origin: "ADD",
      dest: "CAI",
      aircraftId: b737.id,
      dep: addDays(today, 2, 14, 45),
      durationMins: 225,
      scope: FlightScope.INTERNATIONAL,
      basePriceCents: 36000,
    },
    {
      flightNumber: "SB-124",
      airline: "SkyBound Regional",
      origin: "ADD",
      dest: "BJR",
      aircraftId: q400.id,
      dep: addDays(today, 1, 7, 30),
      durationMins: 65,
      scope: FlightScope.DOMESTIC,
      basePriceCents: 11500,
    },
    {
      flightNumber: "SB-701",
      airline: "SkyBound Airways",
      origin: "LHR",
      dest: "ADD",
      aircraftId: a350.id,
      dep: addDays(today, 4, 21, 0),
      durationMins: 455,
      scope: FlightScope.INTERNATIONAL,
      basePriceCents: 74000,
    },
    {
      flightNumber: "SB-603",
      airline: "SkyBound Airways",
      origin: "DXB",
      dest: "ADD",
      aircraftId: b737.id,
      dep: addDays(today, 5, 4, 20),
      durationMins: 260,
      scope: FlightScope.INTERNATIONAL,
      basePriceCents: 42000,
    },
  ];

  for (const def of flightDefinitions) {
    const flight = await prisma.flight.create({
      data: {
        flightNumber: def.flightNumber,
        airline: def.airline,
        originAirportId: airports[def.origin]!,
        destinationAirportId: airports[def.dest]!,
        aircraftId: def.aircraftId,
        departureTime: def.dep,
        arrivalTime: addMinutes(def.dep, def.durationMins),
        scope: def.scope,
        basePriceCents: def.basePriceCents,
        status: FlightStatus.SCHEDULED,
      },
    });

    await prisma.flightCrew.createMany({
      data: [
        { flightId: flight.id, userId: pilot.id, assignedRole: "Captain" },
        { flightId: flight.id, userId: firstOfficer.id, assignedRole: "First Officer" },
        { flightId: flight.id, userId: cabinLead.id, assignedRole: "Cabin Lead" },
      ],
    });
  }

  console.log("Seed complete: 5 users, 6 airports, 4 aircraft, 7 upcoming flights.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
