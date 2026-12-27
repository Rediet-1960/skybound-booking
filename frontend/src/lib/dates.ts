export function getTodayDateInput(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

export function getTomorrowDateInput(daysAhead = 1): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}
