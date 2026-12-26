import { afterEach, beforeEach, describe as group, expect, it, vi } from 'vitest';
import { forecastUrl, getJson, parseForecast, parsePlaces, searchUrl, TIMEOUT_MS } from './api';
import { clock, degrees, describe, weekday, windSpeed } from './format';
import { readCity, readUnit, saveCity } from './memory';

const bergen = { name: 'Bergen', region: 'Vestland', country: 'Norway', latitude: 60.39, longitude: 5.32 };

const hourTimes = Array.from({ length: 48 }, (_, i) => `2026-12-${26 + Math.floor(i / 24)}T${String(i % 24).padStart(2, '0')}:00`);

const reply = () => ({
  timezone: 'Europe/Oslo',
  current: {
    time: '2026-12-26T14:45',
    temperature_2m: 4.2,
    apparent_temperature: 1,
    relative_humidity_2m: 80,
    wind_speed_10m: 16,
    weather_code: 61,
    is_day: 1,
  },
  hourly: {
    time: hourTimes,
    temperature_2m: hourTimes.map((_, i) => i),
    weather_code: hourTimes.map(() => 3),
    precipitation_probability: hourTimes.map(() => null),
    is_day: hourTimes.map(() => 0),
  },
  daily: {
    time: ['2026-12-26', '2026-12-27'],
    weather_code: [61, 0],
    temperature_2m_max: [5, 6],
    temperature_2m_min: [1, -2],
    precipitation_probability_max: [90, null],
  },
});

group('forecast replies', () => {
  it('starts the next hours at the current hour of the city', () => {
    const { hours, days, now } = parseForecast(reply());
    expect(hours).toHaveLength(12);
    expect(hours[0]).toMatchObject({ time: '2026-12-26T14:00', temp: 14, rain: null, isDay: false });
    expect(days[1]).toEqual({ date: '2026-12-27', code: 0, max: 6, min: -2, rain: null });
    expect(now.isDay).toBe(true);
  });

  it.each<[string, (r: ReturnType<typeof reply>) => unknown]>([
    ['an error body', () => ({ error: true, reason: 'bad' })],
    ['a list', () => []],
    ['a missing block', (r) => ({ ...r, daily: undefined })],
    ['uneven arrays', (r) => ({ ...r, hourly: { ...r.hourly, weather_code: [1] } })],
    ['text for a number', (r) => ({ ...r, current: { ...r.current, temperature_2m: '4' } })],
    ['a missing temperature', (r) => ({ ...r, daily: { ...r.daily, temperature_2m_max: [null, 6] } })],
    ['a time with an offset', (r) => ({ ...r, current: { ...r.current, time: '2026-12-26T14:45+01:00' } })],
    ['hours that are all past', (r) => ({ ...r, current: { ...r.current, time: '2027-01-01T00:00' } })],
  ])('rejects %s', (_, spoil) => {
    expect(() => parseForecast(spoil(reply()))).toThrow('malformed');
  });
});

group('place replies', () => {
  it('reads results, and none when the key is absent', () => {
    const { region, ...rest } = bergen;
    expect(parsePlaces({ results: [{ ...rest, admin1: region, id: 1 }], generationtime_ms: 1 })).toEqual([bergen]);
    expect(parsePlaces({ generationtime_ms: 0.4 })).toEqual([]);
  });

  it('rejects other shapes', () => {
    expect(() => parsePlaces({})).toThrow('malformed');
    expect(() => parsePlaces({ results: [{ name: 'X' }] })).toThrow('malformed');
  });

  it('asks in the documented form', () => {
    expect(searchUrl('São Paulo')).toContain('/v1/search?name=S%C3%A3o+Paulo&count=6');
    expect(forecastUrl(bergen)).toContain('timezone=auto');
  });
});

group('requests', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const hang = (_: string, { signal }: { signal: AbortSignal }) =>
    new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new DOMException('', 'AbortError'))));

  it('names each kind of failure', async () => {
    const signal = new AbortController().signal;
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline')));
    await expect(getJson('x', signal)).rejects.toThrow('network');
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('no', { status: 500 })));
    await expect(getJson('x', signal)).rejects.toThrow('http');
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('<html>')));
    await expect(getJson('x', signal)).rejects.toThrow('malformed');
    vi.stubGlobal('fetch', hang);
    const slow = expect(getJson('x', signal)).rejects.toThrow('timeout');
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS);
    await slow;
  });

  it('cancels an outdated request', async () => {
    vi.stubGlobal('fetch', hang);
    const outdated = new AbortController();
    const request = expect(getJson('x', outdated.signal)).rejects.toThrow();
    outdated.abort();
    await request;
  });
});

group('display', () => {
  it('converts units without showing minus zero', () => {
    expect(degrees(-0.2, 'c')).toBe('0°');
    expect(degrees(10, 'f')).toBe('50°');
    expect(windSpeed(16.09, 'f')).toBe('10 mph');
    expect(windSpeed(16.09, 'c')).toBe('16 km/h');
  });

  it('keeps the local time of the city', () => {
    expect(clock('2026-12-26T23:30')).toBe('23:30');
    expect(weekday('2026-12-26')).toBe('Sat');
  });

  it('describes weather codes', () => {
    expect(describe(95)).toEqual({ sky: 'storm', label: 'Thunderstorm' });
    expect(describe(1234).label).toBe('Unknown sky');
  });
});

group('memory', () => {
  beforeEach(() => localStorage.clear());

  it('remembers the city', () => {
    saveCity(bergen);
    expect(readCity()).toEqual(bergen);
  });

  it.each(['{', 'null', '[]', '{"name":"x","latitude":999,"longitude":0}'])('ignores corrupt data %s', (bad) => {
    localStorage.setItem('weather.city', bad);
    localStorage.setItem('weather.unit', bad);
    expect(readCity()).toBeNull();
    expect(readUnit()).toBe('c');
  });
});
