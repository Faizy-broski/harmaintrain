/** Today's date (or today + offset days) as YYYY-MM-DD in Saudi time, which is HHR's timezone. */
export function saudiDateISO(offsetDays = 0): string {
  const now = new Date(Date.now() + offsetDays * 86_400_000);
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
}
