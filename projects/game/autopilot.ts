import { EDGE, type Game, isHazard, type Steering, type Thing, thingX } from './sim';

const SPOTS = Array.from({ length: 13 }, (_, i) => -EDGE + i * 0.4);

/** What it costs to be at x when this thing arrives. Rewards are negative. */
function price(thing: Thing, x: number, slices: number) {
  const aside = Math.abs(thingX(thing, thing.at) - x);
  if (isHazard(thing.kind)) return aside < 0.85 + thing.sweep * 0.3 ? 1000 : aside < 1.2 ? 1 : 0;
  if (aside > 0.7) return 0;
  return thing.kind === 'plate' ? -2 * slices : -4;
}

/** Plays by itself: behind the start screen, and in the tests to prove that every row can be passed.
 *  Finds the cheapest route through the next rows, then flies to its first stop. */
export function autopilot(game: Game): Steering {
  const coming = game.things.filter((thing) => !thing.done && thing.at > game.distance - 0.6 && thing.at < game.distance + 24);
  const rows = [...new Set(coming.map((thing) => thing.at))].sort((a, b) => a - b);

  let from = game.distance;
  let routes = [{ x: game.x, cost: 0, first: game.x }];
  rows.forEach((at, i) => {
    const reach = (Math.max(0, at - from - 0.8) / game.speed) * 7 + 0.2;
    const row = coming.filter((thing) => thing.at === at);
    routes = SPOTS.map((x) => {
      const own = row.reduce((sum, thing) => sum + price(thing, x, game.slices.length), 0);
      let best = { x, cost: Infinity, first: x };
      for (const route of routes) {
        const move = Math.abs(route.x - x);
        const cost = route.cost + own + move * 0.3 + (move > reach ? 500 * (move - reach) : 0);
        if (cost < best.cost) best = { x, cost, first: i === 0 ? x : route.first };
      }
      return best;
    });
    from = at;
  });
  return { axis: 0, target: routes.reduce((a, b) => (b.cost < a.cost ? b : a)).first };
}
