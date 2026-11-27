import { CONFIG } from "../config";
import { todayKey, yesterdayKey, type Save } from "./Save";

export interface TaskDef {
  id: string;
  text: string;
  target: number;
  reward: number;
}

export interface QuestRow {
  def: TaskDef;
  prog: number;
  claimed: boolean;
  locked: boolean;
}

export interface RunStats {
  cause: "fall" | "fire" | "spike" | "ground" | "restart";
  coins: number;
  meters: number;
  rings: number;
  hooks: number;
  boosts: number;
  magnetUsed: boolean;
  maxFlips: number;
  maxAttachSec: number;
}

function d(id: string, text: string, target: number): TaskDef {
  return { id, text, target, reward: CONFIG.daily.taskReward };
}

const DAILY_POOL: TaskDef[][] = [
  // День 1 — 100% элитный кейс как просил
  [
    d("elite_open", "Открой 2 элитных кейса", 2),
    d("coins_add", "Собери 30 монет суммарно", 30),
    d("rings_run", "Пролети через 2 кольца за один забег", 2),
  ],
  // День 2
  [
    d("elite_open", "Открой 2 элитных кейса", 2),
    d("flips", "Сделай 2 полных оборота за один зацеп", 2),
    d("attach", "Провиси на одном зацепе 5 секунд", 5),
  ],
  // День 3
  [
    d("dist", "Пройди 150 м за один забег", 150),
    d("elite_open", "Открой 2 элитных кейса", 2),
    d("coins_add", "Собери 50 монет суммарно", 50),
  ],
  // День 4
  [
    d("hooks", "Соверши 10 зацепов за один забег", 10),
    d("rings_run", "Пролети через 3 кольца за один забег", 3),
    d("elite_open", "Открой 2 элитных кейса", 2),
  ],
  // День 5
  [
    d("elite_open", "Открой 2 элитных кейса", 2),
    d("magnet", "Используй магнит 1 раз", 1),
    d("coins_exact", "Собери ровно 15 монет за забег", 15),
  ],
  // День 6
  [
    d("dist", "Пройди 250 м за один забег", 250),
    d("elite_open", "Открой 2 элитных кейса", 2),
    d("coins_add", "Собери 70 монет суммарно", 70),
  ],
  // День 7
  [
    d("elite_open", "Открой 2 элитных кейса", 2),
    d("boosts", "Активируй 3 ускорителя/трамплина за забег", 3),
    d("rings_add", "Пролети через 4 кольца суммарно", 4),
  ],
];

const WEEKLY: TaskDef[] = [
  { id: "w_dist_add", text: "Пройди 500 м суммарно", target: 500, reward: 15 },
  { id: "w_coins_add", text: "Собери 100 монет суммарно", target: 100, reward: 20 },
  { id: "w_magnet_add", text: "Используй магнит 3 раза", target: 3, reward: 25 },
  { id: "w_flips_add", text: "Соверши 15 перекрутов суммарно", target: 15, reward: 30 },
  { id: "w_rings_add", text: "Пройди 10 колец ускорения суммарно", target: 10, reward: 40 },
  { id: "w_dist_run", text: "Пройди 300 м за ОДИН забег", target: 300, reward: 50 },
  { id: "w_elite_open", text: "Открой 4 элитных кейса", target: 4, reward: 60 },
  // 8/8 — финальный недельный: 3 дня подряд все ежедневные → открывает эксклюзив Cosmic Crown
  { id: "w_alldaily", text: "Выполни все 3 ежедневных 3 дня подряд", target: 3, reward: 150 },
];

function weekKeyOf(dt = new Date()): number {
  const localDay = Math.floor(
    new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime() /
      86400000
  );
  return Math.floor((localDay - 4) / 7);
}

export class Quests {
  private baseDaily: number[] = [];
  private baseWeekly: number[] = [];

  constructor(private save: Save) {}

  ensure(): void {
    this.ensureDaily();
    this.ensureWeekly();
  }

  private createDailyForIndex(idx: number): void {
    const d = this.save.data;
    const ids = DAILY_POOL[idx].map((t) => t.id);
    d.taskIds = ids;
    d.taskProg = ids.map(() => 0);
    d.taskClaimed = ids.map(() => 0);
  }

