import { createEvents, EventAttributes } from "ics";

export function buildIcsEvent(params: {
  startAt: Date;
  durationMinutes: number;
  title: string;
  description: string;
  location: string;
}): string {
  const start = params.startAt;
  const event: EventAttributes = {
    title: params.title,
    description: params.description,
    location: params.location,
    start: [
      start.getFullYear(),
      start.getMonth() + 1,
      start.getDate(),
      start.getHours(),
      start.getMinutes()
    ],
    duration: { minutes: params.durationMinutes },
    status: "CONFIRMED",
    busyStatus: "BUSY"
  };

  const { error, value } = createEvents([event]);
  if (error || !value) {
    throw new Error("Failed to generate ICS");
  }

  return value;
}
