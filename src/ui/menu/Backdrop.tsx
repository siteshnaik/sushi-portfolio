import { site, withName } from '@/shared/copy';
import { theme, type ThemeColor } from '@/shared/palette';
import { useSite } from '@/shared/store';

type Paint = (key: ThemeColor) => string;

/** The shop front, drawn to sit where the 3D one appears. */
function Shop({ paint, sign }: { paint: Paint; sign: string }) {
  return (
    <svg className="menu-shop" viewBox="0 0 864 520">
      <ellipse cx="432" cy="506" rx="430" ry="14" fill="#17323a" opacity=".2" stroke="none" />
      <path d="M74 160h716v342H74z" fill={paint('building')} />
      <path d="M74 462h716v40H74z" fill={paint('noren')} />
      <path d="M70 150h32v352H70zM762 150h32v352h-32z" fill={paint('trim')} />
      <path d="M116 240h156v106H116zM592 240h156v106H592z" fill={paint('glow')} stroke={paint('woodDark')} strokeWidth="12" />
      <path d="M194 240v106M116 278h156M670 240v106M592 278h156" stroke={paint('woodDark')} strokeWidth="6" />
      <path d="M106 346h176v14H106zM582 346h176v14H582z" fill={paint('woodLight')} />
      <path d="M342 224h180v276H342z" fill={paint('glow')} stroke={paint('woodDark')} strokeWidth="16" />
      <path d="M322 494h220v24H322z" fill={paint('woodLight')} />
      <path d="M334 222h96l-3 96h-93zM434 222h96v96h-93z" fill={paint('noren')} />
      <g className="menu-shop-kanji" lang="ja">
        <text x="382" y="290">寿</text>
        <text x="482" y="290">司</text>
      </g>
      <path d="M246 86h372l42 48c30 18 74 32 122 40v20H20v-20c80-10 124-24 160-44z" fill={paint('roof')} />
      <path d="M248 76h368v22H248z" fill={paint('trim')} />
      <path d="M352 62h160v14H352z" fill={paint('woodLight')} />
      <path d="M362 42c0-16 20-22 40-22h60c20 0 40 6 40 22 0 14-10 22-24 22h-92c-14 0-24-8-24-22z" fill="#fbfaef" />
      <path d="M346 34C352 12 384 2 432 2s80 10 86 32c2 10-10 12-22 8-38-10-90-10-128 0-12 4-24 2-22-8z" fill="#ff8a5c" />
      <path d="M390 8l-12 22M424 5l-6 22M456 5l-2 22M486 12l2 20" stroke="#ffd2b8" strokeWidth="6" />
      <path className="menu-shop-board" d="M196 112h472v112H196z" fill={paint('trim')} stroke={paint('woodDark')} strokeWidth="12" />
      <text className="menu-shop-sign" x="432" y="187" {...(sign.length > 14 && { textLength: 430, lengthAdjust: 'spacingAndGlyphs' })}>
        {sign}
      </text>
      <path d="M296 224v20" />
      <path d="M262 262c0-12 14-20 34-20s34 8 34 20l4 32-4 32c0 12-14 20-34 20s-34-8-34-20l-4-32z" fill={paint('lantern')} />
      <path d="M261 270q35 12 70 0M258 294q38 12 76 0M261 318q35 12 70 0" stroke={paint('roof')} />
    </svg>
  );
}

/** The counter, for visitors who are already inside while the 3D loads. */
function Counter({ paint }: { paint: Paint }) {
  return (
    <svg className="menu-inside" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice">
      <path d="M-20-20h1320v560H-20z" fill={paint('interior')} />
      <circle cx="640" cy="270" r="125" fill={paint('glow')} stroke={paint('woodDark')} strokeWidth="20" />
      <path d="M582 160v220M698 160v220" stroke={paint('woodDark')} strokeWidth="8" />
      <path d="M80 210h350v16H80zM80 320h350v16H80zM850 210h350v16H850zM850 320h350v16H850z" fill={paint('woodLight')} />
      <path d="M120 170h70q-4 40-35 40t-35-40zM930 280h70q-4 40-35 40t-35-40z" fill={paint('noren')} />
      <path d="M230 170h70q-4 40-35 40t-35-40zM1040 280h70q-4 40-35 40t-35-40z" fill={paint('trim')} />
      {[165, 365, 915, 1115].map((x) => (
        <g key={x}>
          <path d={`M${x}-10v40`} />
          <rect x={x - 48} y="22" width="96" height="104" rx="40" fill={paint('lantern')} />
          <path d={`M${x - 46} 56q46 14 92 0M${x - 46} 88q46 14 92 0`} stroke={paint('roof')} />
        </g>
      ))}
      <path d="M598 412c0-52 84-52 84 0" stroke={paint('woodDark')} strokeWidth="8" />
      <path d="M690 434c24-2 24-34 46-34-4 30-14 62-46 62z" fill={paint('noren')} />
      <path d="M574 452c0-26 28-40 66-40s66 14 66 40-20 44-32 44h-68c-12 0-32-18-32-44z" fill={paint('noren')} />
      <path d="M606 414c0-14 68-14 68 0z" fill={paint('trim')} />
      <path d="M500 454h44l-5 42h-34zM446 454h44l-5 42h-34z" fill={paint('trim')} />
      <path d="M-20 490h1320v160H-20z" fill={paint('counter')} />
      <path d="M-20 646h1320v100H-20z" fill={paint('woodLight')} />
      <path d="M160 650v100M400 650v100M640 650v100M880 650v100M1120 650v100" stroke={paint('woodDark')} strokeWidth="12" />
    </svg>
  );
}

/** Stands in for the 3D until its first frame, and stays if the 3D never loads. */
export function Backdrop() {
  const { stage, time, name, sceneReady } = useSite();
  const paint: Paint = (key) => theme[key][time === 'day' ? 0 : 1];
  const sky = `linear-gradient(${paint('skyTop')}, ${paint('skyHorizon')})`;
  return (
    <div className="menu-backdrop" data-hidden={sceneReady} data-time={time} aria-hidden="true" style={{ background: sky }}>
      {stage === 'street' ? (
        <>
          <div className="menu-sun" />
          <div className="menu-ground" style={{ background: paint('ground') }} />
          <Shop paint={paint} sign={withName(site.restaurant, name)} />
        </>
      ) : (
        <Counter paint={paint} />
      )}
    </div>
  );
}
