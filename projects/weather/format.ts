export type Unit = 'c' | 'f';

export const degrees = (celsius: number, unit: Unit) =>
  // `|| 0` turns -0 into 0
  `${Math.round(unit === 'c' ? celsius : (celsius * 9) / 5 + 32) || 0}°`;

export const windSpeed = (kmh: number, unit: Unit) =>
  unit === 'c' ? `${Math.round(kmh)} km/h` : `${Math.round(kmh / 1.609344)} mph`;

/** "2026-12-26T14:15" to "14:15", with no time zone involved. */
export const clock = (time: string) => time.slice(11, 16);

export const weekday = (date: string, style: 'short' | 'long' = 'short') =>
  new Intl.DateTimeFormat('en-GB', { weekday: style, timeZone: 'UTC' }).format(new Date(`${date}T00:00Z`));

export type Sky = 'clear' | 'partly' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';

// WMO weather interpretation codes, as listed in the Open-Meteo docs.
const codes: Record<number, [Sky, string]> = {
  0: ['clear', 'Clear sky'],
  1: ['clear', 'Mainly clear'],
  2: ['partly', 'Partly cloudy'],
  3: ['cloud', 'Overcast'],
  45: ['fog', 'Fog'],
  48: ['fog', 'Freezing fog'],
  51: ['drizzle', 'Light drizzle'],
  53: ['drizzle', 'Drizzle'],
  55: ['drizzle', 'Heavy drizzle'],
  56: ['drizzle', 'Freezing drizzle'],
  57: ['drizzle', 'Freezing drizzle'],
  61: ['rain', 'Light rain'],
  63: ['rain', 'Rain'],
  65: ['rain', 'Heavy rain'],
  66: ['rain', 'Freezing rain'],
  67: ['rain', 'Freezing rain'],
  71: ['snow', 'Light snow'],
  73: ['snow', 'Snow'],
  75: ['snow', 'Heavy snow'],
  77: ['snow', 'Snow grains'],
  80: ['rain', 'Light showers'],
  81: ['rain', 'Showers'],
  82: ['rain', 'Heavy showers'],
  85: ['snow', 'Snow showers'],
  86: ['snow', 'Heavy snow showers'],
  95: ['storm', 'Thunderstorm'],
  96: ['storm', 'Thunderstorm with hail'],
  99: ['storm', 'Thunderstorm with hail'],
};

export function describe(code: number) {
  const [sky, label] = codes[code] ?? ['cloud', 'Unknown sky'];
  return { sky, label };
}
