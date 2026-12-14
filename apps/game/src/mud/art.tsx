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

/* ------------------------------------------------------------------ the castle */

export type Nature = 'knight' | 'knave';
export const CASTLE_NAMES = ['Red', 'Blue', 'Green', 'Yellow'];
/** Darker than the shirts, so a name is readable as text on white. */
export const CASTLE_INKS = ['#d43d33', '#2a78bd', '#3c9434', '#b98300'];

function Helmet({ plume }: { plume: string }) {
  return (
    <>
      <path d="M35 7 Q27 -9 45 -7 Q39 -3 42 6 Z" fill={plume} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M12.5 31 Q12 6 35 6 Q58 6 57.5 31 L57.5 35 L12.5 35 Z" fill="#cfd8e0" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M13 28 L57 28" stroke={INK} strokeWidth="2.4" />
      <path d="M35 6 L35 28" stroke={INK} strokeWidth="2.2" />
      <path d="M20 14 Q24 10 29 10" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </>
  );
}

function JesterHat() {
  return (
    <>
      <path d="M12.5 33 Q9 14 1 6 Q20 6 30 16 L35 9 L40 16 Q50 6 69 6 Q61 14 57.5 33 Z" fill="#9b6bd0" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M35 9 L35 30" stroke={INK} strokeWidth="2.2" />
      <path d="M12.5 28 L57.5 28 L57.5 35 L12.5 35 Z" fill="#ffd23f" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="1.5" cy="6" r="4" fill="#ffd23f" stroke={INK} strokeWidth="2.2" />
      <circle cx="68.5" cy="6" r="4" fill="#ffd23f" stroke={INK} strokeWidth="2.2" />
    </>
  );
}

/**
 * Someone at the castle gate. Until the reveal they all look alike in kind: nothing
 * about a face tells a knight from a knave. That is the puzzle.
 */
export function GateKid({ who, nature }: { who: number; nature: Nature | null }) {
  return (
    <svg viewBox="-4 -12 78 116" aria-hidden="true">
      <g filter="url(#wob)">
        <Body shirt={shirtOf(who)} />
        <circle cx="35" cy="33" r="21" fill={SKIN} stroke={INK} strokeWidth="3.4" />
        {nature === null && <HairFront style={who + 1} col={hairOf(who + 1)} />}
        {nature === 'knight' && <Helmet plume={shirtOf(who)} />}
        {nature === 'knave' && <JesterHat />}
        <circle cx="28" cy="42" r="2.6" fill={INK} />
        <circle cx="42" cy="42" r="2.6" fill={INK} />
        {nature === 'knave' ? (
          <>
            <path d="M23 37.5 L31 39.5 M47 37.5 L39 39.5" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M29 48 Q37 53 43 46" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          </>
        ) : (
          <path d="M29 48 Q35 53 41 48" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
        )}
      </g>
    </svg>
  );
}

/** Small marks for the labels the player hangs on people. */
export function NatureIcon({ nature }: { nature: Nature }) {
  return nature === 'knight' ? (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M12 2.5 L20.5 5.5 V12 Q20.5 18.5 12 22 Q3.5 18.5 3.5 12 V5.5 Z" fill="#cfd8e0" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M12 6.5 V18 M7.5 11 H16.5" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M4 20 Q3 10 1.5 5.5 Q8 6 10.5 10 L12 6 L13.5 10 Q16 6 22.5 5.5 Q21 10 20 20 Z" fill="#9b6bd0" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M4 16.5 H20" stroke={INK} strokeWidth="2.2" />
    </svg>
  );
}

