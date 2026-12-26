import type { ReactNode } from 'react';
import { food, outline } from '../../shared/palette';
import type { ProjectId } from '../../shared/projects';

type Point = [x: number, y: number];
interface Drawing {
  art: ReactNode;
  /** Badge and target for rice, fish, nori, soy and wasabi, in that order. */
  parts: [badge: Point, target: Point][];
}

const Plate = () => (
  <>
    <ellipse cx="260" cy="306" rx="236" ry="66" fill={outline} />
    <ellipse cx="260" cy="294" rx="236" ry="66" fill={food.plateRim} />
    <ellipse cx="260" cy="291" rx="218" ry="56" fill={food.plate} />
    <ellipse cx="260" cy="293" rx="166" ry="38" fill="none" stroke="#c5e5dc" />
  </>
);

const Soy = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-44 0C-40 30-22 36 0 36S40 30 44 0Z" fill={food.plateRim} />
    <ellipse rx="44" ry="15" fill={food.plate} />
    <ellipse cy="2" rx="34" ry="10" fill={food.soy} stroke="none" />
    <path d="M-20 0q8-5 18-5" fill="none" stroke="#b98a6a" />
  </g>
);

const Wasabi = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-29 12C-34-4-20-8-16-16-10-30 8-30 11-17 24-16 34 0 27 12 20 22-22 22-29 12Z" fill={food.wasabi} />
    <path d="M-15 4C-4 10 12 6 13-3M-6-12Q2-9 6-14" fill="none" stroke="#4f7f24" />
  </g>
);

const RiceBed = () => (
  <>
    <path
      d="M122 232C120 200 146 188 176 190Q250 182 332 190C364 188 384 204 382 234 380 268 366 282 336 284Q250 292 166 284C136 282 124 266 122 232Z"
      fill={food.rice}
    />
    <path
      d="M146 244q8-6 14 0M166 264q8 5 14-1M190 240q7 6 13 0M304 246q7-6 13 0M326 266q8 4 13-2M350 240q7 5 12-1M292 270q7-5 12 0"
      fill="none"
      stroke="#b9c9b4"
    />
  </>
);

/** One slice of the dragon, cut face forward, with an avocado scale on its back. */
const DragonSlice = ({ x, y, head }: { x: number; y: number; head?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="56" fill={food.rice} />
    <path d="M-60-4C-60-44-34-68 0-68S60-44 60-4C42-26 24-32 0-32S-42-26-60-4Z" fill={food.avocado} />
    <path d="M-34-28-40-46M-12-33-15-60M12-33 15-60M34-28 40-46" stroke={food.avocadoRim} />
    {head ? (
      <>
        <ellipse cx="-19" cy="-6" rx="7" ry="10" fill={outline} stroke="none" />
        <ellipse cx="19" cy="-6" rx="7" ry="10" fill={outline} stroke="none" />
        <circle cx="-17" cy="-10" r="3" fill="#fff" stroke="none" />
        <circle cx="21" cy="-10" r="3" fill="#fff" stroke="none" />
        <path d="M-16 16Q0 32 16 16" fill={food.salmon} />
        <path d="M-40 14Q-62 10-74 24M-38 24Q-56 28-62 42M40 14Q62 10 74 24M38 24Q56 28 62 42" fill="none" stroke={food.nori} strokeWidth="5" />
      </>
    ) : (
      <>
        <circle cy="8" r="33" fill={food.nori} />
        <circle cy="8" r="26" fill={food.rice} stroke="none" />
        <rect x="-15" y="-9" width="22" height="34" rx="7" fill={food.salmon} />
        <rect x="6" y="-5" width="11" height="25" rx="5" fill={food.tamago} />
      </>
    )}
  </g>
);

const Maki = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-62 0V66C-62 108 62 108 62 66V0Z" fill={food.nori} />
    <path d="M-46 34V74M-30 42V82" stroke="#4c7a6c" />
    <ellipse rx="62" ry="36" fill={food.nori} />
    <ellipse rx="52" ry="28" fill={food.rice} stroke="none" />
    <path d="M-40 4q6-6 11 0M-24 18q6-4 11 1M28 13q6-5 10-1M32-9q5 5 10 0M-28-13q6-5 11 0M14-20q6 4 11 0" fill="none" stroke="#b9c9b4" />
    <path d="M-20-6C-14-18 14-18 21-7S16 14 0 14-26 6-20-6Z" fill={food.tuna} />
    <path d="M-10-7Q0-1 12-8M-9 3Q1 8 11 2" fill="none" stroke={food.tunaStripe} />
  </g>
);

