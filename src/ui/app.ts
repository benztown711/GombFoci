import { PIECE_R } from '../core/constants';
import {
  activeTeam,
  confirmSetup,
  createGame,
  drainEvents,
  flick,
  getBall,
  pause,
  placePiece,
  resume,
  skipCelebration,
  throwBall,
  tick,
  type GameEvent,
  type GameState,
  type Team,
  type ThrowKind,
} from '../core/game';
import { CENTER } from '../core/constants';
import { dist, len, sub, type Vec } from '../core/vec';
import { setSound, sfx, unlockAudio } from './audio';
import { render, type Overlay } from './render';
import { loadSettings, PALETTE, saveSettings, toGameSettings, type AppSettings } from './settings';
import { computeView, toScreen, toWorld, type View } from './view';

const MAX_PULL = 28;
/** Innerhalb dieses Abstands (Weltmaß) zur Figur lädt Halten die Kraft auf */
const HOLD_ZONE = 6;
const HOLD_FULL_MS = 1500;
const THROW_NAMES: Record<ThrowKind, string> = {
  einwurf: 'Einwurf',
  ecke: 'Ecke',
  abstoss: 'Abstoß',
};

const esc = (t: string) =>
  t.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

const ICON_PAUSE =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><line x1="8" y1="5" x2="8" y2="19"/><line x1="16" y1="5" x2="16" y2="19"/></svg>';
const ICON_SOUND_ON =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>';
const ICON_SOUND_OFF =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><line x1="16" y1="9" x2="22" y2="15"/><line x1="22" y1="9" x2="16" y2="15"/></svg>';
const LOGO =
  '<svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" fill="#e8d3a6" stroke="#8a6232" stroke-width="2"/><circle cx="22" cy="22" r="14" fill="none" stroke="#b98a4e" stroke-width="1.5"/><circle cx="18" cy="18" r="2.4" fill="#6d4b24"/><circle cx="26" cy="18" r="2.4" fill="#6d4b24"/><circle cx="18" cy="26" r="2.4" fill="#6d4b24"/><circle cx="26" cy="26" r="2.4" fill="#6d4b24"/></svg>';

type Drag =
  | { mode: 'flick'; id: string; pointer: Vec; holdStart: number }
  | { mode: 'place'; id: string }
  | { mode: 'throw'; target: Vec }
  | null;

