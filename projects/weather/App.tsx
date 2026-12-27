import { type FormEvent, useEffect, useRef, useState } from 'react';
import { projects } from '@/shared/projects';
import { type Forecast, forecastUrl, getJson, parseForecast, parsePlaces, type Place, type Problem, searchUrl, WeatherError } from './api';
import { Harbour, Maki, WeatherIcon } from './Art';
import { ForecastView, placeDetail } from './Forecast';
import type { Unit } from './format';
import { readCity, readUnit, saveCity, saveUnit } from './memory';

type View =
  | { kind: 'welcome' }
  | { kind: 'loading'; message: string }
  | { kind: 'results'; query: string; places: Place[] }
  | { kind: 'empty'; query: string; retry: () => void }
  | { kind: 'error'; problem: Problem; retry: () => void }
  | { kind: 'forecast'; place: Place; forecast: Forecast };

const project = projects.find((p) => p.id === 'weather')!;

const suggestions: Place[] = [
  { name: 'Tokyo', region: '', country: 'Japan', latitude: 35.6895, longitude: 139.6917 },
  { name: 'Bergen', region: 'Vestland', country: 'Norway', latitude: 60.393, longitude: 5.3242 },
  { name: 'Lisbon', region: '', country: 'Portugal', latitude: 38.7167, longitude: -9.1333 },
  { name: 'Vancouver', region: 'British Columbia', country: 'Canada', latitude: 49.2497, longitude: -123.1193 },
];

const problems: Record<Problem, [title: string, advice: string]> = {
  network: ["Can't reach the weather service", 'Check your connection, then try again.'],
  http: ['The weather service returned an error', 'It may be busy. Try again in a moment.'],
  timeout: ['The weather service is too slow', 'No reply arrived in time. Try again.'],
  malformed: ['The reply made no sense', 'The weather service sent data this page cannot read. Try again later.'],
};