const drawings: Record<ProjectId, Drawing> = {
  tasks: {
    art: (
      <>
        <RiceBed />
        <path
          d="M92 214C80 150 128 104 236 100 342 96 420 128 420 190 420 220 400 230 384 212 356 184 160 186 134 218 118 238 96 234 92 214Z"
          fill={food.salmon}
        />
        <path
          d="M138 141Q122 172 134 202M178 119Q158 156 170 190M330 111Q352 148 342 181M372 128Q394 158 386 196"
          fill="none"
          stroke={food.salmonStripe}
          strokeWidth="9"
        />
        <path d="M226 98Q252 93 284 98L288 286Q254 291 222 287Z" fill={food.nori} />
        <path d="M238 116V262" stroke="#4c7a6c" />
        <Soy x={426} y={272} />
        <Wasabi x={92} y={282} />
      </>
    ),
    parts: [
      [[170, 356], [178, 272]],
      [[330, 40], [310, 126]],
      [[232, 34], [256, 112]],
      [[474, 200], [430, 272]],
      [[42, 208], [84, 274]],
    ],
  },
  game: {
    art: (
      <>
        <path d="M424 196Q470 178 462 126 492 160 482 200 472 236 430 236Z" fill={food.avocado} />
        <DragonSlice x={396} y={218} />
        <DragonSlice x={324} y={190} />
        <DragonSlice x={248} y={202} />
        <DragonSlice x={160} y={224} head />
        <Soy x={376} y={302} />
        <Wasabi x={272} y={308} />
      </>
    ),
    parts: [
      [[330, 60], [364, 206]],
      [[238, 60], [242, 210]],
      [[34, 172], [90, 244]],
      [[472, 346], [382, 304]],
      [[190, 356], [264, 312]],
    ],
  },
  weather: {
    art: (
      <>
        <Maki x={188} y={194} />
        <Maki x={322} y={194} />
        <Maki x={254} y={100} />
        <Soy x={434} y={270} />
        <Wasabi x={90} y={286} />
      </>
    ),
    parts: [
      [[136, 64], [212, 104]],
      [[372, 56], [260, 98]],
      [[440, 154], [374, 226]],
      [[486, 212], [438, 270]],
      [[40, 214], [82, 278]],
    ],
  },
  beats: {
    art: (
      <>
        <RiceBed />
        <path d="M104 134Q106 92 150 90L362 86Q404 88 408 130L410 176Q408 212 366 212L148 216Q106 214 104 180Z" fill={food.tamago} />
        <path d="M110 128Q250 108 402 122M112 156Q250 136 404 150M116 184Q250 164 404 178" fill="none" stroke={food.tamagoEdge} strokeWidth="5" />
        <path d="M228 86Q254 82 284 86L288 286Q254 291 224 287Z" fill={food.nori} />
        <path d="M240 104V262" stroke="#4c7a6c" />
        <Soy x={426} y={272} />
        <Wasabi x={92} y={282} />
      </>
    ),
    parts: [
      [[170, 356], [178, 262]],
      [[342, 34], [326, 106]],
      [[232, 30], [256, 100]],
      [[474, 204], [430, 272]],
      [[42, 208], [84, 274]],
    ],
  },
};

/** A flat drawing of a dish. The numbers match the ingredient list below it. */
export function DishDrawing({ id, label }: { id: ProjectId; label: string }) {
  const { art, parts } = drawings[id];
  return (
    <svg viewBox="0 0 520 390" role="img" aria-label={label}>
      <g stroke={outline} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <g stroke="none"><Plate /></g>
        {art}
      </g>
      {parts.map(([badge, target], i) => (
        <g key={i} className="quick-pin">
          <path d={`M${badge}L${target}`} className="halo" />
          <path d={`M${badge}L${target}`} />
          <circle cx={target[0]} cy={target[1]} r="6" />
          <circle cx={badge[0]} cy={badge[1]} r="20" />
          <text x={badge[0]} y={badge[1]} dy="0.36em">{i + 1}</text>
        </g>
      ))}
    </svg>
  );
}
