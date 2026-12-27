import type { ProjectId } from './projects';

/** Replaces {name} in a line of copy. */
export const withName = (text: string, name: string) => text.replaceAll('{name}', () => name);

/** Japanese words in the chef's lines, so screen readers pronounce them as such. */
export const japanese = /(Irasshaimase|Konnichiwa|Konbanwa|Douzo|Arigatou gozaimashita|Hai)/i;

export const site = {
  restaurant: 'Sushi {name}',
  tagline: 'Web projects, made fresh and served at the counter.',
  bio: '{name} is a web developer who builds fast, friendly sites and small tools that people enjoy using. This counter serves four working projects, from a task board to a beat maker. {name} likes clear code, careful testing and interfaces that explain themselves. Pull up a stool and try them all.',
  profile: '{name} is a web developer who builds fast, friendly sites and small tools that people enjoy using. {name} likes clear code, careful testing and interfaces that explain themselves.',
  sampleNotice: 'Demo portfolio with a sample identity.',
};

export const chefLines = {
  greet: [
    'Irasshaimase! Come in, come in. The best seat is right in front of me.',
    "Irasshaimase! I'm Daichi. Today I'm serving {name}'s finest work.",
    'Welcome! Hungry for good code? You picked the right counter.',
  ],
  day: [
    'Konnichiwa! Sunshine outside, fresh rice inside. Good timing.',
    'Lunch is my favourite shift. Bright light, sharp knife, happy guests.',
  ],
  night: [
    'Konbanwa! The lanterns are lit and the counter is yours.',
    'Late night? Stay a while. Good work tastes better after dark.',
  ],
  menu: [
    "Here's the menu. Four dishes, all made by {name}, and all of them work.",
    "Douzo, take a look. Can't decide? Start with the salmon.",
  ],
  wall: [
    "Ah, the wall! {name}'s milestones, all framed and dusted daily.",
    'Every frame up there took practice. So did hanging them straight.',
  ],
  idle: [
    "No rush. I'll just polish this knife. Again.",
    "Tip: click any ingredient and I'll tell you what it's made of.",
  ],
  bell: [
    'Hai! I heard you the first time.',
    'Ding! Best sound in the whole restaurant.',
    'Coming! The rice waits for nobody.',
  ],
  cat: ["You found the cat's secret! Even I had to work here a year to see that."],
  goodbye: ['Arigatou gozaimashita! Come back hungry, and tell a friend about {name}.'],
} satisfies Record<string, string[]>;

export const serveLines: Record<ProjectId, string> = {
  tasks: 'Salmon nigiri, douzo! Simple, tidy, everything in its place.',
  game: 'One dragon roll! Careful, this one plays back.',
  weather: "Tuna maki, fresh as this hour's forecast. Douzo!",
  beats: 'Tamago! Sweet, golden, and it has rhythm. Turn the sound up.',
};

export const ticket = {
  title: 'Order Ticket',
  notice: 'This is a demo. Nothing you type here is sent or saved.',
  labels: { name: 'Your name', email: 'Your email', order: 'What are you ordering?', requests: 'Special requests' },
  options: ['A website', 'A web app', 'Something in 3D', 'Just saying hello'],
  button: 'Ring the bell',
  done: "Ding! That's the demo. Your message was not sent, and nobody will receive it.",
  missing: 'Please fill in this line of the ticket.',
  badEmail: "That email doesn't look complete. Please check it.",
};

/** Facts about this site. Keep them true: check the repository before changing one. */
export const buildFacts = [
  { term: 'Who made it', text: 'It was built with Claude Code, an AI coding tool, directed by the site’s owner.' },
  { term: 'The page', text: 'TypeScript and React, developed and built with Vite.' },
  { term: 'The 3D shop', text: 'Three.js, used through React Three Fiber. Every model is made in code. There are no downloaded models or textures.' },
  { term: 'Movement', text: 'GSAP runs the one-off moves, such as the camera flying through the door.' },
  { term: 'Shared state', text: 'zustand holds the current view, so the 3D shop and the buttons always agree.' },
  { term: 'Hosting', text: 'It is a static site with no backend. Every project app is its own separate page.' },
];
