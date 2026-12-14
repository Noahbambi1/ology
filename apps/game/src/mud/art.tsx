/**
 * Doodle kids.
 *
 * Hair is never brown and never leaves the top of the head. Mud is the only brown thing
 * on the page: a splat across the forehead that drips. That difference is the whole
 * puzzle, so nothing else is allowed to look like it.
 */

const INK = '#2f2a24';
const SKIN = '#ffd7a8';
const MUD = '#7a4a1e';
const MUD_HI = '#b5804c';

export const SHIRTS = ['#e8544a', '#3d8fd4', '#58b84f', '#f0b429', '#9b6bd0', '#19b4a6'];
const HAIRS = ['#2f2a24', '#f6c634', '#ff8a1f'];

const shirtOf = (who: number) => SHIRTS[who % SHIRTS.length];
const hairOf = (who: number) => HAIRS[who % HAIRS.length];

/** The hand-drawn wobble. Mount once; every doodle references it by id. */
export function WobbleDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <filter id="wob" x="-18%" y="-18%" width="136%" height="136%">
          <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.1" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}

function HairBehind({ style, col }: { style: number; col: string }) {
  if (style % 4 !== 1) return null;
  return (
    <>
      <circle cx="11" cy="21" r="7.5" fill={col} stroke={INK} strokeWidth="2.6" />
      <circle cx="59" cy="21" r="7.5" fill={col} stroke={INK} strokeWidth="2.6" />
    </>
  );
}

function HairFront({ style, col }: { style: number; col: string }) {
  const o = { fill: col, stroke: INK, strokeWidth: 2.6, strokeLinejoin: 'round' as const };
  switch (style % 4) {
    case 0:
      return <path d="M15 24 Q13 8 35 8 Q57 8 55 24 L49 17 L44 23 L39 16 L34 23 L29 16 L24 23 L20 17 Z" {...o} />;
    case 1:
      return <path d="M16 22 Q17 8 35 8 Q53 8 54 22 Q44 15 35 15 Q26 15 16 22 Z" {...o} />;
    case 2:
      return (
        <>
          {[[19, 19], [26, 13], [35, 10], [44, 13], [51, 19]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="6.6" {...o} />
          ))}
        </>
      );
    default:
      return <path d="M29 13 Q26 1 34 6 Q36 -1 40 5 Q47 1 42 13 Z" {...o} />;
  }
}

function Mud() {
  return (
    <>
      <path
        d="M20 27 Q18 21 25 21 Q28 17 34 20 Q40 16 45 20 Q52 20 51 26 Q54 30 49 32 L49 36 Q47.5 39 46 36 L46 33 Q42 35 38.5 33 L38.5 36 Q36.7 38.6 35 36 L35 33 Q30 35 26 33 L26 43 Q24 46.5 22 43 L22 32 Q19 31 20 27 Z"
        fill={MUD} stroke={INK} strokeWidth="2.4" strokeLinejoin="round"
      />
      <path d="M26 25.5 Q29 22.5 33 24.5" fill="none" stroke={MUD_HI} strokeWidth="2" strokeLinecap="round" />
      <path d="M41 24 Q44 23 46 25" fill="none" stroke={MUD_HI} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="48" cy="45" r="1.8" fill={MUD} />
      <circle cx="51.5" cy="41" r="1.2" fill={MUD} />
      <circle cx="18.5" cy="38" r="1.2" fill={MUD} />
    </>
  );
}

function Head({ muddy, style, col }: { muddy: boolean; style: number; col: string }) {
  return (
    <>
      <HairBehind style={style} col={col} />
      <circle cx="35" cy="33" r="21" fill={SKIN} stroke={INK} strokeWidth="3.4" />
      <HairFront style={style} col={col} />
      {muddy && <Mud />}
      <circle cx="28" cy="42" r="2.6" fill={INK} />
      <circle cx="42" cy="42" r="2.6" fill={INK} />
      <path d="M29 48 Q35 53 41 48" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
    </>
  );
}

function Body({ shirt }: { shirt: string }) {
  return (
    <>
      <path d="M24 100 L24 80" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M46 100 L46 80" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M19 81 Q19 55 35 55 Q51 55 51 81 Z" fill={shirt} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M20 65 L8 76" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M50 65 L62 76" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    </>
  );
}

/** A kid facing you. `who` picks the shirt, hair colour and hairstyle. */
export function KidFront({ who, muddy }: { who: number; muddy: boolean }) {
  return (
    <svg viewBox="0 0 70 104" aria-hidden="true">
      <g filter="url(#wob)">
        <Body shirt={shirtOf(who)} />
        <Head muddy={muddy} style={who} col={hairOf(who)} />
      </g>
    </svg>
  );
}

/** You, from behind. You can see every forehead but this one. */
export function KidBack({ who }: { who: number }) {
  return (
    <svg viewBox="0 0 70 104" aria-hidden="true">
      <g filter="url(#wob)">
        <Body shirt={shirtOf(who)} />
        <circle cx="35" cy="33" r="21" fill={SKIN} stroke={INK} strokeWidth="3.4" />
        <path
          d="M14.5 36 Q11 8 35 8 Q59 8 55.5 36 L50 42 L45 37 L40 43 L35 37 L30 43 L25 37 L20 42 Z"
          fill={hairOf(who)} stroke={INK} strokeWidth="2.8" strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/** Head and shoulders, for the thought bubbles: one of the two of you still possible. */
export function KidMini({ muddy }: { muddy: boolean }) {
  return (
    <svg viewBox="4 2 62 62" width="62" height="62" aria-hidden="true">
      <g filter="url(#wob)">
        <path d="M19 81 Q19 55 35 55 Q51 55 51 81 Z" fill="#fff" stroke={INK} strokeWidth="3.4" />
        <Head muddy={muddy} style={0} col={hairOf(0)} />
      </g>
    </svg>
  );
}

/** The muddy face on the sign. */
export function MudFace() {
  return (
    <svg viewBox="9 3 52 54" width="36" height="37" aria-hidden="true">
      <g filter="url(#wob)">
        <Head muddy style={3} col={hairOf(0)} />
      </g>
    </svg>
  );
}

export function Cloud({ width, style }: { width: number; style: React.CSSProperties }) {
  return (
    <svg className="cloud" width={width} height={width * 0.46} viewBox="0 0 96 44" style={style} aria-hidden="true">
      <path
        d="M12 34 Q4 34 5 26 Q6 18 15 19 Q18 7 32 9 Q40 2 50 9 Q62 5 66 16 Q80 14 82 24 Q90 25 88 34 Z"
        fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" filter="url(#wob)"
      />
    </svg>
  );
}
