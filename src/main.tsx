import { render } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { TargetedKeyboardEvent, TargetedUIEvent } from 'preact';
import { BootstrapIcon } from './BootstrapIcon';
import { BodyMap } from './BodyMap';
import { exercises, plans, regions } from './training';
import type { Exercise, ExerciseId, ExerciseRegion, Plan, PlanId } from './training';
import heroLarge from './assets/dumbbells.webp';
import heroSmall from './assets/dumbbells-small.webp';
import './styles.css';

const storageKey = 'dumbbell-notebook:v1';
const catalogRegions = regions.filter(
  (region): region is Exclude<ExerciseRegion, '小腿'> => region !== '小腿'
);

type Preferences = {
  plan: PlanId;
  choices: Record<string, ExerciseId>;
};

type Page = 'workout' | 'library';

function readPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { plan: 'A', choices: {} };
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return { plan: 'A', choices: {} };

    const record = saved as Record<string, unknown>;
    const choices: Record<string, ExerciseId> = {};
    if (record.choices && typeof record.choices === 'object' && !Array.isArray(record.choices)) {
      for (const [key, id] of Object.entries(record.choices)) {
        if (typeof id === 'string' && Object.hasOwn(exercises, id)) {
          choices[key] = id as ExerciseId;
        }
      }
    }

    return { plan: record.plan === 'B' ? 'B' : 'A', choices };
  } catch {
    return { plan: 'A', choices: {} };
  }
}

function FormatDose({ exercise }: { exercise: Exercise }) {
  return <strong class="dose inline-flex items-center gap-1.5">
    <span>{exercise.sets} 組</span>
    <span class="multiply" aria-hidden="true">×</span>
    <span>{exercise.reps}</span>
  </strong>;
}

type ExerciseStripProps = {
  options: ExerciseId[];
  order: number;
  savedId?: ExerciseId;
  onChoose: (id: ExerciseId) => void;
  onOpen: (id: ExerciseId) => void;
};

function ExerciseStrip({ options, order, savedId, onChoose, onOpen }: ExerciseStripProps) {
  const [current, setCurrent] = useState(() => savedId ? Math.max(0, options.indexOf(savedId)) : 0);
  const viewportRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<number>(current);
  const pendingControl = useRef<number | null>(null);
  const region = exercises[options[0]].region;
  const headingId = `exercise-row-${order}`;

  function slideTo(index: number, smooth = true) {
    const viewport = viewportRef.current;
    const target = viewport?.children[index] as HTMLElement | undefined;
    const first = viewport?.children[0] as HTMLElement | undefined;
    if (!viewport || !target || !first) return;
    const offset = target.offsetLeft - first.offsetLeft;
    const animate = smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    viewport.scrollTo({ left: offset, behavior: animate ? 'smooth' : 'instant' });
  }

  useLayoutEffect(() => {
    slideTo(currentRef.current, false);
    const viewport = viewportRef.current;
    if (!viewport) return;
    let previousWidth = viewport.clientWidth;
    const resize = new ResizeObserver(() => {
      const width = viewport.clientWidth;
      if (width === previousWidth) return;
      previousWidth = width;
      pendingControl.current = null;
      slideTo(currentRef.current, false);
    });
    resize.observe(viewport);
    return () => resize.disconnect();
  }, []);

  function readScroll(event: TargetedUIEvent<HTMLDivElement>) {
    const { children, scrollLeft } = event.currentTarget;
    const first = children[0] as HTMLElement | undefined;
    const second = children[1] as HTMLElement | undefined;
    if (!first || !second) return;
    const step = second.offsetLeft - first.offsetLeft;
    if (step === 0) return;
    const next = Math.min(options.length - 1, Math.max(0, Math.round(scrollLeft / step)));
    if (pendingControl.current === next) pendingControl.current = null;
    if (currentRef.current === next) return;
    currentRef.current = next;
    setCurrent(next);
    onChoose(options[next]);
  }

  function move(direction: -1 | 1) {
    const next = (pendingControl.current ?? currentRef.current) + direction;
    if (next < 0 || next >= options.length) return;
    pendingControl.current = next;
    slideTo(next);
  }

  function handleKeys(event: TargetedKeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    if (event.target !== viewportRef.current) viewportRef.current?.focus({ preventScroll: true });
    move(event.key === 'ArrowLeft' ? -1 : 1);
  }

  return <li class="exercise-row py-4">
    <div class="strip-header flex items-center justify-between">
      <h3 id={headingId}><span class="step">{String(order).padStart(2, '0')}</span>{region}</h3>
      <div class="strip-controls flex items-center gap-1" role="group" aria-label={`${region}替換動作`}>
        <button class="grid size-10 place-items-center bg-transparent text-2xl leading-none disabled:cursor-not-allowed disabled:opacity-40" type="button" aria-label={`${region}上一個動作`} disabled={current === 0} onClick={() => move(-1)}>
          <BootstrapIcon name="chevron-left" className="size-4" />
        </button>
        <span class="position" aria-hidden="true">{current + 1}<span>/</span>{options.length}</span>
        <button class="grid size-10 place-items-center bg-transparent text-2xl leading-none disabled:cursor-not-allowed disabled:opacity-40" type="button" aria-label={`${region}下一個動作`} disabled={current === options.length - 1} onClick={() => move(1)}>
          <BootstrapIcon name="chevron-right" className="size-4" />
        </button>
      </div>
    </div>
    <div
      class="strip-viewport relative flex items-start gap-3 overflow-x-auto overflow-y-hidden snap-x snap-mandatory scroll-smooth overscroll-x-contain rounded-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="group"
      aria-labelledby={headingId}
      tabIndex={0}
      ref={viewportRef}
      onScroll={readScroll}
      onKeyDown={handleKeys}
      onPointerDown={() => { pendingControl.current = null; }}
      onWheel={() => { pendingControl.current = null; }}
    >
      {options.map((id, index) => {
        const exercise = exercises[id];
        return <div class="strip-slide min-w-0 flex-[0_0_100%] snap-start" key={id} inert={index !== current}>
          <button class="exercise-card grid min-h-24 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-[var(--line)] bg-[var(--surface)] p-3 text-left" type="button" onClick={() => onOpen(id)}>
            <BodyMap target={exercise.map} small />
            <span class="exercise-card-content grid min-w-0">
              <span class="exercise-name">{exercise.name}</span>
              <span class="exercise-muscle">{exercise.primary}</span>
            </span>
            <span class="exercise-card-side">
              <FormatDose exercise={exercise} />
            </span>
          </button>
        </div>;
      })}
    </div>
    <p class="sr-only" aria-live="polite">{`選項 ${current + 1}／${options.length}，${exercises[options[current]].name}`}</p>
  </li>;
}

