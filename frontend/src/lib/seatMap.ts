import type { CabinClass, CabinLayout } from "../types/airline";

export interface SeatSlot {
  seatNumber: string;
  row: number;
  column: string;
  cabinClass: CabinClass;
  isTaken: boolean;
  isWindow: boolean;
}

export function generateSeatGrid(
  layout: CabinLayout,
  takenSeats: string[],
): SeatSlot[] {
  const taken = new Set(takenSeats);
  const slots: SeatSlot[] = [];

  const sections: Array<{ cabin: CabinClass; rows: number[]; columns: string[] }> = [
    { cabin: "FIRST", ...layout.first },
    { cabin: "BUSINESS", ...layout.business },
    { cabin: "ECONOMY", ...layout.economy },
  ];

  for (const section of sections) {
    for (const row of section.rows) {
      section.columns.forEach((col, index) => {
        const seatNumber = `${row}${col}`;
        const isWindow = index === 0 || index === section.columns.length - 1;
        slots.push({
          seatNumber,
          row,
          column: col,
          cabinClass: section.cabin,
          isTaken: taken.has(seatNumber),
          isWindow,
        });
      });
    }
  }

  return slots;
}