export class App {
  private root: HTMLElement;
  private settings: AppSettings;
  private seed: number | null;
  private testMode: boolean;
  private game: GameState | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private view: View = computeView(1, 1);
  private dpr = 1;
  private drag: Drag = null;
  private selected: string | undefined;
  private confetti: Overlay['confetti'] = [];
  private raf = 0;
  private last = 0;
  private time = 0;
  private toastTimer = 0;
  private ro: ResizeObserver | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.settings = loadSettings(window.innerWidth, window.innerHeight);
    setSound(this.settings.sound);
    const params = new URLSearchParams(location.search);
    this.testMode = params.has('test') && !params.has('loop');
    const exposeApi = params.has('test');
    this.seed = params.has('seed') ? Number(params.get('seed')) : null;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.game) this.openPause();
    });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('pointerdown', () => unlockAudio(), { capture: true });
    if (exposeApi) this.exposeTestApi();
    this.showMenu();
  }

  private pendingUpdate: (() => void) | null = null;

  /** Neue Version verfügbar: im Menü sofort, im Spiel erst danach neu laden */
  onUpdateAvailable(apply: () => void): void {
    this.pendingUpdate = apply;
    if (!this.game) apply();
  }

  private name(t: Team): string {
    return this.settings.names[t] || (t === 0 ? 'Heim' : 'Gast');
  }
  private color(t: Team): string {
    return PALETTE[this.settings.colors[t]]!.hex;
  }

  // ---------------- Menü ----------------

  showMenu(): void {
    if (this.pendingUpdate) {
      this.pendingUpdate();
      return;
    }
    this.stopLoop();
    this.ro?.disconnect();
    this.game = null;
    const s = this.settings;
    const swatches = (team: Team) =>
      PALETTE.map((c, i) => {
        const taken = s.colors[team === 0 ? 1 : 0] === i;
        const on = s.colors[team] === i;
        return `<button class="swatch${on ? ' on' : ''}" data-team="${team}" data-color="${i}" style="background:${c.hex}" aria-label="${c.name}${on ? ' (gewählt)' : ''}" aria-pressed="${on}" ${taken ? 'disabled' : ''}></button>`;
      }).join('');
    const pills = (key: string, opts: [string | number, string][], cur: string | number) =>
      opts
        .map(
          ([val, label]) =>
            `<button class="pill${val === cur ? ' on' : ''}" data-key="${key}" data-val="${val}" aria-pressed="${val === cur}">${label}</button>`,
        )
        .join('');
    this.root.innerHTML = `
      <main class="menu">
        <header class="brand">${LOGO}<h1>Gomb Foci</h1></header>
        <section class="card">
          <div class="teams">
            ${[0, 1]
              .map(
                (t) => `<div class="team">
              <label for="name${t}">Team ${t + 1}</label>
              <input id="name${t}" maxlength="12" value="${esc(s.names[t as Team])}" autocomplete="off">
              <div class="swatches">${swatches(t as Team)}</div>
            </div>`,
              )
              .join('')}
          </div>
        </section>
        <section class="card">
          <div class="opt"><div class="lbl">Formation (Feldspieler + Torwart)</div>
            <div class="pills four">${pills(
              'formation',
              ['1+1', '2+1', '3+1', '4+1'].map((f) => [f, f]),
              s.formation,
            )}</div></div>
          <div class="opt"><div class="lbl">Spiellänge</div>
            <div class="pills">${pills(
              'matchSeconds',
              [
                [120, '2 min'],
                [300, '5 min'],
                [600, '10 min'],
              ],
              s.matchSeconds,
            )}</div></div>
          <div class="opt"><div class="lbl">Zeit pro Zug</div>
            <div class="pills">${pills(
              'turnSeconds',
              [
                [5, '5 s'],
                [10, '10 s'],
                [15, '15 s'],
              ],
              s.turnSeconds,
            )}</div></div>
          <p class="note">Kein Unentschieden: bei Gleichstand folgt Elfmeterschießen.</p>
        </section>
        <div class="grow"></div>
        <button class="primary" id="start">Anpfiff!</button>
        <div class="links"><button class="link" id="rules">Spielregeln</button><span aria-hidden="true">·</span><span class="ver">v${__APP_VERSION__}</span><span aria-hidden="true">·</span><button class="link" id="snd">Ton: ${s.sound ? 'an' : 'aus'}</button></div>
        <dialog id="rulesDlg" class="sheet">
          <h2>Kurz erklärt</h2>
          <ul>
            <li>Eigene Figur ziehen und loslassen: sie wird geschnippt.</li>
            <li>Immer zuerst den Ball treffen. Wer zuerst einen Gegner trifft, foult.</li>
            <li>Beim 3. Foul gibt es Elfmeter für den Gegner.</li>
            <li>Ball im Aus: Zielpunkt ziehen, der Knopf fliegt und rollt aus. Danach noch ein Schnipser.</li>
            <li>Tore zählen nur nach einem Schnipser, nie direkt aus einem Wurf.</li>
            <li>Bei Gleichstand am Ende: Elfmeterschießen.</li>
          </ul>
          <form method="dialog"><button class="primary small">Alles klar</button></form>
        </dialog>
      </main>`;
    const save = () => saveSettings(this.settings);
    this.root.querySelectorAll<HTMLButtonElement>('.swatch').forEach((b) =>
      b.addEventListener('click', () => {
        const t = Number(b.dataset.team) as Team;
        this.settings.colors[t] = Number(b.dataset.color);
        this.readNames();
        save();
        this.showMenu();
      }),
    );
    this.root.querySelectorAll<HTMLButtonElement>('.pill').forEach((b) =>
      b.addEventListener('click', () => {
        const key = b.dataset.key!;
        const val = b.dataset.val!;
        if (key === 'formation') this.settings.formation = val as AppSettings['formation'];
        else if (key === 'matchSeconds') this.settings.matchSeconds = Number(val);
        else if (key === 'turnSeconds') this.settings.turnSeconds = Number(val);
        this.readNames();
        save();
        this.showMenu();
      }),
    );
    this.root.querySelector('#snd')!.addEventListener('click', () => {
      this.settings.sound = !this.settings.sound;
      setSound(this.settings.sound);
      this.readNames();
      save();
      this.showMenu();
    });
    const dlg = this.root.querySelector<HTMLDialogElement>('#rulesDlg')!;
    this.root.querySelector('#rules')!.addEventListener('click', () => dlg.showModal());
    this.root.querySelector('#start')!.addEventListener('click', () => {
      this.readNames();
      save();
      this.startGame();
    });
  }

  private readNames(): void {
    for (const t of [0, 1] as Team[]) {
      const el = this.root.querySelector<HTMLInputElement>(`#name${t}`);
      if (el) this.settings.names[t] = el.value.trim().slice(0, 12) || (t === 0 ? 'Heim' : 'Gast');
    }
  }

  // ---------------- Spiel ----------------

  startGame(): void {
    unlockAudio();
    this.game = createGame(toGameSettings(this.settings), this.seed ?? Date.now());
    this.drag = null;
    this.selected = undefined;
    this.confetti = [];
    this.root.innerHTML = `
      <main class="game">
        <section class="scoreboard" aria-label="Anzeigetafel">
          <div class="side home"><div class="tname"><span class="dot" style="background:${this.color(0)}"></span><span>${esc(this.name(0))}</span></div><div class="fouls" id="fouls0"></div></div>
          <div class="mid"><div class="score" id="score">0 : 0</div><div class="clock" id="clock">0:00</div></div>
          <div class="side away"><div class="tname"><span>${esc(this.name(1))}</span><span class="dot" style="background:${this.color(1)}"></span></div><div class="fouls" id="fouls1"></div></div>
        </section>
        <section class="turnrow"><div class="turn" id="turn" aria-live="polite"></div><div class="timer" id="timer"></div></section>
        <section class="pitch" id="pitch"><canvas id="cv" aria-label="Spielfeld"></canvas>
          <div class="toast" id="toast" role="status" aria-live="assertive"></div>
          <div class="banner" id="banner" hidden></div>
        </section>
        <section class="power" id="power"><span id="powerLbl">Kraft</span><div class="bar"><div id="powerBar"></div></div><span id="powerVal">0 %</span></section>
        <section class="controls">
          <button class="icon" id="pauseBtn" aria-label="Pause">${ICON_PAUSE}</button>
          <div class="hint" id="hint"></div>
          <button class="small-btn" id="doneBtn" hidden>Fertig</button>
          <button class="icon" id="soundBtn" aria-label="${this.settings.sound ? 'Ton aus' : 'Ton an'}">${this.settings.sound ? ICON_SOUND_ON : ICON_SOUND_OFF}</button>
        </section>
        <div class="overlay" id="pauseMenu" hidden><div class="sheet-inline"><h2>Pause</h2>
          <button class="primary" id="resumeBtn">Weiter</button>
          <button class="secondary" id="restartBtn">Neu starten</button>
          <button class="secondary" id="menuBtn">Zum Hauptmenü</button></div></div>
      </main>`;
    this.canvas = this.root.querySelector<HTMLCanvasElement>('#cv')!;
    this.ctx = this.canvas.getContext('2d')!;
    const pitch = this.root.querySelector<HTMLElement>('#pitch')!;
    this.ro?.disconnect();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(pitch);
    this.resize();
    this.bindGameInput();
    this.last = performance.now();
    if (!this.testMode) this.startLoop();
    else this.frame(0);
    sfx.whistle();
  }

  private resize(): void {
    if (!this.canvas) return;
    const pitch = this.canvas.parentElement!;
    const w = pitch.clientWidth;
    const h = pitch.clientHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.view = computeView(w, h);
    this.draw();
  }

  private bindGameInput(): void {
    const cv = this.canvas!;
    const pos = (e: PointerEvent): Vec => {
      const r = cv.getBoundingClientRect();
      return toWorld(this.view, { x: e.clientX - r.left, y: e.clientY - r.top });
    };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      cv.setPointerCapture(e.pointerId);
      this.onDown(pos(e));
    });
    cv.addEventListener('pointermove', (e) => {
      if (this.drag) this.onMove(pos(e));
    });
    cv.addEventListener('pointerup', (e) => this.onUp(pos(e)));
    cv.addEventListener('pointercancel', () => {
      this.drag = null;
      this.draw();
    });
    this.root.querySelector('#banner')!.addEventListener('pointerdown', () => {
      if (this.game) skipCelebration(this.game);
    });
    this.root.querySelector('#pauseBtn')!.addEventListener('click', () => this.openPause());
    this.root.querySelector('#resumeBtn')!.addEventListener('click', () => this.closePause());
    this.root.querySelector('#restartBtn')!.addEventListener('click', () => this.startGame());
    this.root.querySelector('#menuBtn')!.addEventListener('click', () => this.showMenu());
    this.root.querySelector('#doneBtn')!.addEventListener('click', () => {
      if (this.game) confirmSetup(this.game);
      this.updateHud();
    });
    this.root.querySelector('#soundBtn')!.addEventListener('click', (e) => {
      this.settings.sound = !this.settings.sound;
      setSound(this.settings.sound);
      saveSettings(this.settings);
      const b = e.currentTarget as HTMLButtonElement;
      b.innerHTML = this.settings.sound ? ICON_SOUND_ON : ICON_SOUND_OFF;
      b.setAttribute('aria-label', this.settings.sound ? 'Ton aus' : 'Ton an');
    });
  }

  private selectableIds(): Set<string> {
    const g = this.game;
    const ids = new Set<string>();
    if (!g || g.paused) return ids;
    const ph = g.phase;
    const team = activeTeam(g);
    if (team === null || ph.name === 'throw') return ids;
    for (const b of g.bodies) {
      if (b.kind !== 'piece' || b.hidden || b.team !== team) continue;
      if (ph.name === 'penaltyKeeper' && !b.keeper) continue;
      ids.add(b.id);
    }
    return ids;
  }

  private pieceAt(p: Vec, ids: Set<string>): string | undefined {
    let best: string | undefined;
    let bestD = PIECE_R + 3;
    for (const b of this.game!.bodies) {
      if (!ids.has(b.id)) continue;
      const d = dist(b.pos, p);
      if (d < bestD) {
        bestD = d;
        best = b.id;
      }
    }
    return best;
  }

  private onDown(p: Vec): void {
    const g = this.game;
    if (!g || g.paused) return;
    const ph = g.phase;
    if (ph.name === 'celebration') {
      skipCelebration(g);
      return;
    }
    const ids = this.selectableIds();
    if (ph.name === 'throw') {
      this.drag = { mode: 'throw', target: p };
    } else if (ph.name === 'kickoffSetup' || ph.name === 'penaltyKeeper') {
      const id = this.pieceAt(p, ids);
      if (id) this.drag = { mode: 'place', id };
    } else if (ph.name === 'turn') {
      const id = this.pieceAt(p, ids);
      if (id) this.drag = { mode: 'flick', id, pointer: p, holdStart: this.now() };
    } else if (ph.name === 'kickoffShot' || ph.name === 'penaltyShot') {
      const id = this.pieceAt(p, ids);
      if (id) {
        this.selected = id;
        this.drag = { mode: 'flick', id, pointer: p, holdStart: this.now() };
      } else {
        const sel =
          this.selected && ids.has(this.selected)
            ? this.selected
            : this.closestTo(ids, getBall(g).pos);
        if (sel) {
          this.selected = sel;
          placePiece(g, sel, p);
          this.drag = { mode: 'place', id: sel };
        }
      }
    }
    this.draw();
  }

  private closestTo(ids: Set<string>, p: Vec): string | undefined {
    let best: string | undefined;
    let bd = Infinity;
    for (const b of this.game!.bodies)
      if (ids.has(b.id) && !b.keeper && dist(b.pos, p) < bd) {
        bd = dist(b.pos, p);
        best = b.id;
      }
    return best ?? [...ids][0];
  }

  private onMove(p: Vec): void {
    const g = this.game;
    if (!g || !this.drag) return;
    if (this.drag.mode === 'place') placePiece(g, this.drag.id, p);
    else if (this.drag.mode === 'flick') {
      const piece = g.bodies.find((b) => b.id === (this.drag as { id: string }).id)!;
      // Verlässt der Zeiger die Haltezone, zählt die Zuglänge; zurück in der Zone startet das Laden neu
      const wasOut = len(sub(piece.pos, this.drag.pointer)) > HOLD_ZONE;
      const isOut = len(sub(piece.pos, p)) > HOLD_ZONE;
      if (wasOut && !isOut) this.drag.holdStart = this.now();
      this.drag.pointer = p;
    } else this.drag.target = p;
    this.draw();
    this.updatePower();
  }

  private onUp(p: Vec): void {
    const g = this.game;
    const d = this.drag;
    this.drag = null;
    if (!g || !d) return;
    if (d.mode === 'flick') {
      d.pointer = p;
      const shot = this.shotFor(d);
      if (shot) flick(g, d.id, shot.dir, shot.power);
    } else if (d.mode === 'throw') {
      if (g.phase.name === 'throw' && dist(p, g.phase.from) > 2) throwBall(g, p);
    }
    this.updatePower();
    this.draw();
  }

  private now(): number {
    return this.testMode ? this.time * 1000 : performance.now();
  }

  /** Richtung und Kraft eines Schnippers: Zuglänge oder Haltedauer (schnipsen: Kraft durch Halten) */
  private shotFor(d: {
    id: string;
    pointer: Vec;
    holdStart: number;
  }): { dir: Vec; power: number } | null {
    const g = this.game!;
    const piece = g.bodies.find((b) => b.id === d.id);
    if (!piece) return null;
    const pull = sub(piece.pos, d.pointer);
    const pl = len(pull);
    if (pl > HOLD_ZONE) return { dir: pull, power: Math.min(1, pl / MAX_PULL) };
    const power = Math.min(1, Math.max(0, this.now() - d.holdStart) / HOLD_FULL_MS);
    const dir = pl > 1.5 ? pull : sub(getBall(g).pos, piece.pos);
    return { dir, power };
  }

  private openPause(): void {
    if (!this.game || this.game.phase.name === 'ended') return;
    pause(this.game);
    this.drag = null;
    this.root.querySelector<HTMLElement>('#pauseMenu')!.hidden = false;
    this.root.querySelector<HTMLButtonElement>('#resumeBtn')?.focus();
  }
  private closePause(): void {
    if (!this.game) return;
    resume(this.game);
    this.root.querySelector<HTMLElement>('#pauseMenu')!.hidden = true;
    this.last = performance.now();
  }

  // ---------------- Schleife ----------------

  private startLoop(): void {
    this.stopLoop();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.frame(dt);
      // frame() kann die Schleife beenden (Spielende): dann nicht neu anmelden
      if (this.raf) this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  private stopLoop(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** Ein Bild: Logik weiterlaufen lassen, Ereignisse verarbeiten, zeichnen */
  frame(dt: number): void {
    const g = this.game;
    if (!g) return;
    if (!g.paused) {
      tick(g, dt);
      this.time += dt;
    }
    for (const e of drainEvents(g)) this.onEvent(e);
    this.updateConfetti(dt);
    if (g.phase.name === 'ended') {
      this.showEnd();
      return;
    }
    this.updateHud();
    this.updatePower();
    this.draw();
  }

  private onEvent(e: GameEvent): void {
    switch (e.type) {
      case 'coinToss':
        this.toast(`Münzwurf: ${this.name(e.kicker)} hat Anstoß`, 1900);
        break;
      case 'kickoff':
        this.selected = undefined;
        break;
      case 'flick':
        sfx.flick();
        break;
      case 'collision':
        sfx.clack(e.speed);
        break;
      case 'foul':
        sfx.foul();
        this.toast(`Foul! ${this.name(e.team)} (${e.count}/3)`);
        break;
      case 'penalty':
        sfx.whistle();
        this.selected = undefined;
        if (e.mode === 'foul') this.toast(`Elfmeter für ${this.name(e.shooter)}!`, 1800);
        break;
      case 'penaltyResult':
        if (!e.scored) this.toast('Verschossen!');
        break;
      case 'throw':
        this.toast(`${THROW_NAMES[e.kind]} ${this.name(e.team)}`);
        break;
      case 'timeout':
        this.toast('Zeit abgelaufen');
        break;
      case 'noGoal':
        this.toast(e.reason === 'foul' ? 'Kein Tor: Foul!' : 'Kein Tor aus dem Wurf');
        break;
      case 'goal':
        sfx.goal();
        this.celebrate(e.scorer);
        break;
      case 'timeUp':
        sfx.whistle();
        break;
      case 'shootoutStart':
        this.toast('Elfmeterschießen!', 1800);
        break;
      default:
        break;
    }
  }

  private toast(text: string, ms = 1500): void {
    const el = this.root.querySelector<HTMLElement>('#toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => el.classList.remove('show'), ms);
  }

  private celebrate(scorer: Team): void {
    const g = this.game!;
    const color = this.color(scorer);
    this.confetti = Array.from({ length: 70 }, () => ({
      p: { x: CENTER.x + (Math.random() - 0.5) * 20, y: CENTER.y + (Math.random() - 0.5) * 20 },
      vel: { x: (Math.random() - 0.5) * 90, y: (Math.random() - 0.5) * 120 },
      rot: Math.random() * 6,
      color: Math.random() < 0.6 ? color : Math.random() < 0.5 ? '#ffd36b' : '#ffffff',
    }));
    const b = this.root.querySelector<HTMLElement>('#banner')!;
    b.innerHTML = `<div class="tor">TOR!</div><div class="who"><span class="dot" style="background:${color}"></span>${esc(this.name(scorer))} ${g.score[0]} : ${g.score[1]}</div><div class="skip">Tippen zum Überspringen</div>`;
    b.hidden = false;
  }

  private updateConfetti(dt: number): void {
    if (!this.confetti?.length) return;
    for (const c of this.confetti) {
      c.p.x += c.vel.x * dt;
      c.p.y += c.vel.y * dt;
      c.vel.x *= 0.97;
      c.vel.y *= 0.97;
      c.rot += dt * 5;
    }
    if (this.game?.phase.name !== 'celebration') this.confetti = [];
  }

  private draw(): void {
    if (!this.ctx || !this.game) return;
    const g = this.game;
    let aim: Overlay['aim'];
    const drag = this.drag;
    if (drag?.mode === 'flick') {
      const shot = this.shotFor(drag);
      if (shot) aim = { pieceId: drag.id, pull: shot.dir, power: shot.power };
    }
    render(
      this.ctx,
      this.view,
      this.dpr,
      g,
      this.settings.colors,
      {
        aim,
        throwTarget: this.drag?.mode === 'throw' ? this.drag.target : undefined,
        selected: this.selected,
        confetti: this.confetti,
        time: this.time,
      },
      this.selectableIds(),
    );
  }

  private updatePower(): void {
    const g = this.game;
    const bar = this.root.querySelector<HTMLElement>('#powerBar');
    if (!g || !bar) return;
    let v = 0;
    let lbl = 'Kraft';
    if (this.drag?.mode === 'flick') {
      v = this.shotFor(this.drag)?.power ?? 0;
    } else if (this.drag?.mode === 'throw' && g.phase.name === 'throw') {
      lbl = 'Wurf';
      v = Math.min(1, dist(this.drag.target, g.phase.from) / 67);
    }
    bar.style.width = `${Math.round(v * 100)}%`;
    this.root.querySelector('#powerVal')!.textContent = `${Math.round(v * 100)} %`;
    this.root.querySelector('#powerLbl')!.textContent = lbl;
  }

  private updateHud(): void {
    const g = this.game;
    if (!g) return;
    const $ = (id: string) => this.root.querySelector<HTMLElement>(`#${id}`);
    const score = $('score');
    if (!score) return;
    score.textContent = `${g.score[0]} : ${g.score[1]}`;
    const c = Math.ceil(g.clock);
    $('clock')!.textContent = `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`;
    for (const t of [0, 1] as Team[]) {
      const f = g.fouls[t];
      const el = $(`fouls${t}`)!;
      const html = [0, 1, 2].map((i) => `<span class="fd${i < f ? ' on' : ''}"></span>`).join('');
      if (el.innerHTML !== html) {
        el.innerHTML = html;
        el.setAttribute('aria-label', `Fouls ${this.name(t)}: ${f} von 3`);
      }
    }
    const ph = g.phase;
    let turn = '';
    let hint = '';
    let timer: number | null = null;
    let total = 5;
    let done = false;
    switch (ph.name) {
      case 'coinToss':
        turn = 'Münzwurf …';
        break;
      case 'kickoffSetup': {
        const def = ph.kicker === 0 ? 1 : 0;
        turn = `${this.name(def)} stellt auf`;
        hint = 'Figuren in der eigenen Hälfte verschieben.';
        timer = ph.t;
        done = true;
        break;
      }
      case 'kickoffShot':
        turn = `Anstoß ${this.name(ph.kicker)}`;
        hint = 'Neben den Ball tippen, um die Figur zu setzen. Dann ziehen und loslassen.';
        timer = ph.t;
        break;
      case 'turn':
        turn = `${this.name(ph.team)} ist dran`;
        hint = 'Figur ziehen und loslassen oder gedrückt halten. Ball zuerst treffen!';
        timer = ph.t;
        total = g.settings.turnSeconds;
        break;
      case 'throw':
        turn = `${THROW_NAMES[ph.kind]} ${this.name(ph.team)}`;
        hint = 'Zielpunkt ziehen und loslassen. Der Knopf landet im Kreis und rollt aus.';
        timer = ph.t;
        total = g.settings.turnSeconds;
        break;
      case 'throwFlight':
      case 'moving':
        turn = this.name(ph.name === 'moving' ? ph.ctx.team : ph.team);
        hint = '';
        break;
      case 'celebration':
        turn = `Tor für ${this.name(ph.scorer)}!`;
        hint = '';
        break;
      case 'penaltyKeeper':
        turn = `Elfmeter: ${this.name(ph.shooter === 0 ? 1 : 0)} stellt Torwart`;
        hint = 'Torwart auf der Linie verschieben.';
        timer = ph.t;
        done = true;
        break;
      case 'penaltyShot':
        turn = `${this.name(ph.shooter)} schießt`;
        hint = 'Schützen setzen und innerhalb von 5 s schnippen.';
        timer = ph.t;
        break;
      case 'ended':
        turn = 'Abpfiff';
        break;
    }
    if (g.shootout) {
      const marks = (t: Team) => g.shootout!.shots[t].map((x) => (x ? '●' : '○')).join('');
      hint = `Elfmeterschießen  ${esc(this.name(0))} ${marks(0)}  ·  ${esc(this.name(1))} ${marks(1)}. ${hint}`;
    }
    const at = activeTeam(g);
    $('turn')!.textContent = turn;
    $('turn')!.style.setProperty('--team', at === null ? 'transparent' : this.color(at));
    $('hint')!.textContent = hint;
    this.updateTimer(timer, total);
    $('doneBtn')!.hidden = !done;
    const banner = $('banner')!;
    if (ph.name !== 'celebration' && !banner.hidden) banner.hidden = true;
  }

  private lastBeep = -1;

  /** Kreis-Ladebalken mit Restsekunden, Piepen ab 3 s (spielzeit: Zugtimer) */
  private updateTimer(t: number | null, total: number): void {
    const el = this.root.querySelector<HTMLElement>('#timer');
    if (!el) return;
    if (t === null || this.game?.paused) {
      if (t === null) {
        el.innerHTML = '';
        this.lastBeep = -1;
      }
      return;
    }
    const secs = Math.max(0, Math.ceil(t));
    const frac = Math.max(0, Math.min(1, t / total));
    const C = 94.25; // 2*pi*15
    const urgent = secs <= 3;
    el.classList.toggle('urgent', urgent);
    el.innerHTML = `<svg width="40" height="40" viewBox="0 0 36 36" role="img" aria-label="Noch ${secs} Sekunden"><circle cx="18" cy="18" r="15" fill="none" stroke="#5a3519" stroke-width="4"/><circle cx="18" cy="18" r="15" fill="none" stroke="${urgent ? '#ff8a7a' : '#ffd36b'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(frac * C).toFixed(2)} ${C}" transform="rotate(-90 18 18)"/><text x="18" y="22.5" text-anchor="middle" font-size="13" font-family="DM Mono, monospace" fill="${urgent ? '#ff8a7a' : '#ffd36b'}">${secs}</text></svg>`;
    if (urgent && secs > 0 && secs !== this.lastBeep) {
      this.lastBeep = secs;
      sfx.beep(secs === 1);
    }
    if (!urgent) this.lastBeep = -1;
  }

  private showEnd(): void {
    const g = this.game!;
    if (g.phase.name !== 'ended') return;
    const w = g.phase.winner;
    this.stopLoop();
    this.ro?.disconnect();
    this.game = null;
    const so = g.shootout;
    const marks = (t: Team) =>
      so
        ? so.shots[t]
            .map((x) => `<span class="pk ${x ? 'hit' : 'miss'}">${x ? '✓' : '✕'}</span>`)
            .join('')
        : '';
    const soGoals = (t: Team) => (so ? so.shots[t].filter(Boolean).length : 0);
    this.root.innerHTML = `
      <main class="end">
        <div class="grow"></div>
        <div class="kicker">Abpfiff</div>
        <section class="card result">
          <div class="winner">${w === null ? 'Unentschieden' : `${esc(this.name(w))} gewinnt`}</div>
          <div class="final">
            <div class="tm"><span class="ball" style="background:${this.color(0)}"></span>${esc(this.name(0))}</div>
            <div class="big">${g.score[0]} : ${g.score[1]}</div>
            <div class="tm"><span class="ball" style="background:${this.color(1)}"></span>${esc(this.name(1))}</div>
          </div>
          ${
            so
              ? `<div class="so-line">${soGoals(0)} : ${soGoals(1)} im Elfmeterschießen</div>
          <div class="so"><div><b>${esc(this.name(0))}</b>${marks(0)}</div><div><b>${esc(this.name(1))}</b>${marks(1)}</div></div>`
              : ''
          }
        </section>
        <div class="grow"></div>
        <button class="primary" id="again">Revanche</button>
        <button class="secondary" id="home">Hauptmenü</button>
      </main>`;
    this.root.querySelector('#again')!.addEventListener('click', () => this.startGame());
    this.root.querySelector('#home')!.addEventListener('click', () => this.showMenu());
  }

  // ---------------- Test-Schnittstelle ----------------

  private exposeTestApi(): void {
    const api = {
      state: () => this.game,
      step: (seconds: number) => {
        const n = Math.round(seconds / (1 / 120));
        for (let i = 0; i < n && this.game; i++) this.frame(1 / 120);
      },
      flick: (id: string, dx: number, dy: number, power: number) =>
        this.game ? flick(this.game, id, { x: dx, y: dy }, power) : false,
      confirm: () => (this.game ? confirmSetup(this.game) : false),
      phase: () => this.game?.phase.name ?? 'menu',
      /** Bildschirmposition (Seitenkoordinaten) eines Körpers oder Weltpunkts */
      screenPos: (idOrPoint: string | Vec) => {
        const w =
          typeof idOrPoint === 'string'
            ? this.game!.bodies.find((b) => b.id === idOrPoint)!.pos
            : idOrPoint;
        const r = this.canvas!.getBoundingClientRect();
        const p = toScreen(this.view, w);
        return { x: r.left + p.x, y: r.top + p.y };
      },
      put: (id: string, x: number, y: number) => {
        const b = this.game!.bodies.find((q) => q.id === id)!;
        b.pos = { x, y };
        b.vel = { x: 0, y: 0 };
      },
      setPhase: (ph: GameState['phase']) => {
        this.game!.phase = ph;
      },
    };
    (window as unknown as { __gomb: typeof api }).__gomb = api;
  }
}
