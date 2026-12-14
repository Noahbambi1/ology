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

/** Big cartoon eyes. On the island the colour of these is the whole puzzle. */
function BigEyes({ col }: { col: string }) {
  return (
    <>
      {[26.5, 43.5].map((x) => (
        <g key={x}>
          <circle cx={x} cy="38" r="6.8" fill="#fff" stroke={INK} strokeWidth="2.4" />
          <circle cx={x} cy="38.6" r="4.3" fill={col} />
          <circle cx={x} cy="38.6" r="1.7" fill={INK} />
          <circle cx={x + 1.6} cy="36.6" r="1.1" fill="#fff" />
        </g>
      ))}
    </>
  );
}

function Flower() {
  return (
    <g>
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx="52" cy="11" r="3.4" fill="#ff6fa5" stroke={INK} strokeWidth="1.6" transform={`rotate(${a} 52 16)`} />
      ))}
      <circle cx="52" cy="16" r="2.6" fill="#ffe14d" stroke={INK} strokeWidth="1.6" />
    </g>
  );
}

function Head({ muddy = false, eyes, style, col }: { muddy?: boolean; eyes?: string; style: number; col: string }) {
  return (
    <>
      <HairBehind style={style} col={col} />
      <circle cx="35" cy="33" r="21" fill={SKIN} stroke={INK} strokeWidth="3.4" />
      <HairFront style={style} col={col} />
      {muddy && <Mud />}
      {eyes ? (
        <>
          <BigEyes col={eyes} />
          <Flower />
          <path d="M30 48.5 Q35 52.5 40 48.5" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="28" cy="42" r="2.6" fill={INK} />
          <circle cx="42" cy="42" r="2.6" fill={INK} />
          <path d="M29 48 Q35 53 41 48" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}
    </>
  );
}

function Body({ shirt, skirt = false }: { shirt: string; skirt?: boolean }) {
  return (
    <>
      <path d="M24 100 L24 80" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M46 100 L46 80" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M19 81 Q19 55 35 55 Q51 55 51 81 Z" fill={shirt} stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M20 65 L8 76" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M50 65 L62 76" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      {skirt && (
        <path
          d="M18 76 L21 90 L25 81 L29 91 L33 81 L37 91 L41 81 L45 91 L49 81 L52 76 Z"
          fill="#7ccb3f" stroke={INK} strokeWidth="2.6" strokeLinejoin="round"
        />
      )}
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

/* ------------------------------------------------------------------ the island */

export const BLUE = '#1d9df2';
export const BROWN = '#6b3f1a';
const eyeOf = (blue: boolean) => (blue ? BLUE : BROWN);

/** An islander facing you. Everyone's eyes are on show but your own. */
export function IsleFront({ who, marked }: { who: number; marked: boolean }) {
  return (
    <svg viewBox="0 0 70 104" aria-hidden="true">
      <g filter="url(#wob)">
        <Body shirt={shirtOf(who + 3)} skirt />
        <Head eyes={eyeOf(marked)} style={who + 1} col={hairOf(who)} />
      </g>
    </svg>
  );
}

export function IsleBack({ who }: { who: number }) {
  return (
    <svg viewBox="0 0 70 104" aria-hidden="true">
      <g filter="url(#wob)">
        <Body shirt={shirtOf(who + 3)} skirt />
        <circle cx="35" cy="33" r="21" fill={SKIN} stroke={INK} strokeWidth="3.4" />
        <path
          d="M14.5 34 Q11 8 35 8 Q59 8 55.5 34 Q50 42 42 40 Q35 45 28 40 Q20 42 14.5 34 Z"
          fill={hairOf(who)} stroke={INK} strokeWidth="2.8" strokeLinejoin="round"
        />
        <Flower />
      </g>
    </svg>
  );
}

export function IsleMini({ marked }: { marked: boolean }) {
  return (
    <svg viewBox="4 2 62 62" width="62" height="62" aria-hidden="true">
      <g filter="url(#wob)">
        <path d="M19 81 Q19 55 35 55 Q51 55 51 81 Z" fill="#fff" stroke={INK} strokeWidth="3.4" />
        <Head eyes={eyeOf(marked)} style={1} col={hairOf(0)} />
      </g>
    </svg>
  );
}

/** One blue eye, for the sign. */
export function BlueEye() {
  return (
    <svg viewBox="0 0 40 30" width="40" height="30" aria-hidden="true">
      <g filter="url(#wob)">
        <path d="M3 15 Q20 -3 37 15 Q20 33 3 15 Z" fill="#fff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="20" cy="15" r="8" fill={BLUE} stroke={INK} strokeWidth="2" />
        <circle cx="20" cy="15" r="3.4" fill={INK} />
        <circle cx="23" cy="11.5" r="2" fill="#fff" />
      </g>
    </svg>
  );
}

export function Palm({ style }: { style: React.CSSProperties }) {
  return (
    <svg className="palm" viewBox="0 0 120 200" style={style} aria-hidden="true">
      <g filter="url(#wob)" stroke={INK} strokeLinejoin="round" strokeLinecap="round">
        <path d="M52 200 Q46 130 62 62 L72 64 Q60 130 68 200 Z" fill="#c89b5c" strokeWidth="3.4" />
        <path d="M54 170 L66 168 M53 140 L64 137 M55 110 L66 106 M59 84 L69 80" fill="none" strokeWidth="2.6" />
        <path d="M66 62 Q30 30 4 52 Q34 44 62 68 Z" fill="#58b84f" strokeWidth="3.2" />
        <path d="M66 62 Q52 14 18 12 Q46 28 60 66 Z" fill="#7ccb3f" strokeWidth="3.2" />
        <path d="M66 62 Q92 16 118 26 Q88 34 72 68 Z" fill="#58b84f" strokeWidth="3.2" />
        <path d="M66 62 Q104 48 116 76 Q94 60 68 70 Z" fill="#7ccb3f" strokeWidth="3.2" />
        <circle cx="62" cy="68" r="6" fill="#8a5a2b" strokeWidth="2.6" />
        <circle cx="72" cy="70" r="5.5" fill="#8a5a2b" strokeWidth="2.6" />
      </g>
    </svg>
  );
}

export function Sun({ style }: { style: React.CSSProperties }) {
  return (
    <svg className="sun" viewBox="0 0 80 80" width="72" height="72" style={style} aria-hidden="true">
      <g filter="url(#wob)" stroke={INK} strokeLinecap="round">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <path key={a} d="M40 6 L40 14" strokeWidth="3.4" transform={`rotate(${a} 40 40)`} />
        ))}
        <circle cx="40" cy="40" r="18" fill="#ffd23f" strokeWidth="3.4" />
      </g>
    </svg>
  );
}

export function Boat({ style }: { style?: React.CSSProperties }) {
  return (
    <svg className="boat" viewBox="0 0 90 70" width="84" height="65" style={style} aria-hidden="true">
      <g filter="url(#wob)" stroke={INK} strokeLinejoin="round" strokeLinecap="round">
        <path d="M44 8 L44 46" strokeWidth="3.2" />
        <path d="M48 10 L74 42 L48 42 Z" fill="#fff" strokeWidth="3" />
        <path d="M40 16 L22 42 L40 42 Z" fill="#ff7a3d" strokeWidth="3" />
        <path d="M8 46 L82 46 Q76 64 64 64 L26 64 Q14 64 8 46 Z" fill="#c89b5c" strokeWidth="3.4" />
      </g>
    </svg>
  );
}
