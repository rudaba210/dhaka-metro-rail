export const officialTimetableUrl = "https://dmtcl.gov.bd/pages/static-pages/6922df5f933eb65569e218ed";
export const timetableChecked = "9 Dec 2026";

export const serviceDays = { weekday: "Sunday–Thursday", friday: "Friday", saturday: "Saturday" } as const;
export type ServiceDay = keyof typeof serviceDays;
export type Direction = "southbound" | "northbound";
export const directions = {
  southbound: "Uttara North → Motijheel",
  northbound: "Motijheel → Uttara North",
} as const;

type Band = readonly [from: string, until: string, interval: number];

// DMTCL's terminal headway table read directly on 9 Dec 2026.
export const timetable: Record<ServiceDay, Record<Direction, readonly Band[]>> = {
  weekday: {
    southbound: [
      ["06:30", "07:10", 20], ["07:11", "07:30", 10], ["07:31", "08:10", 8],
      ["08:11", "10:00", 5], ["10:01", "11:06", 6], ["11:07", "15:54", 8],
      ["15:55", "16:30", 6], ["16:31", "19:05", 5], ["19:06", "20:11", 6],
      ["20:12", "21:06", 8], ["21:07", "21:33", 15], ["21:34", "21:50", 20],
    ],
    northbound: [
      ["07:15", "08:04", 10], ["08:05", "08:45", 8], ["08:46", "10:35", 5],
      ["10:36", "11:41", 6], ["11:42", "16:29", 8], ["16:30", "17:05", 6],
      ["17:06", "19:40", 5], ["19:41", "20:46", 6], ["20:47", "21:26", 8],
      ["21:27", "21:45", 10], ["21:46", "22:30", 15],
    ],
  },
  friday: {
    southbound: [
      ["15:00", "16:36", 8], ["16:37", "18:42", 6], ["18:43", "20:18", 8],
      ["20:19", "21:00", 10], ["21:01", "21:30", 15], ["21:31", "21:50", 20],
    ],
    northbound: [
      ["15:20", "17:11", 8], ["17:12", "19:17", 6], ["19:18", "20:53", 8],
      ["20:54", "21:40", 10], ["21:41", "22:10", 15], ["22:11", "22:30", 20],
    ],
  },
  saturday: {
    southbound: [
      ["06:30", "07:25", 20], ["07:26", "07:49", 12], ["07:50", "08:39", 10],
      ["08:40", "10:39", 8], ["10:40", "15:29", 10], ["15:30", "16:25", 8],
      ["16:26", "18:55", 6], ["18:56", "19:51", 8], ["19:52", "21:30", 15],
      ["21:31", "21:50", 20],
    ],
    northbound: [
      ["07:15", "08:24", 12], ["08:25", "09:14", 10], ["09:15", "11:14", 8],
      ["11:15", "16:04", 10], ["16:05", "17:00", 8], ["17:01", "19:30", 6],
      ["19:31", "20:26", 8], ["20:27", "21:40", 10], ["21:41", "22:10", 15],
      ["22:11", "22:30", 20],
    ],
  },
};

const minute = 60_000;
const dhakaOffset = 6 * 60 * minute;
const dateBits = (time: number) => new Date(time + dhakaOffset);

export function getServiceDay(time: number): ServiceDay {
  const day = dateBits(time).getUTCDay();
  return day === 5 ? "friday" : day === 6 ? "saturday" : "weekday";
}

export function terminalHours(day: ServiceDay, direction: Direction) {
  const bands = timetable[day][direction];
  return { first: bands[0][0], last: bands[bands.length - 1][1] };
}

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

function terminalDepartures(bands: readonly Band[]) {
  const schedule: number[] = [];
  for (const [from, until, interval] of bands) {
    const start = toMinutes(from);
    const end = toMinutes(until);
    const prior = schedule[schedule.length - 1] ?? start - interval;
    for (let time = Math.max(start, prior + interval); time <= end; time += interval) schedule.push(time);
  }

  const [, end, interval] = bands[bands.length - 1];
  const last = toMinutes(end);
  const estimatedLast = schedule[schedule.length - 1];
  if (estimatedLast !== last) {
    if (last - estimatedLast < interval / 2) schedule.pop();
    schedule.push(last);
  }
  return schedule;
}

export function nextDepartures(now: number, direction: Direction, stopsFromTerminal: number) {
  const local = dateBits(now);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - dhakaOffset;
  const stationOffset = Math.round(stopsFromTerminal * 2.5) * minute;

  return [midnight, midnight + 24 * 60 * minute].flatMap((day, index) =>
    terminalDepartures(timetable[getServiceDay(day)][direction])
      .map(departure => ({ time: day + departure * minute + stationOffset, tomorrow: index === 1 })),
  ).filter(({ time }) => time >= now).slice(0, 3);
}