function WarmUp() {
  return <details class="warmup mt-3 overflow-hidden rounded-md border border-[var(--line)] bg-[var(--tint)]">
    <summary class="flex min-h-10 cursor-pointer items-center justify-between gap-3 px-3 py-1.5">
      <span class="warmup-title font-bold">暖身動作</span>
      <BootstrapIcon name="chevron-down" className="warmup-chevron size-4 shrink-0 transition-transform" />
    </summary>
    <div class="warmup-content px-3 pb-3 pt-0 text-[var(--ink)] leading-relaxed">
      <ol class="list-decimal pl-5">
        <li>原地慢踏步 1 分鐘，肩膀前後繞環 30 秒。</li>
        <li>做 10 下徒手深蹲、10 下徒手髖鉸鏈，再輕輕前後擺手 30 秒。</li>
        <li>用較輕的重量做第一個動作的暖身組，共 1–2 組。</li>
      </ol>
    </div>
  </details>;
}

type ExerciseLessonProps = {
  id: ExerciseId;
  onClose: () => void;
};

function ExerciseLesson({ id, onClose }: ExerciseLessonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const exercise = exercises[id];

  useLayoutEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return <dialog
    class="lesson-dialog fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[39rem] overflow-y-auto overscroll-contain rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0 text-[var(--ink)] backdrop:bg-black/40"
    ref={dialogRef}
    aria-labelledby="lesson-title"
    onClose={onClose}
    onClick={(event) => {
      if (event.target === event.currentTarget) dialogRef.current?.close();
    }}
  >
    <div class="lesson-content p-4 sm:p-7">
      <header class="lesson-header sticky top-0 z-10 -mx-4 -mt-4 flex items-start justify-between gap-2 border-b border-[var(--line)] bg-[var(--surface)] px-4 pt-4 pb-4 sm:-mx-7 sm:-mt-7 sm:px-7 sm:pt-7">
        <div class="exercise-card-content grid min-w-0">
          <h2 class="exercise-name" id="lesson-title">{exercise.name}</h2>
          <p class="exercise-muscle">{exercise.region}</p>
        </div>
        <button class="close-button grid size-10 place-items-center bg-transparent" type="button" aria-label="關閉動作教學" onClick={() => dialogRef.current?.close()}><BootstrapIcon name="x-lg" className="size-4" /></button>
      </header>
      <div class="lesson-stats grid grid-cols-[1.1fr_.9fr_1fr] gap-2 border-b border-[var(--line)] py-3">
        <div class="grid gap-1"><span>建議組次</span><FormatDose exercise={exercise} /></div>
        <div class="grid gap-1"><span>組間休息</span><strong>{exercise.rest}</strong></div>
        <div class="grid gap-1"><span>器材</span><strong>{exercise.equipment}</strong></div>
      </div>
      <section class="lesson-muscles my-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-md bg-[var(--tint)] px-3 py-3 sm:gap-6 sm:px-4" aria-labelledby="muscles-title">
        <BodyMap target={exercise.map} />
        <div class="grid gap-3">
          <div class="grid gap-1"><h3 class="text-xs font-bold text-[var(--muted)]" id="muscles-title">主要發力</h3><p class="font-semibold text-[var(--ink)]">{exercise.primary}</p></div>
          <div class="grid gap-1"><h3 class="text-xs font-bold text-[var(--muted)]">協助發力</h3><p class="font-semibold text-[var(--ink)]">{exercise.support}</p></div>
        </div>
      </section>
      <div class="lesson-instructions grid gap-4">
        <section class="grid gap-1"><h3 class="text-xs font-bold text-[var(--muted)]">預備姿勢</h3><p class="leading-relaxed">{exercise.setup}</p></section>
        <section class="grid gap-1"><h3 class="text-xs font-bold text-[var(--muted)]">動作步驟</h3><ol class="grid list-decimal gap-2 pl-5 leading-relaxed">{exercise.steps.map((step) => <li key={step}>{step}</li>)}</ol></section>
        <section class="lesson-cue grid gap-1 border-l-2 border-[var(--accent)] pl-3"><h3 class="text-xs font-bold text-[var(--muted)]">動作提醒</h3><p class="leading-relaxed">{exercise.cue}</p></section>
      </div>
    </div>
  </dialog>;
}

