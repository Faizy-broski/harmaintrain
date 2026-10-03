// Station codes match `STATIONS` in components/BookingWidget.tsx.
// Order follows the line from Makkah to Madinah and matches HHR's own station ids (1-5).
export const STATION_CODES = ["MAK", "JED", "KAIA", "KAEC", "MAD"] as const;

export type StationCode = (typeof STATION_CODES)[number];

export function isStationCode(value: string): value is StationCode {
  return (STATION_CODES as readonly string[]).includes(value);
}

export function toHhrStationId(code: StationCode): number {
  return STATION_CODES.indexOf(code) + 1;
}

export function fromHhrStationId(id: number): StationCode | null {
  return STATION_CODES[id - 1] ?? null;
}

// Position along the line, used to check whether two journeys share a segment.
export function stationIndex(code: StationCode): number {
  return STATION_CODES.indexOf(code);
}
