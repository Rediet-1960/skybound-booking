import { BookingStatus, TicketStatus } from "@prisma/client";
import { prisma } from "./prisma.js";

/**
 * Releases any 15-minute seat holds whose holdExpiresAt timestamp has passed.
 * Clearing `activeSeatKey` to null frees those seats immediately in SQLite.
 */
export async function expireStaleHolds(flightId?: string): Promise<number> {
  const now = new Date();
  const expiredBookings = await prisma.booking.findMany({
    where: {
      status: BookingStatus.HELD,
      holdExpiresAt: { lte: now },
      ...(flightId ? { flightId } : {}),
    },
    select: { id: true },
  });

  if (expiredBookings.length === 0) {
    return 0;
  }

  const bookingIds = expiredBookings.map((b) => b.id);

  await prisma.$transaction([
    prisma.booking.updateMany({
      where: { id: { in: bookingIds } },
      data: { status: BookingStatus.EXPIRED },
    }),
    prisma.ticket.updateMany({
      where: { bookingId: { in: bookingIds } },
      data: {
        status: TicketStatus.CANCELLED,
        activeSeatKey: null,
      },
    }),
  ]);

  return bookingIds.length;
}
