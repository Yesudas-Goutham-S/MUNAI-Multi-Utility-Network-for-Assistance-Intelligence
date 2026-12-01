import type { LocalityName } from "../services/types";

export const PILOT_CENTER: [number, number] = [12.961, 80.213];
export const PILOT_ZOOM = 13;

export const PILOT_BOUNDS: [[number, number], [number, number]] = [
  [12.937, 80.198],
  [12.984, 80.228],
];

export const LOCALITY_BOUNDS: Record<LocalityName, { center: [number, number]; zoom: number }> = {
  Velachery: { center: [12.978, 80.221], zoom: 15 },
  Pallikaranai: { center: [12.948, 80.214], zoom: 14 },
  Madipakkam: { center: [12.965, 80.204], zoom: 15 },
};
