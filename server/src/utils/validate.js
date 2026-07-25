export function isNonEmptyString(v, min = 1) {
  return typeof v === "string" && v.trim().length >= min;
}

export function isInt(v) {
  return Number.isInteger(v);
}

export function isPositiveInt(v) {
  return isInt(v) && v > 0;
}

export function isISODate(v) {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

export function isTimeHHMM(v) {
  return typeof v === "string" && /^([01]\d|2[0-3]):([0-5]\d)$/.test(v);
}

export function timeToMinutes(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function assert(cond, code, message, details) {
  if (!cond) {
    const err = new Error(message);
    err.status = code;
    err.details = details;
    throw err;
  }
}
