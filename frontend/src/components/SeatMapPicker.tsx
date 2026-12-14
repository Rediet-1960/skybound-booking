import { Fragment, useMemo } from "react";
import { Check, Lock } from "lucide-react";
import type { CabinClass, CabinLayout } from "../types/airline";
import { CABIN_LABELS, calculateSeatFare, formatMoney } from "../lib/pricing";
import { generateSeatGrid, type SeatSlot } from "../lib/seatMap";

export interface AssignedSeat {
  seatNumber: string;
  cabinClass: CabinClass;
}

interface SeatMapPickerProps {
  cabinLayout: CabinLayout;
  takenSeats: string[];
  basePriceCents: number;
  selectedSeats: Array<AssignedSeat | null>;
  activePassengerIndex: number;
  onSelectSeat: (seatNumber: string, cabinClass: CabinClass) => void;
}

const CABIN_ORDER: CabinClass[] = ["FIRST", "BUSINESS", "ECONOMY"];

const CABIN_BADGE_COLORS: Record<CabinClass, string> = {
  FIRST: "bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100",
  BUSINESS: "bg-indigo-50 border-indigo-300 text-indigo-900 hover:bg-indigo-100",
  ECONOMY: "bg-white border-slate-300 text-slate-800 hover:border-sky-400 hover:bg-sky-50",
};

export default function SeatMapPicker({
  cabinLayout,
  takenSeats,
  basePriceCents,
  selectedSeats,
  activePassengerIndex,
  onSelectSeat,
}: SeatMapPickerProps) {
  const allSlots = useMemo(
    () => generateSeatGrid(cabinLayout, takenSeats),
    [cabinLayout, takenSeats],
  );

  // Map seatNumber -> 1-based passenger index (e.g. "12A" -> 1 for P1)
  const selectedByPassenger = useMemo(() => {
    const map = new Map<string, number>();
    selectedSeats.forEach((seat, idx) => {
      if (seat) map.set(seat.seatNumber, idx + 1);
    });
    return map;
  }, [selectedSeats]);

  return (
    <div className="space-y-6">
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 rounded-md border border-slate-300 bg-white inline-block" />
          <span className="text-slate-600">Economy</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 rounded-md border border-indigo-300 bg-indigo-50 inline-block" />
          <span className="text-slate-600">Business</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 rounded-md border border-amber-300 bg-amber-50 inline-block" />
          <span className="text-slate-600">First Class</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 rounded-md bg-sky-600 inline-flex items-center justify-center text-white">
            <Check className="w-3 h-3" />
          </span>
          <span className="font-medium text-slate-800">Selected</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-5 h-5 rounded-md bg-slate-200 border border-slate-300 inline-flex items-center justify-center text-slate-400">
            <Lock className="w-3 h-3" />
          </span>
          <span className="text-slate-500">Occupied</span>
        </div>
      </div>

      {/* Fuselage Seat Map */}
      <div className="rounded-3xl border-2 border-slate-200 bg-slate-50/70 p-4 sm:p-6 overflow-x-auto">
        <div className="min-w-[340px] max-w-md mx-auto space-y-6">
          <div className="text-center text-xs font-semibold uppercase tracking-widest text-slate-400 pb-2 border-b border-slate-200">
            Front of Aircraft (Cockpit)
          </div>

          {CABIN_ORDER.map((cabin) => {
            const cabinSlots = allSlots.filter((s) => s.cabinClass === cabin);
            if (cabinSlots.length === 0) return null;

            const rows = groupSlotsByRow(cabinSlots);
            const columns = rows[0]?.slots.map((s) => s.column) ?? [];
            const aisleAfterIndex = Math.floor(columns.length / 2) - 1;
            const fare = calculateSeatFare(basePriceCents, cabin);

            return (
              <div key={cabin} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {CABIN_LABELS[cabin]}
                  </span>
                  <span className="text-xs font-semibold text-sky-700">
                    {formatMoney(fare.totalCents)} / seat
                  </span>
                </div>

                {/* Column Letters */}
                <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-400">
                  <span className="w-7" />
                  {columns.map((col, idx) => (
                    <Fragment key={col}>
                      <span className="w-9 text-center">{col}</span>
                      {idx === aisleAfterIndex && <span className="w-5" />}
                    </Fragment>
                  ))}
                </div>

                {/* Rows */}
                <div className="space-y-1.5">
                  {rows.map(({ rowNumber, slots }) => (
                    <div
                      key={rowNumber}
                      className="flex items-center justify-center gap-1.5"
                    >
                      <span className="w-7 text-right pr-1.5 text-xs font-medium text-slate-400">
                        {rowNumber}
                      </span>
                      {slots.map((slot, idx) => {
                        const ownerNum = selectedByPassenger.get(slot.seatNumber);
                        const isOwnedByActive = ownerNum === activePassengerIndex + 1;
                        const isSelected = ownerNum !== undefined;

                        return (
                          <Fragment key={slot.seatNumber}>
                            <button
                              type="button"
                              disabled={slot.isTaken}
                              onClick={() => onSelectSeat(slot.seatNumber, slot.cabinClass)}
                              title={
                                slot.isTaken
                                  ? `Seat ${slot.seatNumber} is occupied`
                                  : `Seat ${slot.seatNumber} · ${CABIN_LABELS[slot.cabinClass]} (${formatMoney(fare.totalCents)})`
                              }
                              className={`w-9 h-9 rounded-lg border text-xs font-semibold transition-all flex items-center justify-center ${
                                slot.isTaken
                                  ? "bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed"
                                  : isSelected
                                    ? isOwnedByActive
                                      ? "bg-sky-600 border-sky-700 text-white shadow-sm ring-2 ring-sky-300 cursor-pointer"
                                      : "bg-sky-500 border-sky-600 text-white cursor-pointer"
                                    : `${CABIN_BADGE_COLORS[slot.cabinClass]} cursor-pointer`
                              }`}
                            >
                              {slot.isTaken ? (
                                <Lock className="w-3.5 h-3.5" />
                              ) : isSelected ? (
                                `P${ownerNum}`
                              ) : (
                                slot.seatNumber
                              )}
                            </button>
                            {idx === aisleAfterIndex && (
                              <span className="w-5 text-center text-[10px] text-slate-300 select-none">
                                |
                              </span>
                            )}
                          </Fragment>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function groupSlotsByRow(
  slots: SeatSlot[],
): Array<{ rowNumber: number; slots: SeatSlot[] }> {
  const byRow = new Map<number, SeatSlot[]>();
  for (const slot of slots) {
    const existing = byRow.get(slot.row) ?? [];
    existing.push(slot);
    byRow.set(slot.row, existing);
  }
  return Array.from(byRow.entries()).map(([rowNumber, rowSlots]) => ({
    rowNumber,
    slots: rowSlots,
  }));
}
