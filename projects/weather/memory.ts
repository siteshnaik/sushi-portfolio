import { parsePlace, type Place } from './api';
import type { Unit } from './format';

const CITY = 'weather.city';
const UNIT = 'weather.unit';

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // storage blocked
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage blocked: the choice still applies for this visit
  }
}

export function readCity(): Place | null {
  try {
    return parsePlace(JSON.parse(read(CITY) ?? 'null'));
  } catch {
    return null; // nothing saved, or not ours
  }
}

export const readUnit = (): Unit => (read(UNIT) === 'f' ? 'f' : 'c');
export const saveCity = (place: Place) => write(CITY, JSON.stringify(place));
export const saveUnit = (unit: Unit) => write(UNIT, unit);