type ExerciseLibraryProps = {
  onOpen: (id: ExerciseId) => void;
};

function ExerciseLibrary({ onOpen }: ExerciseLibraryProps) {
  const [region, setRegion] = useState<ExerciseRegion | '全部'>('全部');
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const entries = (Object.entries(exercises) as [ExerciseId, Exercise][]).filter(([, exercise]) => {
    const matchRegion = region === '全部' || exercise.region === region || (region === '臀腿' && exercise.region === '小腿');
    return matchRegion && `${exercise.name} ${exercise.primary} ${exercise.support}`.toLowerCase().includes(term);
  });

  return <main class="library content-width mx-auto" id="main-content">
    <header class="library-header">
      <h1>動作索引</h1>
    </header>
    <div class="search-field mt-4 grid gap-2">
      <label class="search-label text-sm font-bold" for="exercise-search">搜尋動作或肌群</label>
      <input class="search-input min-h-12 w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-[var(--ink)]" id="exercise-search" type="search" value={query} placeholder="例如：啞鈴臥推、臀大肌" onInput={(event) => setQuery(event.currentTarget.value)} />
    </div>
    <div class="filter-strip my-4 flex flex-wrap gap-2" role="group" aria-label="依部位篩選">
      {(['全部', ...catalogRegions] as (ExerciseRegion | '全部')[]).map((item) =>
        <button type="button" key={item} aria-pressed={region === item} onClick={() => setRegion(item)}>{item}</button>
      )}
    </div>
    <p class="library-count mb-4" aria-live="polite">{entries.length} 個動作</p>
    {entries.length ? <ul class="library-list list-none border-t border-[var(--line)] pb-4">
      {entries.map(([id, exercise]) => <li key={id}>
        <button class="library-row grid min-h-16 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-[var(--line)] bg-transparent px-3 py-2 text-left" type="button" onClick={() => onOpen(id)}>
          <BodyMap target={exercise.map} small />
          <span class="exercise-card-content grid min-w-0">
            <span class="exercise-name">{exercise.name}</span>
            <span class="exercise-muscle">{exercise.primary}</span>
          </span>
          <BootstrapIcon name="chevron-right" className="size-4" />
        </button>
      </li>)}
    </ul> : <p class="no-results">找不到符合的動作。試試較短的關鍵字，或選「全部」查看其他部位。</p>}
  </main>;
}

function Hero() {
  return <section class="hero shell mx-auto grid grid-cols-[57%_43%] overflow-hidden rounded-lg bg-[var(--hero-tint)] sm:grid-cols-[41%_59%]" aria-labelledby="site-title">
    <div class="hero-text flex min-w-0 flex-col justify-center gap-3 p-4 sm:p-10">
      <h1 class="font-[var(--display)] text-[clamp(2.1rem,5.65vw,4.9rem)] font-bold leading-[1.19] tracking-[.035em]" id="site-title">居家啞鈴訓練</h1>
      <p class="hero-equipment">使用啞鈴與可調式訓練椅</p>
    </div>
    <picture class="hero-photo relative block min-h-full min-w-0">
      <source media="(max-width: 640px)" srcSet={heroSmall} />
      <img class="absolute h-full w-full object-cover [object-position:48%_58%]  max-sm:[object-position:48%_50%]" src={heroLarge} alt="兩顆六角啞鈴放在可調式健身椅旁" width="1000" height="667" fetchPriority="high" />
    </picture>
  </section>;
}