  private ensureDaily(): void {
    const d = this.save.data;
    const today = todayKey();
    // нормализуем индекс
    if (!Number.isFinite(d.dailyIndex) || d.dailyIndex < 0 || d.dailyIndex >= DAILY_POOL.length) {
      d.dailyIndex = 0;
    }
    // первый раз — создаём День 1
    if (d.tasksDate === null || d.taskIds.length === 0) {
      this.createDailyForIndex(d.dailyIndex);
      d.tasksDate = today;
      this.save.persist();
      return;
    }
    const curIds = DAILY_POOL[d.dailyIndex].map((t) => t.id);
    const sameDayValid =
      d.tasksDate === today &&
      d.taskIds.length === curIds.length &&
      d.taskIds.every((id, i) => id === curIds[i]) &&
      d.taskProg.length === curIds.length &&
      d.taskClaimed.length === curIds.length;
    if (sameDayValid) return;

    // новый календарный день — двигаемся на следующий персональный день (пропуск не скипает)
    if (d.tasksDate !== today) {
      d.dailyIndex = (d.dailyIndex + 1) % DAILY_POOL.length;
      this.createDailyForIndex(d.dailyIndex);
      d.tasksDate = today;
      this.save.persist();
      return;
    }
    // tasksDate совпадает но ids битые (миграция/изменение пула) — пересоздаём для текущего индекса
    this.createDailyForIndex(d.dailyIndex);
    d.tasksDate = today;
    this.save.persist();
  }

  private ensureWeekly(): void {
    const d = this.save.data;
    const wk = weekKeyOf();
    const valid =
      d.weeklyWeek === wk &&
      d.weeklyProg.length === WEEKLY.length &&
      d.weeklyClaimed.length === WEEKLY.length;
    if (valid) return;
    // миграция 10->7->8
    if (d.weeklyWeek === wk && d.weeklyClaimed.length === d.weeklyProg.length) {
      if (d.weeklyProg.length === 10 && WEEKLY.length === 7) {
        const oldProg = [...d.weeklyProg];
        const oldClaimed = [...d.weeklyClaimed];
        const newProg = WEEKLY.map(() => 0);
        const newClaimed = WEEKLY.map(() => 0);
        for (let i = 0; i < 6 && i < oldProg.length; i++) {
          newProg[i] = oldProg[i];
          newClaimed[i] = oldClaimed[i];
        }
        newProg[6] = oldProg[9] ?? 0;
        newClaimed[6] = oldClaimed[9] ?? 0;
        d.weeklyProg = newProg;
        d.weeklyClaimed = newClaimed;
        this.save.persist();
        return;
      }
      if (d.weeklyProg.length === 7 && WEEKLY.length === 8) {
        const oldProg7 = [...d.weeklyProg];
        const oldClaimed7 = [...d.weeklyClaimed];
        const newProg8 = WEEKLY.map(() => 0);
        const newClaimed8 = WEEKLY.map(() => 0);
        for (let i = 0; i < 6; i++) {
          newProg8[i] = oldProg7[i] ?? 0;
          newClaimed8[i] = oldClaimed7[i] ?? 0;
        }
        newProg8[6] = 0;
        newClaimed8[6] = 0;
        newProg8[7] = oldProg7[6] ?? 0;
        newClaimed8[7] = oldClaimed7[6] ?? 0;
        d.weeklyProg = newProg8;
        d.weeklyClaimed = newClaimed8;
        this.save.persist();
        return;
      }
    }
    d.weeklyWeek = wk;
    d.weeklyProg = WEEKLY.map(() => 0);
    d.weeklyClaimed = WEEKLY.map(() => 0);
    this.save.persist();
  }

  list(): { daily: QuestRow[]; weekly: QuestRow[] } {
    this.ensure();
    const d = this.save.data;
    const daily = DAILY_POOL[d.dailyIndex].map((def, i) => ({
      def,
      prog: d.taskProg[i],
      claimed: d.taskClaimed[i] === 1,
      locked: false,
    }));
    const weekly = WEEKLY.map((def, i) => ({
      def,
      prog: d.weeklyProg[i],
      claimed: d.weeklyClaimed[i] === 1,
      locked: i > 0 && d.weeklyClaimed[i - 1] !== 1,
    }));
    return { daily, weekly };
  }

  hangTarget(): number | null {
    this.ensureDaily();
    const d = this.save.data;
    const i = d.taskIds.indexOf("attach");
    if (i === -1) return null;
    return DAILY_POOL[d.dailyIndex].find((t) => t.id === "attach")!.target;
  }

  claim(kind: "daily" | "weekly", i: number): TaskDef | null {
    this.ensure();
    const d = this.save.data;
    if (kind === "daily") {
      const def = DAILY_POOL[d.dailyIndex][i];
      if (!def || d.taskClaimed[i] === 1 || d.taskProg[i] < def.target)
        return null;
      d.taskClaimed[i] = 1;
      this.save.persist();
      return def;
    }
    const def = WEEKLY[i];
    if (
      !def ||
      d.weeklyClaimed[i] === 1 ||
      d.weeklyProg[i] < def.target ||
      (i > 0 && d.weeklyClaimed[i - 1] !== 1)
    )
      return null;
    d.weeklyClaimed[i] = 1;
    this.save.persist();
    return def;
  }