export function App() {
  const [view, setView] = useState<View>({ kind: 'welcome' });
  const [unit, setUnit] = useState(readUnit);
  const [query, setQuery] = useState('');
  const [blank, setBlank] = useState(false);
  const current = useRef<AbortController | null>(null);
  const acted = useRef(false);
  const content = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  /** Only the newest request may change the page. */
  async function run(message: string, task: (signal: AbortSignal) => Promise<View>) {
    current.current?.abort();
    const { signal } = (current.current = new AbortController());
    setView({ kind: 'loading', message });
    try {
      const next = await task(signal);
      if (!signal.aborted) setView(next);
    } catch (error) {
      if (signal.aborted) return;
      const problem = error instanceof WeatherError ? error.problem : 'malformed';
      setView({ kind: 'error', problem, retry: () => retry(message, task) });
    }
  }

  function retry(message: string, task: (signal: AbortSignal) => Promise<View>) {
    acted.current = true;
    void run(message, task);
  }

  const show = (place: Place) =>
    run(`Fetching the forecast for ${place.name}…`, async (signal) => {
      const forecast = parseForecast(await getJson(forecastUrl(place), signal));
      if (!signal.aborted) saveCity(place);
      return { kind: 'forecast', place, forecast };
    });

  const search = (name: string) => {
    const task = async (signal: AbortSignal): Promise<View> => {
      const places = parsePlaces(await getJson(searchUrl(name), signal));
      if (places.length) return { kind: 'results', query: name, places };
      return { kind: 'empty', query: name, retry: () => retry(message, task) };
    };
    const message = `Looking for “${name}”…`;
    return run(message, task);
  };

  useEffect(() => {
    const saved = readCity();
    if (saved) void show(saved);
    return () => current.current?.abort();
  }, []);

  // Whatever was pressed is often gone now, so focus moves on to the answer.
  useEffect(() => {
    if (acted.current) content.current?.querySelector<HTMLElement>('[data-focus]')?.focus();
  }, [view]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const name = query.trim();
    setBlank(!name);
    if (!name) return input.current?.focus();
    acted.current = true;
    void search(name);
  }

  function choose(place: Place) {
    acted.current = true;
    setQuery('');
    setBlank(false);
    void show(place);
  }

  const hour = new Date().getHours();
  const night = view.kind === 'forecast' ? !view.forecast.now.isDay : hour >= 18 || hour < 6;

  const cities = (
    <ul className="suggestions" aria-label="Suggested cities">
      {suggestions.map((place) => (
        <li key={place.name}>
          <button className="button" onClick={() => choose(place)}>
            {place.name}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={`page ${night ? 'night' : ''}`}>
      <header className="top">
        <a className="button back" href="../../index.html#/project/weather">
          <span aria-hidden="true">←</span> Back to restaurant
        </a>
        <div className="title">
          <Maki size={58} />
          <div>
            <h1>{project.title}</h1>
            <p>{project.dish}, served fresh</p>
          </div>
        </div>
        <form className="search" role="search" onSubmit={submit}>
          <label className="visually-hidden" htmlFor="city">
            City name
          </label>
          <input
            id="city"
            ref={input}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setBlank(false);
            }}
            aria-invalid={blank || undefined}
            aria-describedby={blank ? 'city-error' : undefined}
            placeholder="Search for a city"
            autoComplete="off"
            maxLength={80}
          />
          <button className="button primary" type="submit">
            Search
          </button>
          {blank && (
            <p id="city-error" className="field-error" role="alert">
              Type a city name first
            </p>
          )}
        </form>
        <div className="units" role="group" aria-label="Units">
          {(['c', 'f'] as Unit[]).map((u) => (
            <button
              key={u}
              aria-pressed={unit === u}
              onClick={() => {
                setUnit(u);
                saveUnit(u);
              }}
            >
              {u === 'c' ? '°C · km/h' : '°F · mph'}
            </button>
          ))}
        </div>
      </header>

      <main ref={content}>
        <p className="visually-hidden" role="status">
          {view.kind === 'loading' && view.message}
          {view.kind === 'results' && `${view.places.length} places found for ${view.query}`}
          {view.kind === 'forecast' && `Forecast for ${view.place.name} is ready`}
        </p>

        {view.kind === 'welcome' && (
          <section className="panel notice">
            <div className="art">
              <WeatherIcon code={2} size={120} decorative />
              <Maki size={72} />
            </div>
            <h2>How is the sea air today?</h2>
            <p>Search for any city, or start with one of these.</p>
            {cities}
          </section>
        )}

        {view.kind === 'loading' && (
          <section className="panel notice">
            <div className="art rolling">
              <Maki size={96} />
            </div>
            <p className="big">{view.message}</p>
          </section>
        )}

        {view.kind === 'results' && (
          <section className="panel notice">
            <h2 tabIndex={-1} data-focus>
              Which “{view.query}”?
            </h2>
            <ul className="results">
              {view.places.map((place) => (
                <li key={`${place.latitude},${place.longitude}`}>
                  <button className="button" onClick={() => choose(place)}>
                    <strong>{place.name}</strong>
                    <span>{placeDetail(place)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {view.kind === 'empty' && (
          <section className="panel notice">
            <div className="art">
              <WeatherIcon code={45} size={96} decorative />
            </div>
            <h2 tabIndex={-1} data-focus>
              No city found
            </h2>
            <p>Nothing matches “{view.query}”. Check the spelling, or try a larger town nearby.</p>
            <button className="button primary" onClick={view.retry}>
              Retry
            </button>
            {cities}
          </section>
        )}

        {view.kind === 'error' && (
          <section className="panel notice" role="alert">
            <div className="art">
              <WeatherIcon code={95} size={96} decorative />
            </div>
            <h2 tabIndex={-1} data-focus>
              {problems[view.problem][0]}
            </h2>
            <p>{problems[view.problem][1]}</p>
            <button className="button primary" onClick={view.retry}>
              Retry
            </button>
          </section>
        )}

        {view.kind === 'forecast' && <ForecastView place={view.place} forecast={view.forecast} unit={unit} />}
      </main>

      <footer>
        <a href="https://open-meteo.com/">Weather data by Open-Meteo.com</a>
      </footer>
      <Harbour />
    </div>
  );
}
