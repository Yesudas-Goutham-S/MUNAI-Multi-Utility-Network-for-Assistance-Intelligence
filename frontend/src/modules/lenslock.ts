import type { RoadSegment } from "../services/types";

export function roadStrokeColor(segment: RoadSegment): string {
  if (segment.simulated_closed || segment.status === "blocked") {
    return "#B84D42"; // Closed: muted red
  }
  if (segment.status === "restricted") {
    return "#C47B55"; // Restricted: clay
  }
  if (segment.status === "uncertain") {
    return "#737B45"; // Uncertain: olive
  }
  return "#43805B"; // Accessible: muted forest green
}

export function formatPct(value: number): string {
  return `${Math.round(value * 100)}%`;
}
