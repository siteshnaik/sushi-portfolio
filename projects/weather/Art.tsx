// Hand-drawn SVG: the weather icons and the harbour, in the restaurant's ink-outline style.
import { food } from '@/shared/palette';
import { describe, type Sky } from './format';

const SUN = '#FFB52E';
const MOON = '#FFE9A8';
const CLOUD = 'M15 46c-6 0-10-4-10-9s4-9 10-9c1-8 7-13 15-13 7 0 12 4 14 10 8-1 14 4 14 10.5S53 46 46 46z';

const Sun = () => (
  <>
    <path d="M32 4v7M32 53v7M4 32h7M53 32h7M12 12l5 5M47 47l5 5M52 12l-5 5M17 47l-5 5" fill="none" />
    <circle cx="32" cy="32" r="14" fill={SUN} />
  </>
);

const Moon = () => <path d="M38 8a24 24 0 1 0 17 36C40 46 28 32 38 8z" fill={MOON} />;

const Cloud = ({ fill = '#FBFAEF' }) => <path d={CLOUD} fill={fill} />;

function shapes(sky: Sky, isDay: boolean) {
  const Light = isDay ? Sun : Moon;
  switch (sky) {
    case 'clear':
      return <Light />;
    case 'partly':
      return (
        <>
          <g transform="translate(20 0) scale(.66)">
            <Light />
          </g>
          <g transform="translate(-2 9)">
            <Cloud />
          </g>
        </>
      );
    case 'cloud':
      return (
        <>
          <g transform="translate(19 2) scale(.7)">
            <Cloud fill="#A9D8C2" />
          </g>
          <g transform="translate(-2 8)">
            <Cloud />
          </g>
        </>
      );
    case 'fog':
      return (
        <>
          <g transform="translate(0 -7)">
            <Cloud />
          </g>
          <path d="M9 46h34M49 46h6M15 55h8M29 55h24" fill="none" strokeWidth="4" />
        </>
      );
    default:
      return (
        <>
          <g transform="translate(0 -8)">
            <Cloud fill={sky === 'storm' ? '#8FB3AE' : undefined} />
          </g>
          {sky === 'drizzle' && <path d="M19 44l-2 5M33 44l-2 5M47 44l-2 5M26 54l-2 5M40 54l-2 5" fill="none" />}
          {sky === 'rain' && (
            <g fill="#5DB7D4" strokeWidth="2.5">
              {[18, 33, 48].map((x, i) => (
                <path key={x} d={`M${x} ${43 + (i % 2) * 4}q-9 12 0 13q9 -1 0 -13z`} />
              ))}
            </g>
          )}
          {sky === 'snow' && (
            <path d="M19 43v12M14 46l10 6M24 46l-10 6M43 47v12M38 50l10 6M48 50l-10 6" fill="none" />
          )}
          {sky === 'storm' && <path d="M32 35l-9 15h8l-3 12 14-18h-8l5-9z" fill={SUN} />}
        </>
      );
  }
}

/** `decorative` when the same words are written next to it. */
export function WeatherIcon({ code, isDay = true, size, decorative }: { code: number; isDay?: boolean; size: number; decorative?: boolean }) {
  const { sky, label } = describe(code);
  return (
    <svg
      className="icon"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
    >
      {shapes(sky, isDay)}
    </svg>
  );
}

export const Maki = ({ size }: { size: number }) => (
  <svg className="icon maki" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
    <ellipse cx="32" cy="46" rx="33" ry="17" fill={food.plateRim} />
    <ellipse cx="32" cy="44" rx="28" ry="13" fill={food.plate} />
    <ellipse cx="32" cy="38" rx="28" ry="22" fill={food.nori} />
    <ellipse cx="32" cy="29" rx="28" ry="22" fill={food.nori} />
    <ellipse cx="32" cy="29" rx="22" ry="16.5" fill={food.rice} />
    <path d="M23 22q9-4 18 0q3 7 0 13q-9 4-18 0q-3-6 0-13z" fill={food.tuna} />
    <path d="M27 25q4 4 2 10M35 24q4 4 2 10" fill="none" stroke={food.tunaStripe} />
  </svg>
);

export const Harbour = () => (
  <div className="harbour" aria-hidden="true">
    <svg className="boat icon" viewBox="0 0 90 80" width="72" height="64">
      <path d="M44 6v52" fill="none" />
      <path d="M48 10q28 16 30 44H48z" fill="#FBFAEF" />
      <path d="M40 18q-22 14-28 36h28z" fill="#E8703A" />
      <path d="M8 60h74q-6 16-18 16H26Q14 74 8 60z" fill="#2456A6" />
    </svg>
    <div className="sea" />
  </div>
);
