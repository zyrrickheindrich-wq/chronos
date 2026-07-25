export function timeToMinutes(t: string) {
  const [h, m] = t.split(':').map((x) => Number(x));
  return h * 60 + m;
}

export function isValidTimeRange(startTime: string, endTime: string) {
  return timeToMinutes(startTime) < timeToMinutes(endTime);
}

export function overlaps(startA: string, endA: string, startB: string, endB: string) {
  return timeToMinutes(startA) < timeToMinutes(endB) && timeToMinutes(startB) < timeToMinutes(endA);
}
