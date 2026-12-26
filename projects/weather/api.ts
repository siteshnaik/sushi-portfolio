// Open-Meteo requests and reply checking. All times are the city's local time without an offset,
// so they are only ever handled as text.

export interface Place {
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface Hour {
  time: string;
  temp: number;
  code: number;
  rain: number | null;
  isDay: boolean;
}

export interface Day {
  date: string;
  code: number;
  max: number;
  min: number;
  rain: number | null;
}

/** Metric throughout: °C and km/h. */
export interface Forecast {
  now: { time: string; temp: number; feels: number; humidity: number; wind: number; code: number; isDay: boolean };
  hours: Hour[];
  days: Day[];
}

export type Problem = 'network' | 'http' | 'timeout' | 'malformed';

export class WeatherError extends Error {
  constructor(readonly problem: Problem) {
    super(problem);
  }
}

export const TIMEOUT_MS = 8000;
export const HOURS_SHOWN = 12;

const malformed = () => new WeatherError('malformed');

function record(value: unknown) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw malformed();
  return value as Record<string, unknown>;
}

function number(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw malformed();
  return value;
}

const chance = (value: unknown) => (value === null ? null : number(value));

function text(value: unknown, pattern = /./) {
  if (typeof value !== 'string' || !pattern.test(value)) throw malformed();
  return value;
}

const DATE = /^\d{4}-\d\d-\d\d$/;
const DATE_TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;

/** The parallel arrays of an `hourly` or `daily` block, checked to be the same length. */
function columns<K extends string>(block: unknown, keys: readonly K[]) {
  const source = record(block);
  const time = source.time;
  if (!Array.isArray(time) || time.length === 0) throw malformed();
  for (const key of keys) {
    const column = source[key];
    if (!Array.isArray(column) || column.length !== time.length) throw malformed();
  }
  return source as Record<K | 'time', unknown[]>;
}

export function parsePlace(value: unknown): Place {
  const place = record(value);
  const optional = (v: unknown) => (typeof v === 'string' ? v : '');
  const latitude = number(place.latitude);
  const longitude = number(place.longitude);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) throw malformed();
  return {
    name: text(place.name),
    region: optional(place.region ?? place.admin1),
    country: optional(place.country),
    latitude,
    longitude,
  };
}

/** The reply has no `results` key when nothing is found. */
export function parsePlaces(reply: unknown): Place[] {
  const body = record(reply);
  if (body.results === undefined) {
    if (typeof body.generationtime_ms !== 'number') throw malformed();
    return [];
  }
  if (!Array.isArray(body.results)) throw malformed();
  return body.results.map(parsePlace);
}

export function parseForecast(reply: unknown): Forecast {
  const body = record(reply);
  const current = record(body.current);
  const now = {
    time: text(current.time, DATE_TIME),
    temp: number(current.temperature_2m),
    feels: number(current.apparent_temperature),
    humidity: number(current.relative_humidity_2m),
    wind: number(current.wind_speed_10m),
    code: number(current.weather_code),
    isDay: number(current.is_day) === 1,
  };

  const hourly = columns(body.hourly, ['temperature_2m', 'weather_code', 'precipitation_probability', 'is_day']);
  const thisHour = `${now.time.slice(0, 13)}:00`;
  const start = hourly.time.findIndex((time) => text(time, DATE_TIME) >= thisHour);
  if (start < 0) throw malformed();
  const hours = hourly.time.slice(start, start + HOURS_SHOWN).map((time, offset) => {
    const i = start + offset;
    return {
      time: text(time, DATE_TIME),
      temp: number(hourly.temperature_2m[i]),
      code: number(hourly.weather_code[i]),
      rain: chance(hourly.precipitation_probability[i]),
      isDay: number(hourly.is_day[i]) === 1,
    };
  });

  const daily = columns(body.daily, ['weather_code', 'temperature_2m_max', 'temperature_2m_min', 'precipitation_probability_max']);
  const days = daily.time.map((date, i) => ({
    date: text(date, DATE),
    code: number(daily.weather_code[i]),
    max: number(daily.temperature_2m_max[i]),
    min: number(daily.temperature_2m_min[i]),
    rain: chance(daily.precipitation_probability_max[i]),
  }));

  return { now, hours, days };
}

export function searchUrl(query: string) {
  const params = new URLSearchParams({ name: query, count: '6', language: 'en', format: 'json' });
  return `https://geocoding-api.open-meteo.com/v1/search?${params}`;
}

export function forecastUrl({ latitude, longitude }: Place) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m',
    hourly: 'temperature_2m,weather_code,precipitation_probability,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: '7',
  });
  return `https://api.open-meteo.com/v1/forecast?${params}`;
}

/** Fetches JSON. `signal` cancels an outdated request; a slow one gives up by itself. */
export async function getJson(url: string, signal: AbortSignal): Promise<unknown> {
  const request = new AbortController();
  const cancel = () => request.abort();
  signal.addEventListener('abort', cancel);
  if (signal.aborted) cancel();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    cancel();
  }, TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: request.signal });
    if (!response.ok) throw new WeatherError('http');
    return await response.json();
  } catch (error) {
    if (error instanceof WeatherError) throw error;
    if (timedOut) throw new WeatherError('timeout');
    throw new WeatherError(error instanceof SyntaxError ? 'malformed' : 'network');
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  }
}