export function Castle({ style }: { style: React.CSSProperties }) {
  return (
    <svg className="castle" viewBox="0 0 400 220" preserveAspectRatio="xMidYMax meet" style={style} aria-hidden="true">
      <g filter="url(#wob)" stroke={INK} strokeLinejoin="round" strokeLinecap="round">
        <path d="M70 220 V96 H86 V84 H102 V96 H118 V84 H134 V96 H150 V84 H166 V96 H182 V84 H198 V96 H214 V84 H230 V96 H246 V84 H262 V96 H278 V84 H294 V96 H310 V84 H330 V220 Z" fill="#e4dfd6" strokeWidth="3.4" />
        <path d="M30 220 V52 H44 V40 H58 V52 H72 V40 H86 V52 H100 V220 Z" fill="#efeae1" strokeWidth="3.4" />
        <path d="M300 220 V52 H314 V40 H328 V52 H342 V40 H356 V52 H370 V220 Z" fill="#efeae1" strokeWidth="3.4" />
        <path d="M172 220 V160 Q172 128 200 128 Q228 128 228 160 V220 Z" fill="#b9814a" strokeWidth="3.4" />
        <path d="M200 130 V220 M176 170 H224 M176 196 H224" strokeWidth="2.4" fill="none" />
        <path d="M58 100 Q58 88 65 88 Q72 88 72 100 V118 H58 Z M328 100 Q328 88 335 88 Q342 88 342 100 V118 H328 Z" fill="#6f665b" strokeWidth="2.8" />
        <path d="M65 40 V8" strokeWidth="3" />
        <path d="M65 9 L92 16 L65 24 Z" fill="#e8544a" strokeWidth="2.8" />
        <path d="M335 40 V8" strokeWidth="3" />
        <path d="M335 9 L362 16 L335 24 Z" fill="#3d8fd4" strokeWidth="2.8" />
        <path d="M120 130 H144 M132 150 H156 M252 126 H276 M244 150 H268 M122 180 H146 M260 184 H284" strokeWidth="2.2" fill="none" opacity=".45" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ the cave */

export const DRAGON_HUES = ['#39c08a', '#f08a3c'];
export const DRAGON_INKS = ['#7ff0c0', '#ffc089'];

/**
 * A door dragon. The two differ in colour only so you can tell them apart; nothing about
 * either says which one lies, until `told` gives it away at the end.
 */
export function Dragon({ side, told, flip }: { side: number; told: 'liar' | 'true' | null; flip?: boolean }) {
  const c = DRAGON_HUES[side];
  return (
    <svg viewBox="0 0 120 130" aria-hidden="true">
      <g filter="url(#wob)" stroke={INK} strokeLinejoin="round" strokeLinecap="round" transform={flip ? 'translate(120 0) scale(-1 1)' : undefined}>
        <path d="M30 112 Q4 118 6 96 Q8 86 18 90 Q14 100 28 100" fill={c} strokeWidth="3.4" />
        <path d="M40 62 Q14 40 22 22 Q30 40 44 40 Q40 28 50 22 Q52 40 60 48 Z" fill="#fff3c4" strokeWidth="3" />
        <path d="M30 118 Q22 70 52 60 Q84 54 90 88 Q94 110 86 118 Z" fill={c} strokeWidth="3.4" />
        <path d="M48 116 Q44 86 60 78 Q76 84 74 116 Z" fill="#fff3c4" strokeWidth="2.8" />
        <path d="M50 92 H72 M49 103 H74" strokeWidth="2.2" fill="none" />
        <path d="M34 118 Q30 124 38 124 H50 Q52 118 46 118 Z M70 118 Q66 124 74 124 H88 Q90 118 84 118 Z" fill={c} strokeWidth="3" />
        <path d="M58 64 Q50 30 76 22 Q106 16 112 38 Q116 52 100 56 Q88 60 84 70 Z" fill={c} strokeWidth="3.4" />
        <path d="M70 24 L64 8 L78 20 Z M88 20 L90 4 L98 20 Z" fill="#fff3c4" strokeWidth="2.8" />
        <circle cx="84" cy="34" r="7.5" fill="#fff" strokeWidth="2.6" />
        <circle cx="86" cy="35" r="3" fill={INK} stroke="none" />
        <circle cx="106" cy="38" r="1.8" fill={INK} stroke="none" />
        {told === 'liar' ? (
          <>
            <path d="M92 50 Q102 54 110 48" fill="none" strokeWidth="2.8" />
            <path d="M102 52 Q106 66 100 70 L104 62 L108 70 Q110 60 106 52" fill="#ff5d73" strokeWidth="2.4" />
            <path d="M76 24 L92 29" strokeWidth="2.8" />
          </>
        ) : (
          <path d="M92 48 Q102 54 110 46" fill="none" strokeWidth="2.8" />
        )}
        {told === 'true' && <ellipse cx="84" cy="2" rx="16" ry="4.5" fill="none" stroke="#ffd23f" strokeWidth="4" />}
      </g>
    </svg>
  );
}

/** A cave door. Shut until walked through; then it shows what was behind it. */
export function CaveDoor({ open }: { open: 'gold' | 'drop' | null }) {
  return (
    <svg viewBox="0 0 90 130" aria-hidden="true">
      <g filter="url(#wob)" stroke={INK} strokeLinejoin="round" strokeLinecap="round">
        <path d="M4 128 V52 Q4 4 45 4 Q86 4 86 52 V128 Z" fill="#8d86a8" strokeWidth="3.4" />
        {open === null && (
          <>
            <path d="M14 128 V54 Q14 16 45 16 Q76 16 76 54 V128 Z" fill="#b9814a" strokeWidth="3.2" />
            <path d="M45 16 V128 M14 62 H76 M14 96 H76" strokeWidth="2.4" fill="none" />
            <circle cx="37" cy="80" r="3.4" fill="#ffd23f" strokeWidth="2.2" />
            <circle cx="53" cy="80" r="3.4" fill="#ffd23f" strokeWidth="2.2" />
          </>
        )}
        {open === 'gold' && (
          <>
            <path d="M14 128 V54 Q14 16 45 16 Q76 16 76 54 V128 Z" fill="#fff3c4" strokeWidth="3.2" />
            <path d="M18 128 Q22 96 45 92 Q68 96 72 128 Z" fill="#ffd23f" strokeWidth="3" />
            <circle cx="36" cy="108" r="6" fill="#ffe680" strokeWidth="2.4" />
            <circle cx="54" cy="114" r="6" fill="#ffe680" strokeWidth="2.4" />
            <circle cx="46" cy="98" r="6" fill="#ffe680" strokeWidth="2.4" />
            <path d="M30 60 L33 68 L41 70 L33 72 L30 80 L27 72 L19 70 L27 68 Z M60 40 L62 46 L68 48 L62 50 L60 56 L58 50 L52 48 L58 46 Z" fill="#fff" strokeWidth="2" />
          </>
        )}
        {open === 'drop' && (
          <>
            <path d="M14 128 V54 Q14 16 45 16 Q76 16 76 54 V128 Z" fill="#1d1830" strokeWidth="3.2" />
            <path d="M14 128 L34 104 H56 L76 128 Z" fill="#0c0a16" strokeWidth="2.6" />
            <path d="M40 44 V70 M50 50 V82 M33 62 V84 M57 38 V60" stroke="#6f66a0" strokeWidth="2.6" fill="none" />
            <path d="M36 90 l4 6 l4 -6 M48 94 l4 6 l4 -6" stroke="#6f66a0" strokeWidth="2.4" fill="none" />
          </>
        )}
      </g>
    </svg>
  );
}

export function Torch({ style }: { style: React.CSSProperties }) {
  return (
    <svg className="torch" viewBox="0 0 30 60" style={style} aria-hidden="true">
      <g filter="url(#wob)" stroke={INK} strokeLinejoin="round">
        <path d="M11 30 H19 L17 58 H13 Z" fill="#b9814a" strokeWidth="2.6" />
        <path className="flame" d="M15 2 Q26 16 21 26 Q18 32 15 32 Q12 32 9 26 Q4 16 15 2 Z" fill="#ffb02e" strokeWidth="2.6" />
        <path d="M15 14 Q20 22 17 27 Q15 30 13 27 Q10 22 15 14 Z" fill="#fff3c4" stroke="none" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ the river */

const S = { stroke: INK, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

export function Wolf() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <g filter="url(#wob)" {...S}>
        <path d="M14 70 Q8 40 26 34 L22 12 L38 26 Q44 24 50 26 L64 10 L60 34 Q76 44 66 70 Z" fill="#8f98a8" strokeWidth="3.2" />
        <path d="M30 70 Q28 52 42 50 Q56 52 54 70 Z" fill="#e9edf2" strokeWidth="2.6" />
        <path d="M32 44 L40 46 M56 44 L48 46" strokeWidth="2.6" />
        <circle cx="35" cy="49" r="2.6" fill={INK} stroke="none" />
        <circle cx="51" cy="49" r="2.6" fill={INK} stroke="none" />
        <path d="M39 58 H47 L43 63 Z" fill={INK} strokeWidth="2" />
        <path d="M36 66 l3 4 l3 -4 M44 66 l3 4 l3 -4" fill="#fff" strokeWidth="2" />
      </g>
    </svg>
  );
}

export function Goat() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <g filter="url(#wob)" {...S}>
        <path d="M28 26 Q18 10 8 14 Q18 16 22 30 M52 26 Q62 10 72 14 Q62 16 58 30" fill="none" strokeWidth="4" />
        <path d="M22 34 L8 38 L22 42 M58 34 L72 38 L58 42" fill="#fff" strokeWidth="2.8" />
        <path d="M22 28 Q40 16 58 28 Q62 52 50 66 Q40 72 30 66 Q18 52 22 28 Z" fill="#fff" strokeWidth="3.2" />
        <circle cx="32" cy="40" r="2.8" fill={INK} stroke="none" />
        <circle cx="48" cy="40" r="2.8" fill={INK} stroke="none" />
        <path d="M33 56 Q40 62 47 56 Q40 50 33 56 Z" fill="#ffb6c1" strokeWidth="2.4" />
        <path d="M36 68 Q40 80 44 68" fill="#fff" strokeWidth="2.6" />
      </g>
    </svg>
  );
}

export function Cabbage() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <g filter="url(#wob)" {...S}>
        <path d="M10 46 Q4 22 28 24 Q40 8 54 22 Q78 22 70 48 Q70 72 40 72 Q10 72 10 46 Z" fill="#7fd05a" strokeWidth="3.2" />
        <path d="M40 72 Q36 50 40 30 M40 56 Q26 50 20 38 M40 52 Q54 48 60 36 M40 44 Q32 38 30 30 M40 42 Q48 36 50 30" fill="none" strokeWidth="2.4" />
      </g>
    </svg>
  );
}

