import { food } from '@/shared/palette';
import type { ProjectId } from '@/shared/projects';

const icons = {
  back: 'M10 3 5 8l5 5',
  pencil: 'M3 13l.6-3L11 2.6l2.4 2.4L6 12.4z',
  more: 'M2.5 4h11M2.5 8h11M2.5 12h11',
  check: 'M3 8.5 6.5 12 13 4.5',
  pause: 'M5.5 3v10M10.5 3v10',
  play: 'M5 3l8 5-8 5z',
  night: 'M13 9.5A5.7 5.7 0 0 1 6.5 3a5.7 5.7 0 1 0 6.5 6.5z',
  day: 'M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M13 3l-1 1M4 12l-1 1',
};

export const Icon = ({ name }: { name: keyof typeof icons }) => (
  <svg className="menu-icon" viewBox="0 0 16 16" aria-hidden="true">
    <path d={icons[name]} />
  </svg>
);

const Rice = () => (
  <path d="M15 45c-2-10 6-17 16-18h34c10 1 18 8 16 18-1 6-6 8-12 8H27c-6 0-11-2-12-8z" fill={food.rice} />
);

const roll = (x: number, y: number) => (
  <g key={x} transform={`translate(${x} ${y})`}>
    <path d="M-15-9v14c0 8 30 8 30 0V-9z" fill={food.nori} />
    <ellipse cy="-9" rx="15" ry="9" fill={food.nori} />
    <ellipse cy="-9" rx="11" ry="6" fill={food.rice} stroke="none" />
    <ellipse cy="-9" rx="5" ry="3" fill={food.tuna} stroke="none" />
  </g>
);

const dishes: Record<ProjectId, React.ReactNode> = {
  tasks: (
    <>
      <Rice />
      <path d="M8 34c2-14 16-22 38-22 24 0 40 8 42 22 1 5-5 6-10 4-18-7-42-7-60 0-5 2-11 1-10-4z" fill={food.salmon} />
      <path d="M27 17l-6 14M42 14l-4 15M57 14l-2 15M71 19l0 13" stroke={food.salmonStripe} strokeWidth="3.5" />
    </>
  ),
  game: (
    <>
      <path d="M14 34h62v12c0 5-3 7-8 7H22c-5 0-8-2-8-7z" fill={food.rice} />
      <path d="M14 44h62v3c0 4-3 6-8 6H22c-5 0-8-2-8-6z" fill={food.nori} />
      {[66, 53, 40, 27].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="28" rx="12" ry="14" fill={food.avocado} />
          <path d={`M${x - 6} 20q-4 7 0 15`} stroke={food.avocadoRim} />
        </g>
      ))}
      <path d="M4 34c0-9 6-16 14-16 7 0 11 5 11 11 0 8-6 13-14 13-6 0-11-3-11-8z" fill={food.salmon} />
      <path d="M17 18l1-9 6 10M77 34l12-8-3 13z" fill={food.salmonStripe} />
      <circle cx="14" cy="28" r="2.5" fill="currentColor" stroke="none" />
    </>
  ),
  weather: <>{[roll(28, 30), roll(66, 30), roll(47, 42)]}</>,
  beats: (
    <>
      <Rice />
      <path d="M9 32l4-16c1-3 3-4 6-4h58c3 0 5 1 6 4l4 16c1 4-1 6-5 6H14c-4 0-6-2-5-6z" fill={food.tamago} />
      <path d="M18 27h60" stroke={food.tamagoEdge} />
      <path d="M41 12h14l2 41H39z" fill={food.nori} />
    </>
  ),
};

/** A small drawing of a project's dish, on its plate. */
export const DishArt = ({ id }: { id: ProjectId }) => (
  <svg className="dish-art" viewBox="0 0 96 68" aria-hidden="true">
    <ellipse cx="48" cy="54" rx="45" ry="10" fill={food.plate} stroke={food.plateRim} />
    {dishes[id]}
  </svg>
);