  private dailyIndexOf(id: string): number {
    return this.save.data.taskIds.indexOf(id);
  }

  private setDaily(
    id: string,
    value: number,
    mode: "set" | "max" | "add"
  ): TaskDef[] {
    this.ensureDaily();
    const d = this.save.data;
    const i = this.dailyIndexOf(id);
    if (i === -1) return [];
    const def = DAILY_POOL[d.dailyIndex].find((t) => t.id === id)!;
    if (d.taskProg[i] >= def.target) return [];
    const old = d.taskProg[i];
    const next =
      mode === "set" ? value : mode === "max" ? Math.max(old, value) : old + value;
    if (next === old) return [];
    d.taskProg[i] = next;
    this.save.persist();
    return d.taskProg[i] >= def.target ? [def] : [];
  }

  private setWeekly(id: string, delta: number, mode: "add" | "max"): TaskDef[] {
    this.ensureWeekly();
    const d = this.save.data;
    const i = WEEKLY.findIndex((t) => t.id === id);
    if (i === -1) return [];
    const def = WEEKLY[i];
    if (d.weeklyProg[i] >= def.target) return [];
    const old = d.weeklyProg[i];
    const next = mode === "add" ? old + delta : Math.max(old, delta);
    if (next === old) return [];
    d.weeklyProg[i] = next;
    this.save.persist();
    return d.weeklyProg[i] >= def.target ? [def] : [];
  }

  reportFallDeath(brokeStreak: boolean): TaskDef[] {
    const id = this.save.data.taskIds.find((t) =>
      t.startsWith("fall_streak")
    );
    if (!id) return [];
    this.ensureDaily();
    if (brokeStreak) {
      return this.setDaily(id, 0, "set");
    }
    const i = this.save.data.taskIds.indexOf(id);
    return this.setDaily(id, this.save.data.taskProg[i] + 1, "set");
  }

  reportFlips(n: number): TaskDef[] {
    const done = this.setDaily("flips", n, "max");
    return done;
  }

  reportHang(sec: number): TaskDef[] {
    return this.setDaily("attach", Math.round(sec), "max");
  }

  reportRingsRun(n: number): TaskDef[] {
    return this.setDaily("rings_run", n, "max");
  }

  reportMagnetUse(): TaskDef[] {
    const a = this.setDaily("magnet", 1, "add");
    const b = this.setWeekly("w_magnet_add", 1, "add");
    return [...a, ...b];
  }

  reportEliteOpen(): TaskDef[] {
    const a = this.setDaily("elite_open", 1, "add");
    const b = this.setWeekly("w_elite_open", 1, "add");
    return [...a, ...b];
  }

  reportRunEnd(stats: RunStats): TaskDef[] {
    const done: TaskDef[] = [];
    const daily = DAILY_POOL[this.save.data.dailyIndex];
    this.ensureDaily();
    this.ensureWeekly();
    const d = this.save.data;
    for (let i = 0; i < d.taskIds.length; i++) {
      const id = d.taskIds[i];
      const def = daily.find((t) => t.id === id)!;
      if (d.taskProg[i] >= def.target) continue;
      let next = d.taskProg[i];
      switch (id) {
        case "coins_exact":
          if (stats.coins === def.target) next = def.target;
          break;
        case "coins_add":
          next = d.taskProg[i] + stats.coins;
          break;
        case "rings_add":
          next = d.taskProg[i] + stats.rings;
          break;
        case "dist":
          next = Math.max(d.taskProg[i], stats.meters);
          break;
        case "boosts":
          next = Math.max(d.taskProg[i], stats.boosts);
          break;
        case "hooks":
          next = Math.max(d.taskProg[i], stats.hooks);
          break;
        case "fire":
          if (stats.cause === "fire") next = d.taskProg[i] + 1;
          break;
      }
      if (next !== d.taskProg[i]) {
        d.taskProg[i] = next;
        if (next >= def.target) done.push(def);
      }
    }
    for (let i = 0; i < WEEKLY.length; i++) {
      const def = WEEKLY[i];
      if (d.weeklyProg[i] >= def.target) continue;
      let next = d.weeklyProg[i];
      switch (def.id) {
        case "w_dist_add":
          next = d.weeklyProg[i] + stats.meters;
          break;
        case "w_coins_add":
        case "w_coins_add2":
          next = d.weeklyProg[i] + stats.coins;
          break;
        case "w_flips_add":
          next = d.weeklyProg[i] + stats.maxFlips;
          break;
        case "w_rings_add":
          next = d.weeklyProg[i] + stats.rings;
          break;
        case "w_dist_run":
        case "w_dist_run2":
          next = Math.max(d.weeklyProg[i], stats.meters);
          break;
        case "w_fall_add":
          if (stats.cause === "fall") next = d.weeklyProg[i] + 1;
          break;
        case "w_alldaily":
          next = Math.max(d.weeklyProg[i], d.allDailyStreak);
          break;
      }
      if (next !== d.weeklyProg[i]) {
        d.weeklyProg[i] = next;
        if (next >= def.target) done.push(def);
      }
    }
    if (done.length > 0) this.save.persist();
    return done;
  }