export function Farmer() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <g filter="url(#wob)" {...S}>
        <path d="M22 78 Q20 54 40 54 Q60 54 58 78 Z" fill="#3d8fd4" strokeWidth="3.2" />
        <circle cx="40" cy="38" r="17" fill={SKIN} strokeWidth="3.2" />
        <path d="M10 26 H70 M22 26 Q24 6 40 6 Q56 6 58 26 Z" fill="#f2c14e" strokeWidth="3.2" />
        <circle cx="34" cy="38" r="2.4" fill={INK} stroke="none" />
        <circle cx="46" cy="38" r="2.4" fill={INK} stroke="none" />
        <path d="M34 45 Q40 50 46 45" fill="none" strokeWidth="2.6" />
      </g>
    </svg>
  );
}

export function Rowboat() {
  return (
    <svg viewBox="0 0 160 50" preserveAspectRatio="none" aria-hidden="true">
      <g filter="url(#wob)" {...S}>
        <path d="M4 8 H156 Q150 44 124 46 H36 Q10 44 4 8 Z" fill="#b9814a" strokeWidth="3.4" />
        <path d="M12 22 H148" strokeWidth="2.4" fill="none" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ the well */

/** A plain jug with no marks on it. `level` is how full, 0 to 1. */
export function Jug({ size, level }: { size: number; level: number }) {
  const h = 26 + size * 16;          // taller jugs hold more
  const top = 118 - h;
  const water = h * level;
  return (
    <svg viewBox="0 0 80 124" aria-hidden="true">
      <defs>
        <clipPath id={`jug${size}`}><path d={`M14 ${top} H66 V110 Q66 118 58 118 H22 Q14 118 14 110 Z`} /></clipPath>
      </defs>
      <g filter="url(#wob)" {...S}>
        <path d={`M14 ${top} H66 V110 Q66 118 58 118 H22 Q14 118 14 110 Z`} fill="#ffffffaa" strokeWidth="3.4" />
        <rect x="10" y={118 - water} width="60" height={water + 2} fill="#4db6f0" stroke="none" clipPath={`url(#jug${size})`} style={{ transition: 'y .45s, height .45s' }} />
        <path d={`M14 ${top} H66 V110 Q66 118 58 118 H22 Q14 118 14 110 Z`} fill="none" strokeWidth="3.4" />
        <path d={`M10 ${top} H70`} strokeWidth="4" />
        <path d={`M66 ${top + 10} Q80 ${top + 12} 78 ${top + 26} Q76 ${top + 36} 66 ${top + 34}`} fill="none" strokeWidth="3.4" />
      </g>
    </svg>
  );
}

export function Well() {
  return (
    <svg viewBox="0 0 120 130" aria-hidden="true">
      <g filter="url(#wob)" {...S}>
        <path d="M24 60 V22 M96 60 V22" strokeWidth="5" />
        <path d="M8 26 L60 4 L112 26 Z" fill="#e8544a" strokeWidth="3.4" />
        <path d="M24 34 H96" strokeWidth="3" />
        <path d="M60 34 V52" strokeWidth="2.6" />
        <path d="M52 52 H68 L66 66 H54 Z" fill="#b9814a" strokeWidth="2.8" />
        <path d="M12 64 H108 V118 Q108 126 100 126 H20 Q12 126 12 118 Z" fill="#b8b3c4" strokeWidth="3.4" />
        <ellipse cx="60" cy="64" rx="48" ry="9" fill="#4db6f0" strokeWidth="3.2" />
        <path d="M12 86 H108 M12 106 H108 M40 64 V86 M80 64 V86 M26 86 V106 M60 86 V106 M94 86 V106 M40 106 V126 M80 106 V126" strokeWidth="2.2" fill="none" opacity=".5" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ the night bridge */

export function Snail() {
  return (
    <svg viewBox="0 0 80 70" aria-hidden="true">
      <g filter="url(#wob)" {...S}>
        <path d="M6 62 Q4 50 16 50 H60 Q66 34 62 26 Q72 30 70 50 Q72 62 62 62 Z" fill="#f6c27a" strokeWidth="3.2" />
        <circle cx="34" cy="36" r="20" fill="#e8544a" strokeWidth="3.2" />
        <path d="M34 36 Q40 30 44 36 Q46 46 34 48 Q22 46 24 34 Q28 22 40 24" fill="none" strokeWidth="2.6" />
        <path d="M62 28 L58 12 M68 30 L72 14" strokeWidth="2.8" />
        <circle cx="58" cy="11" r="3" fill={INK} stroke="none" /><circle cx="72" cy="13" r="3" fill={INK} stroke="none" />
      </g>
    </svg>
  );
}

export function Tortoise() {
  return (
    <svg viewBox="0 0 80 70" aria-hidden="true">
      <g filter="url(#wob)" {...S}>
        <path d="M16 56 V66 H26 V56 M48 56 V66 H58 V56" fill="#8fce6a" strokeWidth="3" />
        <path d="M56 44 Q74 40 74 30 Q72 22 62 26 Q56 30 56 44 Z" fill="#8fce6a" strokeWidth="3.2" />
        <path d="M6 56 Q8 22 34 22 Q60 22 62 56 Z" fill="#3fa35a" strokeWidth="3.2" />
        <path d="M34 22 V56 M18 34 L50 34 M12 46 H58" strokeWidth="2.4" fill="none" />
        <circle cx="67" cy="31" r="2.4" fill={INK} stroke="none" />
      </g>
    </svg>
  );
}

export function Fox() {
  return (
    <svg viewBox="0 0 80 70" aria-hidden="true">
      <g filter="url(#wob)" {...S}>
        <path d="M14 30 L10 6 L30 18 Q40 14 50 18 L70 6 L66 30 Q70 50 40 66 Q10 50 14 30 Z" fill="#f08a3c" strokeWidth="3.2" />
        <path d="M22 44 Q40 34 58 44 Q52 58 40 66 Q28 58 22 44 Z" fill="#fff" strokeWidth="2.6" />
        <circle cx="30" cy="34" r="2.8" fill={INK} stroke="none" /><circle cx="50" cy="34" r="2.8" fill={INK} stroke="none" />
        <circle cx="40" cy="52" r="3.6" fill={INK} stroke="none" />
      </g>
    </svg>
  );
}

export function Hare() {
  return (
    <svg viewBox="0 0 80 70" aria-hidden="true">
      <g filter="url(#wob)" {...S}>
        <path d="M28 30 Q20 2 30 2 Q38 4 36 28 M44 28 Q44 2 52 2 Q62 4 52 30" fill="#e9e2d8" strokeWidth="3.2" />
        <path d="M18 46 Q18 26 40 26 Q62 26 62 46 Q62 66 40 66 Q18 66 18 46 Z" fill="#e9e2d8" strokeWidth="3.2" />
        <circle cx="31" cy="42" r="2.8" fill={INK} stroke="none" /><circle cx="49" cy="42" r="2.8" fill={INK} stroke="none" />
        <path d="M37 50 H43 L40 54 Z" fill="#ff8fa0" strokeWidth="2" />
        <path d="M40 54 V60 M36 58 Q40 62 44 58" fill="none" strokeWidth="2.2" />
      </g>
    </svg>
  );
}

export function Lamp() {
  return (
    <svg viewBox="0 0 40 56" aria-hidden="true">
      <g filter="url(#wob)" {...S}>
        <path d="M12 12 Q20 -2 28 12" fill="none" strokeWidth="3" />
        <path d="M8 14 H32 L30 46 H10 Z" fill="#fff3a8" strokeWidth="3" />
        <path d="M6 12 H34 M8 48 H32" strokeWidth="4" />
        <path d="M20 22 Q26 32 20 40 Q14 32 20 22 Z" fill="#ffb02e" strokeWidth="2.2" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ the flock */

export function Sheep() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <g filter="url(#wob)" {...S}>
        <path d="M28 66 V76 M52 66 V76" strokeWidth="4" />
        <path d="M18 54 Q6 50 12 38 Q8 26 22 24 Q26 12 40 16 Q54 12 58 24 Q72 26 68 38 Q74 50 62 54 Q58 68 40 66 Q22 68 18 54 Z" fill="#fff" strokeWidth="3.2" />
        <path d="M28 30 Q40 22 52 30 Q54 46 46 54 Q40 58 34 54 Q26 46 28 30 Z" fill="#4a4452" strokeWidth="3" />
        <circle cx="35" cy="38" r="3.6" fill="#fff" stroke="none" /><circle cx="45" cy="38" r="3.6" fill="#fff" stroke="none" />
        <circle cx="35.5" cy="38.5" r="1.6" fill={INK} stroke="none" /><circle cx="45.5" cy="38.5" r="1.6" fill={INK} stroke="none" />
        <path d="M24 32 L16 30 M56 32 L64 30" strokeWidth="4" stroke="#4a4452" />
      </g>
    </svg>
  );
}

export function Crown() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <g {...S}>
        <path d="M6 32 L4 12 L13 20 L20 6 L27 20 L36 12 L34 32 Z" fill="#ffd23f" strokeWidth="3" />
        <path d="M6 32 H34" strokeWidth="4" />
        <circle cx="20" cy="6" r="3" fill="#ff5d73" strokeWidth="2" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ the kitchen */

/** An hourglass. `top` and `bottom` are how full each bulb is, 0 to 1. */
export function Hourglass({ top, bottom, label, running }: { top: number; bottom: number; label: string; running: boolean }) {
  const id = `hg${label}`;
  return (
    <svg viewBox="0 0 70 112" aria-hidden="true">
      <defs>
        <clipPath id={`${id}t`}><rect x="0" y={54 - 40 * top} width="70" height={40 * top} /></clipPath>
        <clipPath id={`${id}b`}><rect x="0" y={98 - 40 * bottom} width="70" height={40 * bottom} /></clipPath>
      </defs>
      <g {...S}>
        <path d="M13 14 H57 L37 54 H33 Z" fill="#ffffff" strokeWidth="3" />
        <path d="M33 58 H37 L57 98 H13 Z" fill="#ffffff" strokeWidth="3" />
        <path d="M13 14 H57 L37 54 H33 Z" fill="#ffb02e" stroke="none" clipPath={`url(#${id}t)`} />
        <path d="M33 58 H37 L57 98 H13 Z" fill="#ffb02e" stroke="none" clipPath={`url(#${id}b)`} />
        {running && <path className="grain" d="M35 56 V96" stroke="#ffb02e" strokeWidth="3" strokeDasharray="3 5" />}
        <path d="M13 14 H57 L37 54 H33 Z M33 58 H37 L57 98 H13 Z" fill="none" strokeWidth="3.2" />
        <rect x="6" y="4" width="58" height="10" rx="4" fill="#c96f3b" strokeWidth="3" />
        <rect x="6" y="98" width="58" height="10" rx="4" fill="#c96f3b" strokeWidth="3" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ the racecourse */

export const COATS = ['#c9793a', '#8a8f9c', '#f3e3c2', '#5a4032', '#e0a23f'];

/** A horse, side on, galloping to the right. */
export function Horse({ coat }: { coat: string }) {
  return (
    <svg viewBox="0 0 96 72" aria-hidden="true">
      <g {...S} strokeWidth="3.2">
        <path d="M14 30 Q2 30 5 46" fill="none" strokeWidth="5" />
        <path className="leg a" d="M28 46 L20 66" strokeWidth="5" />
        <path className="leg b" d="M36 48 L40 66" strokeWidth="5" />
        <path className="leg b" d="M60 48 L56 66" strokeWidth="5" />
        <path className="leg a" d="M66 46 L76 64" strokeWidth="5" />
        <path d="M16 34 Q14 22 30 22 H56 L66 6 Q70 0 76 6 L90 20 Q94 26 88 28 L78 26 L72 40 Q70 52 56 52 H28 Q16 52 16 40 Z" fill={coat} />
        <path d="M58 20 L66 6" fill="none" stroke="#2f2a24" strokeWidth="6" />
        <circle cx="79" cy="14" r="2.2" fill="#2f2a24" stroke="none" />
      </g>
    </svg>
  );
}

/** A horse's head, face on, for the paddock. */
export function HorseHead({ coat }: { coat: string }) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <g {...S} strokeWidth="3">
        <path d="M14 14 L18 2 L26 12 M46 14 L42 2 L34 12" fill={coat} />
        <path d="M14 14 Q30 4 46 14 L42 44 Q40 56 30 56 Q20 56 18 44 Z" fill={coat} />
        <path d="M26 8 Q30 20 28 26" fill="none" strokeWidth="5" />
        <path d="M20 42 Q30 36 40 42 Q40 56 30 56 Q20 56 20 42 Z" fill="#ffffff66" stroke="none" />
        <circle cx="21" cy="26" r="2.6" fill="#2f2a24" stroke="none" />
        <circle cx="39" cy="26" r="2.6" fill="#2f2a24" stroke="none" />
        <path d="M26 49 v2 M34 49 v2" strokeWidth="2.6" />
      </g>
    </svg>
  );
}

/** The zebra, head on: the same head as the horse, striped, with a dark muzzle and a mane tuft. */
export function ZebraHead() {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <defs><clipPath id="zebra-head"><path d="M14 14 Q30 4 46 14 L42 44 Q40 56 30 56 Q20 56 18 44 Z" /></clipPath></defs>
      <g {...S} strokeWidth="3">
        <path d="M14 14 L18 2 L26 12 M46 14 L42 2 L34 12" fill="#fffdf4" />
        <path d="M14 14 Q30 4 46 14 L42 44 Q40 56 30 56 Q20 56 18 44 Z" fill="#fffdf4" />
        <g clipPath="url(#zebra-head)" stroke="#2f2a24" strokeWidth="3.4" fill="none">
          <path d="M10 18 Q18 19 23 15 M50 18 Q42 19 37 15 M12 32 Q18 31 22 34 M48 32 Q42 31 38 34 M14 40 Q19 38 23 40 M46 40 Q41 38 37 40 M30 12 V20" />
          <path d="M20 44 Q30 39 40 44 L40 58 H20 Z" fill="#2f2a24" />
        </g>
        <path d="M14 14 Q30 4 46 14 L42 44 Q40 56 30 56 Q20 56 18 44 Z" fill="none" />
        <path d="M26 3 L30 9 L34 3" fill="none" strokeWidth="4" />
        <circle cx="22" cy="26" r="2.6" fill="#2f2a24" stroke="none" />
        <circle cx="38" cy="26" r="2.6" fill="#2f2a24" stroke="none" />
        <path d="M26 49 v2 M34 49 v2" stroke="#fffdf4" strokeWidth="2.6" />
      </g>
    </svg>
  );
}
