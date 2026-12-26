/** Colors that change with the time of day: [day, night]. Use with `themed()`. */
export const theme = {
  skyTop: ['#5DB7D4', '#08262F'],
  skyHorizon: ['#DDF2C8', '#2B6E70'],
  ground: ['#8FB3AE', '#2F5558'],
  building: ['#A9D8C2', '#5E9C90'],
  trim: ['#F2FBF5', '#B5D3CB'],
  roof: ['#E8703A', '#B9532F'],
  woodLight: ['#E0A866', '#D09A5C'],
  woodDark: ['#7A4A35', '#5E3A2E'],
  noren: ['#2456A6', '#1F4A8C'],
  interior: ['#C5E5DC', '#8DB59A'],
  counter: ['#F0C98B', '#E8B872'],
  // unlit, used by glow()
  lantern: ['#FFB52E', '#FFC247'],
  glow: ['#FFE9A8', '#FFD583'],
} as const satisfies Record<string, readonly [string, string]>;

export type ThemeColor = keyof typeof theme;

export const outline = '#17323A';
export const hoverOutline = '#FFB52E';

/** Same by day and night. Use with `toon()`. */
export const food = {
  rice: '#FBFAEF',
  salmon: '#FF8A5C',
  salmonStripe: '#FFD2B8',
  tuna: '#D63B4B',
  tunaStripe: '#EE7A80',
  tamago: '#FFD04A',
  tamagoEdge: '#D98E2B',
  nori: '#1F4238',
  avocado: '#A8CF5A',
  avocadoRim: '#5E9140',
  wasabi: '#8CC63F',
  soy: '#4A2418',
  ginger: '#F9B9B0',
  plate: '#F2FBF5',
  plateRim: '#2456A6',
} as const;

export const chefColors = {
  skin: '#E9B58C',
  skinShade: '#CF9468',
  hair: '#2B2424',
  eyes: '#2E2320',
  blush: '#F2917A',
  jacket: '#2456A6',
  collar: '#F2FBF5',
  apron: '#FFB52E',
  cap: '#E8703A',
} as const;