type WorkoutProps = {
  plan: PlanId;
  choices: Record<string, ExerciseId>;
  onPlan: (plan: PlanId) => void;
  onChoose: (plan: PlanId, index: number, id: ExerciseId) => void;
  onOpen: (id: ExerciseId) => void;
};

function Workout({ plan, choices, onPlan, onChoose, onOpen }: WorkoutProps) {
  const workout = plans[plan];
  return <main id="main-content">
    <Hero />
    <section class="workout content-width mx-auto mt-6" aria-labelledby="workout-heading">
      <div class="plan-header">
        <h2 id="workout-heading">訓練課表</h2>
      </div>
      <div class="plan-switch my-4 grid grid-cols-2 gap-3" role="group" aria-label="選擇訓練課表">
        {(Object.entries(plans) as [PlanId, Plan][]).map(([key, value]) => (
          <button class="plan-choice relative flex min-h-20 min-w-0 items-center gap-3 rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-left sm:gap-4" type="button" key={key} aria-pressed={plan === key} onClick={() => onPlan(key)}>
            <span class="plan-letter grid size-10 shrink-0 place-items-center rounded-md bg-[var(--tint)] font-[var(--display)] text-xl font-bold" aria-hidden="true">{key}</span>
            <span class="plan-label min-w-0 flex-1"><strong>{key} 課表</strong><small>{value.short}</small></span>
          </button>
        ))}
      </div>
      <WarmUp />
      <div class="workout-intro mt-6 border-b border-[var(--line)] pb-3">
        <h2>{workout.title}</h2>
        <p class="mt-3 text-sm leading-relaxed text-[var(--muted)]">正式組結束時，保留約 2–3 下還能維持姿勢的餘力。</p>
      </div>
      <ol class="workout-list" key={plan}>
        {workout.slots.map((options, index) => (
          <ExerciseStrip
            key={options[0]}
            options={options}
            order={index + 1}
            savedId={choices[`${plan}-${index}`]}
            onChoose={(id) => onChoose(plan, index, id)}
            onOpen={onOpen}
          />
        ))}
      </ol>
    </section>
  </main>;
}

function App() {
  const [preferences, setPreferences] = useState<Preferences>(readPreferences);
  const [page, setPage] = useState<Page>('workout');
  const [lesson, setLesson] = useState<ExerciseId | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(preferences));
    } catch {
      // Private or restricted browsing can still use the workout in memory.
    }
  }, [preferences]);

  function chooseExercise(plan: PlanId, index: number, id: ExerciseId) {
    setPreferences((previous) => {
      const key = `${plan}-${index}`;
      if (previous.choices[key] === id) return previous;
      return { ...previous, choices: { ...previous.choices, [key]: id } };
    });
  }

  function showPage(next: Page) {
    if (page === next) return;
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  return <>
    <a class="skip-link" href="#main-content">跳到主要內容</a>
    <header class="site-header shell mx-auto flex min-h-[3.65rem] items-center justify-between gap-2 sm:min-h-[4.75rem]">
      <div class="site-brand whitespace-nowrap font-bold">
        <span>啞鈴練習簿</span>
      </div>
      <nav class="site-nav flex items-center gap-3 sm:gap-4" aria-label="主選單">
        <button type="button" aria-current={page === 'workout' ? 'page' : undefined} onClick={() => showPage('workout')}>課表</button>
        <button type="button" aria-current={page === 'library' ? 'page' : undefined} onClick={() => showPage('library')}>動作索引</button>
      </nav>
    </header>
    {page === 'workout'
      ? <Workout
          plan={preferences.plan}
          choices={preferences.choices}
          onPlan={(plan) => setPreferences((previous) => ({ ...previous, plan }))}
          onChoose={chooseExercise}
          onOpen={setLesson}
        />
      : <ExerciseLibrary onOpen={setLesson} />}
    {lesson && <ExerciseLesson id={lesson} onClose={() => setLesson(null)} />}
  </>;
}

const appRoot = document.getElementById('app');
if (!appRoot) throw new Error('Missing #app root element.');
render(<App />, appRoot);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, {
      scope: import.meta.env.BASE_URL
    }).catch((error: unknown) => {
      console.error('離線快取無法啟用。', error);
    });
  });
}
