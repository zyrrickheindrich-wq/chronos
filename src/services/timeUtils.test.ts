import { isValidTimeRange, overlaps, timeToMinutes } from './timeUtils';

test('timeToMinutes converts HH:MM to minutes', () => {
  expect(timeToMinutes('00:00')).toBe(0);
  expect(timeToMinutes('01:30')).toBe(90);
  expect(timeToMinutes('23:59')).toBe(23 * 60 + 59);
});

test('isValidTimeRange returns true only when start < end', () => {
  expect(isValidTimeRange('09:00', '10:00')).toBe(true);
  expect(isValidTimeRange('10:00', '10:00')).toBe(false);
  expect(isValidTimeRange('11:00', '10:00')).toBe(false);
});

test('overlaps implements (startA < endB) && (startB < endA)', () => {
  expect(overlaps('09:00', '10:00', '10:00', '11:00')).toBe(false);
  expect(overlaps('09:00', '10:00', '09:30', '09:45')).toBe(true);
  expect(overlaps('09:00', '10:00', '08:00', '09:01')).toBe(true);
});
