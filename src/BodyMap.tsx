import type { BodyMapTarget } from './training';

type BodySide = 'front' | 'back';
type BodyArea = Partial<Record<BodySide, string[]>>;

const outline = 'M50 27 C45 27 42 24 41 21 C35 19 37 7 42 4 C46 0 54 0 58 4 C63 7 65 19 59 21 C58 24 55 27 50 27Z M45 25 L44 31 C40 33 31 32 26 36 C20 42 21 52 18 62 L14 76 L10 91 Q5 99 7 106 Q11 111 14 104 L17 97 L23 83 L28 73 L32 57 L34 70 L32 82 Q29 94 32 109 L35 128 Q33 138 37 149 L39 162 Q32 165 33 170 L44 170 Q48 168 46 162 L48 147 L48 128 L50 100 L52 128 L52 147 L54 162 Q52 168 56 170 L67 170 Q68 165 61 162 L63 149 Q67 138 65 128 L68 109 Q71 94 68 82 L66 70 L68 57 L72 73 L77 83 L83 97 L86 104 Q89 111 93 106 Q95 99 90 91 L86 76 L82 62 C79 52 80 42 74 36 C69 32 60 33 56 31 L55 25Z';

const chest = 'M49 39 Q42 34 34 40 Q31 44 34 49 Q42 54 49 49Z';
const shoulder = 'M32 37 Q24 36 22 46 L23 53 Q28 53 32 48 L34 42Z';
const frontShoulder = 'M33 38 Q28 36 24 43 L24 50 Q29 49 33 46Z';
const rearShoulder = 'M31 37 Q26 37 23 42 L22 50 Q26 52 32 47Z';
const abs = 'M49 54 Q43 52 41 55 L40 73 Q41 86 49 88Z';
const oblique = 'M37 54 L41 59 L40 72 L42 80 L38 84 L35 75 Q36 63 35 56Z';
const lats = 'M33 45 Q34 51 47 55 L47 68 Q38 69 36 62 L33 54Z';
const upperBack = 'M48 34 Q43 32 41 39 L33 42 L35 50 L44 57 L49 52Z';
const spine = 'M48 33 Q46 44 47 53 L45 75 L47 86 L49 80 L49 35Z';
const biceps = 'M28 50 L30 52 L27 66 Q23 72 22 67 L24 56Z';
const triceps = 'M29 49 L30 55 L27 68 Q23 71 22 65 L25 54Z';
const forearm = 'M20 69 Q24 70 22 76 L15 93 L12 92 L15 80Z';
const quads = 'M35 87 Q42 89 47 97 L44 120 Q41 126 38 121 Q34 110 34 100Z';
const adductors = 'M47 98 Q46 113 44 117 L43 108 L44 98Z';
const hamstring = 'M36 102 Q42 101 47 99 L45 121 Q43 127 38 123 Q35 114 36 102Z';
const glute = 'M37 82 Q44 79 49 87 L49 95 Q44 102 36 100 Q31 97 33 90Z';
const outerHip = 'M37 79 Q43 77 46 81 L44 89 Q36 94 33 94 L34 85Z';
const calf = 'M38 128 Q44 125 46 135 Q47 143 44 151 L40 152 Q36 145 37 134Z';

const areas: Record<BodyMapTarget, BodyArea> = {
  upperChest: { front: ['M49 39 Q40 34 34 40 L33 44 Q43 42 49 45Z'] },
  chest: { front: [chest] },
  lowerChest: { front: ['M34 44 Q41 47 49 44 L49 50 Q42 54 34 49Z'] },
  quadsGlutes: { front: [quads], back: [glute] },
  sumo: { front: [quads, adductors], back: [glute] },
  posteriorChain: { back: [hamstring, glute] },
  glutes: { back: [glute] },
  outerHip: { back: [outerHip] },
  back: { back: [lats, upperBack] },
  upperBack: { back: [upperBack, lats] },
  spine: { front: [abs], back: [spine] },
  sideShoulder: { front: [shoulder], back: [rearShoulder] },
  frontShoulder: { front: [frontShoulder] },
  rearShoulder: { back: [rearShoulder] },
  biceps: { front: [biceps] },
  hammer: { front: [biceps, forearm] },
  triceps: { back: [triceps] },
  forearm: { front: [forearm] },
  forearmBack: { back: [forearm] },
  abs: { front: [abs] },
  obliques: { front: [oblique] },
  calves: { back: [calf] },
  pullover: { back: [lats], front: [chest] }
};

const landmarks: Record<BodySide, string> = {
  front: 'M39 35 Q50 41 61 35 M50 52 L50 88 M37 125 Q40 129 46 125 M54 125 Q60 129 63 125',
  back: 'M34 43 Q43 45 46 55 M66 43 Q57 45 54 55 M50 34 L50 90 M33 99 Q40 102 46 99 M54 99 Q60 102 67 99'
};

type BodyFigureProps = {
  side: BodySide;
  target: BodyMapTarget;
};

function BodyFigure({ side, target }: BodyFigureProps) {
  const highlights = areas[target][side] ?? [];

  return <svg class="body-figure" viewBox="0 0 100 174" aria-hidden="true" focusable="false">
    <path class="body-outline" d={outline} />
    <path class="body-landmarks" d={landmarks[side]} />
    <g class="body-highlight">
      {highlights.map((path, index) => <path d={path} key={`a-${index}`} />)}
      <g transform="translate(100 0) scale(-1 1)">
        {highlights.map((path, index) => <path d={path} key={`b-${index}`} />)}
      </g>
    </g>
  </svg>;
}

type BodyMapProps = {
  target: BodyMapTarget;
  small?: boolean;
};

export function BodyMap({ target, small = false }: BodyMapProps) {
  const showFront = !small || !!areas[target]?.front;

  if (small) {
    return <span class="anatomy-thumbnail" aria-hidden="true">
      <BodyFigure side={showFront ? 'front' : 'back'} target={target} />
    </span>;
  }

  return <div class="anatomy-figures" aria-hidden="true">
    <div><BodyFigure side="front" target={target} /><span>正面</span></div>
    <div><BodyFigure side="back" target={target} /><span>背面</span></div>
  </div>;
}
