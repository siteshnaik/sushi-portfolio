import { identity } from '@/shared/identity';
import { food, hoverOutline, theme } from '@/shared/palette';

export type Art = 'degree' | 'website' | 'hackathon' | 'openSource' | 'certificate' | 'speaker' | 'blueprint';
export type Look = 'moulding' | 'sticks' | 'round' | 'paper';

export interface Frame {
  id: Art;
  title: string;
  /** Short name for the list. */
  label: string;
  /** Never true for the frame that tells how the site was really made. */
  sample: boolean;
  lines: string[];
  look: Look;
  color: string;
  /** Centre on the wall in cm: right of the middle, and above the floor. */
  at: [right: number, up: number];
  /** Outer size in cm. */
  size: [width: number, height: number];
  /** Degrees, counterclockwise. */
  tilt: number;
}

const { degree, achievements } = identity;

const hung = (index: number, frame: Omit<Frame, 'title' | 'label' | 'sample' | 'lines'>): Frame => ({
  ...frame,
  title: achievements[index].title,
  label: achievements[index].title,
  sample: identity.sample,
  lines: [achievements[index].note],
});

/** Phones see 1.55 m either side of the middle. The conveyor and the chef's bubble stay below 1.25 m. */
export const frames: Frame[] = [
  {
    id: 'degree',
    title: degree.title,
    label: 'Degree',
    sample: identity.sample,
    lines: [degree.awardedTo, degree.school],
    look: 'moulding',
    color: theme.woodDark[0],
    at: [-5, 238],
    size: [120, 86],
    tilt: -1.5,
  },
  hung(0, { id: 'website', look: 'moulding', color: food.plateRim, at: [-111, 246], size: [64, 56], tilt: 2.5 }),
  hung(1, { id: 'hackathon', look: 'moulding', color: hoverOutline, at: [-116, 171], size: [54, 64], tilt: -2 }),
  hung(2, { id: 'openSource', look: 'sticks', color: theme.woodLight[0], at: [101, 248], size: [62, 58], tilt: -2.5 }),
  hung(3, { id: 'certificate', look: 'moulding', color: food.avocadoRim, at: [-42, 159], size: [66, 52], tilt: 2 }),
  hung(4, { id: 'speaker', look: 'round', color: theme.roof[0], at: [33, 160], size: [57, 57], tilt: -3 }),
  {
    id: 'blueprint',
    title: 'How this shop was built',
    label: 'How this shop was built',
    sample: false,
    lines: [],
    look: 'paper',
    color: food.plateRim,
    at: [109, 172],
    size: [78, 62],
    tilt: 3,
  },
];

/** Width of the visible frame around the picture, in cm. */
export const border: Record<Look, number> = { moulding: 5.5, sticks: 5, round: 5, paper: 0 };

export const pictureSize = ({ look, size }: Frame): [number, number] => [
  size[0] - border[look] * 2,
  size[1] - border[look] * 2,
];