  noteAllDailyClaimed(): void {
    const d = this.save.data;
    if (d.allDailyLast === todayKey()) return;
    d.allDailyStreak =
      d.allDailyLast === yesterdayKey() ? d.allDailyStreak + 1 : 1;
    d.allDailyLast = todayKey();
    this.save.persist();
  }

  beginRun(): void {
    this.ensure();
    this.baseDaily = [...this.save.data.taskProg];
    this.baseWeekly = [...this.save.data.weeklyProg];
  }

  reportLive(m: {
    coins: number;
    meters: number;
    rings: number;
    boosts: number;
    hooks: number;
  }): TaskDef[] {
    const done: TaskDef[] = [];
    const daily = DAILY_POOL[this.save.data.dailyIndex];
    this.ensureDaily();
    const d = this.save.data;
    for (let i = 0; i < d.taskIds.length; i++) {
      const id = d.taskIds[i];
      const def = daily.find((t) => t.id === id)!;
      if (d.taskProg[i] >= def.target) continue;
      const base = this.baseDaily[i] ?? 0;
      let next = d.taskProg[i];
      switch (id) {
        case "coins_exact":
          if (m.coins === def.target) next = def.target;
          break;
        case "coins_add":
          next = base + m.coins;
          break;
        case "rings_add":
          next = base + m.rings;
          break;
        case "dist":
          next = Math.max(base, m.meters);
          break;
        case "boosts":
          next = Math.max(base, m.boosts);
          break;
        case "hooks":
          next = Math.max(base, m.hooks);
          break;
      }
      if (next !== d.taskProg[i]) {
        d.taskProg[i] = next;
        if (next >= def.target) done.push(def);
      }
    }
    for (let i = 0; i < WEEKLY.length; i++) {
      const def = WEEKLY[i];
      if (d.weeklyProg[i] >= def.target) continue;
      const base = this.baseWeekly[i] ?? 0;
      let next = d.weeklyProg[i];
      switch (def.id) {
        case "w_dist_add":
          next = base + m.meters;
          break;
        case "w_coins_add":
        case "w_coins_add2":
          next = base + m.coins;
          break;
        case "w_rings_add":
          next = base + m.rings;
          break;
        case "w_dist_run":
        case "w_dist_run2":
          next = Math.max(base, m.meters);
          break;
      }
      if (next !== d.weeklyProg[i]) {
        d.weeklyProg[i] = next;
        if (next >= def.target) done.push(def);
      }
    }
    if (done.length > 0) this.save.persist();
    return done;
  }

  /** Текущий персональный день 1..7 для UI */
  currentDay(): number {
    this.ensureDaily();
    return this.save.data.dailyIndex + 1;
  }

  /** Проверяет выполнены ли все недельные квесты (прогресс >= цели) */
  isWeeklyProgComplete(): boolean {
    this.ensureWeekly();
    const d = this.save.data;
    for (let i = 0; i < WEEKLY.length; i++) {
      const def = WEEKLY[i];
      if ((d.weeklyProg[i] ?? 0) < def.target) return false;
    }
    return true;
  }

  /** Проверяет claimed ли все недельные (7/7 или N/N) */
  isWeeklyAllClaimed(): boolean {
    this.ensureWeekly();
    const d = this.save.data;
    return d.weeklyClaimed.length === WEEKLY.length && d.weeklyClaimed.every((v) => v === 1);
  }

  /** 7/7 шкала недельных для UI — сколько claimed из total */
  weeklyClaimedCount(): number {
    this.ensureWeekly();
    return this.save.data.weeklyClaimed.filter((v) => v === 1).length;
  }

  weeklyTotal(): number {
    return WEEKLY.length;
  }

  /** Выдать эксклюзив cosmic_crown если шкала 7/7 заполнена (авто, нельзя выбить из кейсов) */
  tryGrantCosmicReward(): { granted: boolean; hatId: string | null } {
    this.ensureWeekly();
    const d = this.save.data;
    const has = (d.hatsOwned as string[]).includes("cosmic_crown");
    if (has) return { granted: false, hatId: null };
    // грант если все weekly выполнены (prog) — автоматически, даже без claim
    if (this.isWeeklyProgComplete()) {
      (d.hatsOwned as string[]).push("cosmic_crown");
      // dedupe
      d.hatsOwned = [...new Set(d.hatsOwned as string[])];
      this.save.persist();
      return { granted: true, hatId: "cosmic_crown" };
    }
    return { granted: false, hatId: null };
  }
}
