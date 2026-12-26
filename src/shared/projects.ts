export type ProjectId = 'tasks' | 'game' | 'weather' | 'beats';
export type IngredientId = 'rice' | 'fish' | 'nori' | 'soy' | 'wasabi';

export const ingredientMeaning: Record<IngredientId, string> = {
  rice: 'Language',
  fish: 'Main library or API',
  nori: 'Data storage',
  soy: 'Dev tools',
  wasabi: 'Hardest problem solved',
};

export interface Project {
  id: ProjectId;
  title: string;
  dish: string;
  summary: string;
  href: string;
  /** The recipe card: why it exists and the main choice behind it. */
  problem: string;
  decision: string;
  /** Short tool name and a plain explanation for each ingredient. */
  ingredients: Record<IngredientId, { label: string; note: string }>;
}

export const projects: Project[] = [
  {
    id: 'tasks',
    title: 'Task Board',
    dish: 'Salmon nigiri',
    summary: 'A drag and drop task board that remembers your tasks when you come back.',
    href: 'projects/tasks/index.html',
    problem: 'Small to-do lists get lost, and most task apps want an account first.',
    decision: 'Everything stays in the browser, so it opens instantly and needs no sign-up.',
    ingredients: {
      rice: { label: 'TypeScript', note: 'Each task and column has a defined type, so many mistakes show up before the code runs.' },
      fish: { label: 'React', note: 'It redraws the board whenever a task is added, moved or removed.' },
      nori: { label: 'localStorage', note: 'Tasks stay on your device. There is no account or server.' },
      soy: { label: 'Vite, Playwright', note: 'Vite runs the dev server and builds the final files. Playwright checks the board in a real browser.' },
      wasabi: { label: 'Dragging for everyone', note: 'Drag and drop had to work with a mouse, a finger and a keyboard. Mouse and finger share one pointer handler, and the keyboard has its own pick up, move and drop keys.' },
    },
  },
  {
    id: 'game',
    title: 'Arcade Game',
    dish: 'Dragon roll',
    summary: 'Steer a sushi dragon, grow its tail and serve it before you lose it. A small 3D arcade game with nothing to install.',
    href: 'projects/game/index.html',
    problem: 'Browser games often need a long download before the fun starts.',
    decision: 'Every model is built in code, so there are no asset files to wait for.',
    ingredients: {
      rice: { label: 'TypeScript', note: 'It holds the game rules, scoring and movement.' },
      fish: { label: 'Three.js', note: 'It draws the 3D world and everything moving in it.' },
      nori: { label: 'localStorage', note: 'It keeps your best score on this device.' },
      soy: { label: 'Vite, Playwright', note: 'Vite for development and builds. Playwright checks in a real browser that the game loads and starts.' },
      wasabi: { label: 'Fair speed everywhere', note: 'The game runs at the same pace on slow and fast computers. The rules move in 60 equal steps per second, however many frames are drawn.' },
    },
  },
  {
    id: 'weather',
    title: 'Weather Dashboard',
    dish: 'Tuna maki',
    summary: 'Search for a city and see its current conditions and forecast, live.',
    href: 'projects/weather/index.html',
    problem: 'Weather sites bury the forecast under ads and extra clicks.',
    decision: 'One screen answers three questions: now, the next hours and this week.',
    ingredients: {
      rice: { label: 'TypeScript', note: 'Types describe the weather data, so the code knows what to expect from each response.' },
      fish: { label: 'Open-Meteo API', note: 'It provides live weather data without a key.' },
      nori: { label: 'localStorage', note: 'It remembers your last city and units. The weather itself is fetched fresh.' },
      soy: { label: 'Vite, Playwright', note: 'Vite for development and builds. Playwright checks search and error messages in a real browser.' },
      wasabi: { label: 'Slow or failed requests', note: "The dashboard ignores outdated replies and says clearly when data can't be loaded." },
    },
  },
  {
    id: 'beats',
    title: 'Beat Maker',
    dish: 'Tamago nigiri',
    summary: 'A step-by-step beat maker with a visualizer that moves to your music.',
    href: 'projects/beats/index.html',
    problem: 'Music software is intimidating if you only want to try an idea.',
    decision: 'All sounds are generated live, so there are no samples to load.',
    ingredients: {
      rice: { label: 'TypeScript', note: 'It runs the step grid, the tempo and the playback controls.' },
      fish: { label: 'Web Audio API', note: 'Built into the browser, it makes the sounds and feeds the visualizer.' },
      nori: { label: 'localStorage', note: 'It saves your last pattern on this device.' },
      soy: { label: 'Vite, Playwright', note: 'Vite for development and builds. Playwright checks the grid and controls in a real browser.' },
      wasabi: { label: 'Keeping the beat steady', note: 'Ordinary browser timers drift, so notes are scheduled slightly ahead on the audio clock.' },
    },
  },
];
