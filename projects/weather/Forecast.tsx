import type { CSSProperties } from 'react';
import type { Day, Forecast, Hour, Place } from './api';
import { Maki, WeatherIcon } from './Art';
import { clock, degrees, describe, type Unit, weekday, windSpeed } from './format';

export const placeDetail = ({ region, country, name }: Place) =>
  [region !== name && region, country].filter(Boolean).join(', ');

const Rain = ({ chance }: { chance: number | null }) => (
  <span className={`rain ${chance !== null && chance >= 40 ? 'wet' : ''}`}>
    <svg viewBox="0 0 10 14" width="9" height="12" aria-hidden="true">
      <path d="M5 1C2 6 1 8 1 9.5a4 4 0 0 0 8 0C9 8 8 6 5 1z" fill="currentColor" />
    </svg>
    <span className="visually-hidden">Chance of rain </span>
    {chance === null ? 'n/a' : `${chance}%`}
  </span>
);

function Now({ place, now, today, unit }: { place: Place; now: Forecast['now']; today: Day; unit: Unit }) {
  return (
    <section className="panel now" aria-labelledby="now-heading">
      <div className="now-head">
        <h2 id="now-heading" tabIndex={-1} data-focus>
          {place.name}
        </h2>
        <p className="muted">
          {placeDetail(place)}
          {placeDetail(place) && ' · '}
          {weekday(now.time.slice(0, 10), 'long')} {clock(now.time)} local time
        </p>
      </div>
      <div className="now-main">
        <WeatherIcon code={now.code} isDay={now.isDay} size={108} decorative />
        <p className="now-temp">
          <span className="visually-hidden">Now </span>
          {degrees(now.temp, unit)}
          <small>{unit === 'c' ? 'C' : 'F'}</small>
        </p>
        <p className="now-sky">
          <strong>{describe(now.code).label}</strong>
          <span>
            High {degrees(today.max, unit)}, low {degrees(today.min, unit)}
          </span>
        </p>
      </div>
      <dl>
        <div>
          <dt>Feels like</dt>
          <dd>{degrees(now.feels, unit)}</dd>
        </div>
        <div>
          <dt>Wind</dt>
          <dd>{windSpeed(now.wind, unit)}</dd>
        </div>
        <div>
          <dt>Humidity</dt>
          <dd>{Math.round(now.humidity)}%</dd>
        </div>
      </dl>
    </section>
  );
}

const PLOT = 76;

/** Every value is written on its point, so the curve needs no axis or hover. */
function Hours({ hours, unit }: { hours: Hour[]; unit: Unit }) {
  const temps = hours.map((h) => h.temp);
  const middle = (Math.max(...temps) + Math.min(...temps)) / 2;
  // At least 6 degrees of range, so a still day does not look like a roller coaster.
  const span = Math.max(Math.max(...temps) - Math.min(...temps), 6);
  const y = (temp: number) => 28 + (0.5 - (temp - middle) / span) * (PLOT - 36);
  const points = hours.map((h, i) => `${i * 100 + 50},${y(h.temp).toFixed(1)}`).join(' ');

  return (
    <section className="panel hours" aria-labelledby="hours-heading">
      <h3 id="hours-heading">Next hours</h3>
      <div className="hours-scroll" tabIndex={0} role="group" aria-label="Hour by hour">
        <div className="hours-track" style={{ '--count': hours.length } as CSSProperties}>
          <svg className="curve" viewBox={`0 0 ${hours.length * 100} ${PLOT}`} preserveAspectRatio="none" aria-hidden="true">
            <polygon points={`50,${PLOT} ${points} ${hours.length * 100 - 50},${PLOT}`} />
            <polyline points={points} vectorEffect="non-scaling-stroke" />
          </svg>
          <ol>
            {hours.map((hour, i) => (
              <li key={hour.time}>
                <span className="when">{i === 0 ? 'Now' : clock(hour.time)}</span>
                <WeatherIcon code={hour.code} isDay={hour.isDay} size={34} />
                <span className="plot" style={{ height: PLOT }}>
                  <span className="point" style={{ top: y(hour.temp) }}>
                    <span>{degrees(hour.temp, unit)}</span>
                  </span>
                </span>
                <Rain chance={hour.rain} />
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Week({ days, nowTemp, unit }: { days: Day[]; nowTemp: number; unit: Unit }) {
  const low = Math.min(nowTemp, ...days.map((d) => d.min));
  const span = Math.max(nowTemp, ...days.map((d) => d.max)) - low || 1;
  const at = (temp: number) => `${((temp - low) / span) * 100}%`;

  return (
    <section className="panel week" aria-labelledby="week-heading">
      <h3 id="week-heading">This week</h3>
      <ol>
        {days.map((day, i) => (
          <li key={day.date}>
            <span className="when">{i === 0 ? 'Today' : weekday(day.date)}</span>
            <WeatherIcon code={day.code} size={36} />
            <Rain chance={day.rain} />
            <span className="low">
              <span className="visually-hidden">Low </span>
              {degrees(day.min, unit)}
            </span>
            <span className="range" aria-hidden="true">
              <span className="bar" style={{ left: at(day.min), right: `calc(100% - ${at(day.max)})` }} />
              {i === 0 && <span className="dot" style={{ left: at(nowTemp) }} />}
            </span>
            <span className="high">
              <span className="visually-hidden">High </span>
              {degrees(day.max, unit)}
            </span>
          </li>
        ))}
      </ol>
      <p className="muted key">
        <Maki size={22} />
        Bars run from each day's low to its high. The yellow dot is now.
      </p>
    </section>
  );
}

export function ForecastView({ place, forecast, unit }: { place: Place; forecast: Forecast; unit: Unit }) {
  return (
    <div className="forecast">
      <Now place={place} now={forecast.now} today={forecast.days[0]} unit={unit} />
      <Week days={forecast.days} nowTemp={forecast.now.temp} unit={unit} />
      <Hours hours={forecast.hours} unit={unit} />
    </div>
  );
}
