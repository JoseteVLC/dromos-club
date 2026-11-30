import { addDays } from "./dates";
import type { Score2Type, ScoreType } from "./types";

export type ParsedWeek = { parts: ParsedPart[]; skipped: number };

export type ParsedPart = {
  key: string;
  include: boolean;
  wod_date: string;
  part: string;
  title: string;
  description: string;
  score_type: ScoreType | ""; // "" = sin detectar, lo elige el coach
  time_cap: string; // "mm:ss" o ""
  is_benchmark: boolean;
  /** WOD con dos partes en el mismo bloque («10' AMRAP … 10' AMRAP»): dos clasificaciones */
  score_name?: string;
  score2_type?: Score2Type | "";
  score2_name?: string;
  /** Aviso para el coach en la revisión */
  note?: string;
};

// ---------------------------------------------------------------------------
// Días
// ---------------------------------------------------------------------------

const DAYS: [RegExp, number][] = [
  [/^lunes|^monday|^mon\b|^lun\b/i, 0],
  [/^martes|^tuesday|^tue\b|^mar\b/i, 1],
  [/^mi[ée]rcoles|^wednesday|^wed\b|^mi[ée]\b/i, 2],
  [/^jueves|^thursday|^thu\b|^jue\b/i, 3],
  [/^viernes|^friday|^fri\b|^vie\b/i, 4],
  [/^s[áa]bado|^saturday|^sat\b|^s[áa]b\b/i, 5],
  [/^domingo|^sunday|^sun\b|^dom\b/i, 6],
];

const MONTHS: Record<string, number> = {
  jan: 1, ene: 1, feb: 2, mar: 3, apr: 4, abr: 4, may: 5, jun: 6, jul: 7,
  aug: 8, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dec: 12, dic: 12,
};

type DayInfo = { offset: number; month?: number; day?: number };

/** «Mon, Nov 9: completed by…», «Lunes 9/11», «Martes 14 de noviembre», «Día 3», «Sunday»… */
export function dayInfo(line: string): DayInfo | null {
  let s = line.trim().replace(/^[#*\-–—=\s]+/, "").replace(/[*=\-–—\s]+$/, "");
  // TrueCoach: «Mon, Nov 9: completed by Aaron» / «Wed, Nov 11: missed by Aaron»
  s = s.replace(/:\s*(?:completed|missed|scheduled|completado|no completado)\b.*$/i, "").replace(/:\s*$/, "");
  if (!s || s.length > 40) return null;
  const n = s.match(/^(?:d[ií]a|day)\s*(\d{1,2})$/i);
  if (n) return { offset: Math.max(0, Number(n[1]) - 1) };

  for (const [re, offset] of DAYS) {
    const m = s.match(re);
    if (!m) continue;
    const word = m[0] + (s.slice(m[0].length).match(/^[a-záéíóú]*/i)?.[0] ?? "");
    const rest = s.slice(word.length).trim();

    // Fecha detrás: «, Nov 9» | «9/11» | «14 de noviembre» | «(14)»
    const en = rest.match(/^,?\s*([a-záéíóú]{3,})\.?\s+(\d{1,2})$/i);
    const es = rest.match(/^,?\s*(\d{1,2})\s*(?:de\s+)?([a-záéíóú]{3,})$/i);
    const num = rest.match(/^,?\s*(\d{1,2})[/.-](\d{1,2})(?:[/.-]\d{2,4})?$/);
    const mon = (w: string) => MONTHS[w.slice(0, 3).toLowerCase()];
    if (en && mon(en[1])) return { offset, month: mon(en[1]), day: Number(en[2]) };
    if (es && mon(es[2])) return { offset, month: mon(es[2]), day: Number(es[1]) };
    if (num) return { offset, day: Number(num[1]), month: Number(num[2]) };
    if (/^[\s,()\d]*$/.test(rest)) return { offset };
    // Nombre completo seguido de algo («Lunes - Fuerza»): vale; abreviatura («Sun salutation»): no
    if (word.length >= 5 && /^[\s\-–—:(]/.test(rest)) return { offset };
    return null;
  }
  return null;
}

/** Offset del día (0 = lunes) o null. */
export function dayHeader(line: string): number | null {
  return dayInfo(line)?.offset ?? null;
}

/** Fecha ISO para un día: la fecha escrita si la hay (año más cercano a la semana), si no lunes + offset. */
function resolveDate(info: DayInfo, weekStart: string): string {
  if (info.month && info.day) {
    const y = Number(weekStart.slice(0, 4));
    const candidates = [y - 1, y, y + 1].map((yy) => `${yy}-${String(info.month).padStart(2, "0")}-${String(info.day).padStart(2, "0")}`);
    const ref = new Date(weekStart + "T12:00:00Z").getTime();
    candidates.sort(
      (a, b) => Math.abs(new Date(a + "T12:00:00Z").getTime() - ref) - Math.abs(new Date(b + "T12:00:00Z").getTime() - ref),
    );
    if (!Number.isNaN(new Date(candidates[0] + "T12:00:00Z").getTime())) return candidates[0];
  }
  return addDays(weekStart, info.offset);
}

// ---------------------------------------------------------------------------
// Partes y secciones
// ---------------------------------------------------------------------------

/**
 * Cabecera de parte con letra:
 * «A) Back Squat», «B. Metcon», «Parte C - Fran», «A» sola en su línea (TrueCoach),
 * «A        STRENGTH:» (PDF de TrueCoach).
 */
export function partHeader(line: string): { letter: string; rest: string } | null {
  const t = line.replace(/\s+$/, "");
  let m = t.match(/^\s*([A-H])\s*$/);
  if (m) return { letter: m[1], rest: "" };
  m = t.match(/^\s*([A-H])(?:\t|\s{2,})(\S.*)$/);
  if (m) return { letter: m[1], rest: m[2].trim() };
  m = t.trim().match(/^(?:parte|part|bloque|block)?\s*([A-Ha-h])\d?\s*[).:\-–—·•|]\s*(.*)$/i);
  if (m) return { letter: m[1].toUpperCase(), rest: m[2].trim() };
  // «A STRONGMAN», «B Strength: EMOM 28'» (la letra en negrita del Word, sin signo detrás)
  m = t.trim().match(new RegExp(`^([A-H])\\s+((?:${SECTION_WORDS})\\b.*)$`, "i"));
  if (m) return { letter: m[1].toUpperCase(), rest: m[2].trim() };
  // TrueCoach: «B INTERVALS:», «C PUMPING :», «B TRAINING CULTURE HYBRID “CLASH”» (letra + nombre en mayúsculas)
  m = t.trim().match(/^([A-H])\s+([A-ZÁÉÍÓÚÜÑ][A-ZÁÉÍÓÚÜÑ0-9 &/'".“”«»\-]{2,60}?)\s*:?$/);
  if (m && /[A-ZÁÉÍÓÚÑ]{3}/.test(m[2])) return { letter: m[1], rest: m[2].trim() };
  return null;
}

const SECTION_WORDS =
  "warm[\\s-]?ups?|calentamientos?|activaci[oó]n|movilidad|mobility|cool[\\s-]?down|vuelta\\s+a\\s+la\\s+calma|" +
  "strength|fuerza|conditioning|condici[oó]n|acondicionamiento|metcon|wod|skills?|t[eé]cnica|" +
  "trabajo\\s+accesorio|accesorios?|accessor(?:y|ies)|gymnastics|gimnastics|gimn[aá]sticos?|gimnasia|" +
  "weightlifting|halterofilia|barbell\\s+strength|finisher|engine|core|strongman|run\\s+wod|power\\s+conditioning|" +
  "endurance|aer[oó]bico|chipper|benchmark";

/** Cabecera de sección: «Warmup», «STRENGTH:», «WOD for time», «WEIGHTLIFTING: SNATCH»… */
export function sectionHeader(line: string): string | null {
  const s = line.trim().replace(/^[#*\s]+/, "").replace(/[*\s]+$/, "");
  if (!s || s.length > 60) return null;
  return new RegExp(`^(?:${SECTION_WORDS})\\b`, "i").test(s) ? s : null;
}

const WARMUP =
  /\b(warm[\s-]?ups?|calentamientos?|activaci[oó]n|movilidad|mobility|cool[\s-]?down|vuelta\s+a\s+la\s+calma|stretch(?:ing)?|estiramientos?|foam\s+roller)\b/i;

const ACCESSORY = /^\s*(?:trabajo\s+accesorio|accesorios?|accessor(?:y|ies))\b/i;

/** Bloques de técnica o habilidad: «Skills», «Técnica», «Práctica de…», «Running technique». */
const SKILL = /\b(skills?|t[eé]cnica|technique|pr[aá]ctica|practice|drills?)\b/i;

/** Líneas de ruido al pegar/imprimir desde TrueCoach. */
function isNoise(line: string): boolean {
  const s = line.trim();
  return (
    /app\.truecoach\.co/i.test(s) ||
    /\|\s*truecoach\s*$/i.test(s) ||
    /^\d{1,2}\/\d{1,2}\/\d{2,4},\s*\d{1,2}:\d{2}/.test(s) || // «14/11/26, 9:19» (cabecera de impresión)
    /^\d{1,3}\/\d{1,3}$/.test(s) || // «1/12» (número de página)
    /^sesi[oó]n\s*\d+$|^session\s*\d+$/i.test(s) ||
    /^descanso(?:\s+completo)?\b[\s:(\d\-–min')]*$/i.test(s) // «DESCANSO COMPLETO (10-15MIN)», «DESCANSO:» (día de descanso)
  );
}

// ---------------------------------------------------------------------------
// Tipo de score y time cap
// ---------------------------------------------------------------------------

const SCORE_RULES: [RegExp, ScoreType][] = [
  [/\bamrap\b/i, "amrap"],
  [/\bfor\s*time\b|\brft\b|\bpor\s+tiempo\b/i, "for_time"],
  [/\bemom\b|\be\d+mom\b|\bevery\s+\d+(?::\d{2})?\s*(?:min|')|\bcada\s+\d+\s*min/i, "emom"],
  [/\bfor\s+(?:load|weight)\b|\bfind\s+(?:a\s+)?heavy\b|\bbuild\s+to\b|\b\d\s*rm\b(?!\s*para)|\brep\s+max\b/i, "load"],
  [/\bfor\s+cal(?:orie)?s?\b|\bmax\s+cal(?:orie)?s?\b(?!\s+(?:row|ski|bike|echo))/i, "calories"],
  [/\bfor\s+(?:distance|meters|metros)\b|\bmax(?:ima)?\s+(?:distance|distancia|meters|metros)\b/i, "distance"],
  [/\bfor\s+reps\b|\bmax\s+reps\b/i, "reps"],
];

/**
 * Tipo de score SOLO si el texto lo dice. Mira las primeras líneas «de formato»
 * (ignora comentarios con *), y gana la que aparece antes. Si no hay nada claro → "".
 */
export function guessScoreType(text: string): ScoreType | "" {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("*"))
    .slice(0, 4);
  for (const l of lines) {
    let best: { idx: number; type: ScoreType } | null = null;
    for (const [re, type] of SCORE_RULES) {
      const m = l.match(re);
      if (m && (best === null || m.index! < best.idx)) best = { idx: m.index!, type };
    }
    if (best) return best.type;
  }
  return "";
}

export function guessTimeCap(text: string): string {
  const m = text.match(/(?:time\s*cap|\bcap\b|\btc\b)\s*[:=]?\s*(\d{1,2})(?::(\d{2}))?\s*(?:min|['’m])?/i);
  if (!m) return "";
  return `${Number(m[1])}:${m[2] ?? "00"}`;
}

// ---------------------------------------------------------------------------
// Títulos
// ---------------------------------------------------------------------------

const ACRONYMS = /\b(wod|emom|amrap|rft|rm|t2b|hspu|hsw|bmu|rmu|du|db|kb|ghd|s2oh|hpc|ohs|rir)\b/gi;

/** «RUN WOD: 3 rounds FOR TIME» → «Run WOD: 3 rounds for time»; «WOD 1: IBERIAN TEST» → «WOD 1: Iberian test». */
function tidy(s: string): string {
  const t = s.replace(/[*_#]+/g, "").replace(/[:\-–—\s]+$/, "").replace(/\s+/g, " ").trim();
  // Respeta lo escrito con mayúsculas normales («Back Squat»); normaliza lo gritado o lo mezclado
  const caps = t.match(/\b[A-ZÁÉÍÓÚÑ]{3,}\b/g)?.filter((w) => !new RegExp(`^(?:${ACRONYMS.source.slice(3, -3)})$`, "i").test(w)) ?? [];
  const shouty = caps.length > 0 || /^[a-záéíóúñ]/.test(t);
  const base = shouty ? t.toLowerCase() : t;
  const cap = base.replace(/(^|:\s+)([a-záéíóúñ])/g, (_, a: string, b: string) => a + b.toUpperCase());
  return cap.replace(ACRONYMS, (w) => w.toUpperCase());
}

const GENERIC_HEAD = new RegExp(`^(?:${SECTION_WORDS})$`, "i");

/** Nombre propio entre comillas («Fran», "Cindy") en la cabecera o la primera línea (no en comentarios). */
function quotedName(lines: string[]): string | null {
  for (const l of lines.slice(0, 2)) {
    if (l.trim().startsWith("*")) continue;
    const m = l.match(/["“«]([^"“”»]{2,30})["”»]/);
    if (m) return m[1].trim();
  }
  return null;
}

/** «STRENGTH: EMOM 28MIN» → «Strength»; «RUN WOD: 3 rounds» → «Run WOD»; «Weightlifting» → «Weightlifting». */
function sectionTitle(head: string): string | null {
  const h = head.trim().replace(/^[#*\s]+/, "");
  if (!new RegExp(`^(?:${SECTION_WORDS})\\b`, "i").test(h)) return null;
  const name = tidy(h.split(":")[0])
    .replace(/^WOD\s*\d+$/i, "WOD") // «WOD 1» → «WOD»
    .replace(/\btecnica\b/gi, (w) => (w[0] === "T" ? "Técnica" : "técnica"))
    .replace(/\/\s*([a-záéíóúñ])/g, (_, c: string) => `/ ${c.toUpperCase()}`); // «Fuerza / técnica» → «Fuerza / Técnica»
  return name || null;
}

/**
 * Título: nombre entre comillas (benchmarks: «Fran») > nombre del bloque tal cual lo pone la plani
 * («Strongman», «Strength», «Conditioning», «Weightlifting»…) > cabecera > primera línea.
 */
function makeTitle(head: string, bodyLines: string[], part: string): string {
  const first =
    bodyLines.find((l) => l.trim() && !l.trim().startsWith("*") && !GENERIC_HEAD.test(l.trim().replace(/[:\s]+$/, ""))) ?? "";
  const named = quotedName([head, first]);
  if (named) return named.slice(0, 60);
  const sec = sectionTitle(head);
  if (sec) return sec.slice(0, 60);
  const h = tidy(head);
  if (h) return h.slice(0, 60);
  const f = tidy(first.trim().replace(/[:\s]+$/, "").replace(/\s+/g, " "));
  return (f || `WOD ${part}`).slice(0, 60);
}

// ---------------------------------------------------------------------------
// WODs con dos partes (dos clasificaciones)
// ---------------------------------------------------------------------------

/** Línea que abre un WOD: «10 min AMRAP:», «AMRAP 12'», «3 rounds for time», «WOD 2: for time», «2) EMOM 10'»… */
const PIECE_START =
  /^(?:\d\s*[).]\s*|(?:wod|parte?|part)\s*\d\s*[:.)\-–]?\s*)?(?:\d+\s*(?:min(?:utos?)?|['’])\s*)?(?:amrap|emom|e\d+mom|every\b|for\s*time|rft\b|\d+\s*(?:rounds?|rondas)\s+(?:for\s*time|por\s+tiempo)|max\s+(?:cal|reps|distance|metros))/i;

const AS_SCORE2: Partial<Record<ScoreType, Score2Type>> = { amrap: "reps", emom: "reps", reps: "reps", load: "load", calories: "calories", distance: "distance" };

type Piece = { label: string; type: ScoreType };

/** Trozos con marca dentro de un mismo bloque. Cabeceras seguidas («WOD: for time» + «4 rondas for time») cuentan como una. */
function scoredPieces(lines: string[]): Piece[] {
  const pieces: { head: string; body: string[] }[] = [];
  for (const raw of lines) {
    const l = raw.trim();
    if (!l || l.startsWith("*")) continue;
    if (PIECE_START.test(l) && l.length <= 70) {
      const last = pieces[pieces.length - 1];
      if (last && !last.body.length) last.body.push(l);
      else pieces.push({ head: l, body: [] });
    } else if (pieces.length) pieces[pieces.length - 1].body.push(l);
  }
  const out: Piece[] = [];
  for (const p of pieces) {
    if (/\bfor\s+quality\b/i.test(p.head)) continue;
    const type = guessScoreType([p.head, ...p.body.slice(0, 1)].join("\n"));
    if (!type || !p.body.length) continue;
    const label = tidy(p.head.replace(/^\d\s*[).]\s*/, "")).slice(0, 40);
    out.push({ label, type });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Parser principal
// ---------------------------------------------------------------------------

/**
 * Trocea una plani semanal pegada (texto de TrueCoach, PDF o escrita a mano) en días y partes.
 * - Días: «Mon, Nov 9: completed by…», «Lunes», «Martes 14/11», «Día 1»…
 * - Partes: letra («A», «A)», «B.», «Parte C -») o sección («Strength», «WOD for time», «Conditioning»…)
 * - Calentamientos y vuelta a la calma se descartan.
 * - Tipo de score solo si se indica en el texto.
 */
export function parseWeek(text: string, weekStart: string): ParsedWeek {
  let lines = text.replace(/\r/g, "").split("\n").filter((l) => !isNoise(l));
  // Portada del Word («PROGRAMA ELITE», «SEMANA», «objetivo»…): todo lo anterior al primer día se ignora
  const firstDay = lines.findIndex((l) => dayInfo(l));
  if (firstDay > 0) lines = lines.slice(firstDay);
  type Block = { date: string; head: string; body: string[]; lettered: boolean };
  const blocks: Block[] = [];
  let date = weekStart;
  let cur: Block | null = null;
  const hasBody = (b: Block) => b.body.some((l) => l.trim());

  const push = () => {
    if (cur && (hasBody(cur) || cur.head)) blocks.push(cur);
    cur = null;
  };

  for (const raw of lines) {
    const di = dayInfo(raw);
    if (di) {
      push();
      date = resolveDate(di, weekStart);
      continue;
    }
    // «a) EVERY 1min…» dentro de «A STRENGTH»: subapartado en minúscula, es contenido de la parte
    const sub: boolean = !!(cur as Block | null)?.lettered && /^\s*[a-h]\s*[).]/.test(raw);
    const p: ReturnType<typeof partHeader> = sub ? null : partHeader(raw);
    // «A) 1min: max 1DB snatch» dentro de un «EVERY 3MIN» es contenido, no una parte nueva
    if (p && cur && !cur.lettered && hasBody(cur) && /^\d/.test(p.rest)) {
      cur.body.push(raw.trim());
      continue;
    }
    if (p) {
      push();
      cur = { date, head: p.rest, body: [], lettered: true };
      continue;
    }
    const sec = sectionHeader(raw);
    if (sec) {
      // Cambio entre calentamiento y trabajo: si el bloque está vacío manda la nueva sección
      // («E · TRABAJO ACCESORIO» + «VUELTA A LA CALMA» → se descarta); si tiene texto, bloque nuevo
      if (cur && cur.head && WARMUP.test(cur.head) !== WARMUP.test(sec)) {
        // «A RUN:» + «WARM UP FOR QUALITY»: es el formato de esa parte, no otra sección
        if (cur.lettered && /\bfor\s+quality\b/i.test(sec)) {
          cur.body.push(sec);
          continue;
        }
        if (!hasBody(cur)) {
          cur.head = sec;
          continue;
        }
        push();
      }
      if (cur && !hasBody(cur)) {
        // «A» + «STRENGTH:» → cabecera; «WEIGHTLIFTING: SNATCH» + «CONDITIONING» → primera línea
        if (!cur.head) cur.head = sec;
        else cur.body.push(sec);
        continue;
      }
      // Dentro de una parte con letra ya empezada, una sección es texto normal (salvo un calentamiento)
      if (cur && cur.lettered && !WARMUP.test(sec)) {
        cur.body.push(raw);
        continue;
      }
      push();
      cur = { date, head: sec, body: [], lettered: false };
      continue;
    }
    if (!cur) {
      if (!raw.trim()) continue;
      cur = { date, head: "", body: [], lettered: false };
    }
    cur.body.push(raw.replace(/^\s{1,24}/, ""));
  }
  push();

  let skipped = 0;
  const letters = new Map<string, number>();
  const parts: ParsedPart[] = [];
  blocks.forEach((b, i) => {
    const body = b.body.map((l) => l.replace(/\s+$/, ""));
    const description = body.join("\n").replace(/^\n+|\n+$/g, "").replace(/\n{3,}/g, "\n\n");
    const firstLine = body.find((l) => l.trim()) ?? "";
    // Calentamiento, movilidad, técnica, skills y accesorios también entran: si no hay marca que apuntar, como «Hecho»
    const noMark =
      WARMUP.test(b.head) || WARMUP.test(firstLine) || SKILL.test(b.head) || ACCESSORY.test(b.head) || (!b.head && ACCESSORY.test(firstLine));
    if (!description.trim() && !b.head.trim()) {
      skipped++;
      return;
    }
    const isQuality = /\bfor\s+quality\b/i.test(`${b.head}\n${description}`);
    const n = letters.get(b.date) ?? 0;
    letters.set(b.date, n + 1);
    const part = String.fromCharCode(65 + Math.min(n, 25));
    const title = makeTitle(b.head, body, part);
    const headInfo = b.head.replace(/^[^:]*:\s*/, ""); // «WOD: for time» → «for time»
    const headDetail = b.head.includes(":") && title !== tidy(b.head) ? headInfo.trim() : "";
    // La cabecera entera cuenta («WOD for time: Annie» → For Time)
    const scoreSource = `${b.head}\n${headInfo}\n${description}`;
    let score_type = guessScoreType(isQuality ? scoreSource.replace(/\bfor\s+quality\b/gi, "") : scoreSource);
    // «For quality» sin otro formato: lo normal es apuntar el peso
    if (isQuality && (!score_type || score_type === "emom")) score_type = /\d\s*(kg|lb|#)|\d\s*%|\bkilos?\b|\bpeso\b|\bheavy\b|\bpesad|\brm\b/i.test(description) ? "load" : "check";
    // «EL RESULTADO ES: Ax1 + Bx2 + Cx3» dentro de un EMOM/EVERY: el resultado no es un EMOM, que elija el coach
    if (score_type === "emom" && /\b(?:el\s+)?resultado\s+es\b|\bscore\s+is\b/i.test(description)) score_type = "";
    if (score_type === "emom") {
      const all = `${b.head}\n${description}`;
      // «EMOM 30' (AHAP)»: lo que se apunta es el peso
      if (/\bahap\b|as\s+heavy\s+as\s+possible|lo\s+m[aá]s\s+pesado/i.test(all)) score_type = "load";
      // «20' EMOM: 1' max cal ski / 1' run»: se apuntan las calorías
      else if (/\bmax\.?\s+cal/i.test(all)) score_type = "calories";
      // «Every 2 min × 4 rounds» con estaciones de reps fijas: no es un EMOM ni hay marca que apuntar → «Hecho»
      // EMOM o «every X min» con reps fijas (estaciones UNO/DOS/TRES…): no hay marca que apuntar → «Hecho»
      else if (!/\bmax\b|\bm[aá]ximo\b|for\s*time|por\s+tiempo|\bamrap\b|\bscore\b|\bresultado\b|\bkg\b|\d\s*%/i.test(all))
        score_type = "check";
    }
    // Ritmo medio: solo si se pide el ritmo por km de forma explícita
    if (!score_type && /\b(?:ritmo\s+medio|avg\s+pace|average\s+pace)\b/i.test(description) && /\/\s*km\b|\bpor\s+km\b/i.test(description)) score_type = "pace";
    // Bloques sin marca (calentamiento, técnica…): solo «hecho», salvo que el texto pida apuntar algo
    if (noMark && (!score_type || score_type === "emom" || WARMUP.test(b.head) || WARMUP.test(firstLine))) score_type = "check";
    // «5 sets: 6 DB snatch + 4 C2B…» sin nada que medir → «Hecho»
    if (!score_type && /\b\d+\s*(?:sets|series)\b/i.test(description) && !/\bmax\b|for\s*time|\bamrap\b/i.test(description)) score_type = "check";
    // Dos WODs en el mismo bloque → un solo WOD con dos clasificaciones
    let two: Pick<ParsedPart, "score_name" | "score2_type" | "score2_name" | "note"> = {};
    const pieces = score_type && score_type !== "check" && !isQuality ? scoredPieces(body) : [];
    if (pieces.length >= 2) {
      let [p1, p2] = pieces;
      // El segundo score siempre es numérico (más es mejor): si el For Time va segundo, pasa a ser el principal
      if (!AS_SCORE2[p2.type] && AS_SCORE2[p1.type]) [p1, p2] = [p2, p1];
      if (AS_SCORE2[p2.type]) {
        score_type = p1.type;
        // «WOD 1: …» / «WOD 2: …» para que el atleta sepa qué marca va en cada casilla
        const num = (p: Piece, n: number) => (/^(?:wod|parte?|part)\s*\d/i.test(p.label) ? p.label : `WOD ${n}: ${p.label}`).slice(0, 40);
        const n1 = pieces.indexOf(p1) + 1, n2 = pieces.indexOf(p2) + 1;
        two = { score_name: num(p1, n1), score2_type: AS_SCORE2[p2.type], score2_name: num(p2, n2) };
        if (pieces.length > 2) two.note = "Tiene más de dos WODs: solo van los dos primeros como clasificaciones.";
      } else {
        score_type = p1.type;
        two = { note: "Tiene dos WODs For Time: el segundo no puede ir como segundo score. Si quieres dos clasificaciones, cópialo como otra parte." };
      }
    }
    parts.push({
      ...two,
      key: `${i}-${b.date}-${part}`,
      include: true,
      wod_date: b.date,
      part,
      title,
      // El título se queda en el nombre del bloque («WOD»): lo que decía la cabecera («Every 2 min × 4 rounds (32')») va arriba del texto
      description: headDetail && !description.toLowerCase().includes(headDetail.toLowerCase()) ? `${headDetail}\n${description}`.trim() : description,
      score_type,
      time_cap: score_type === "for_time" ? guessTimeCap(description) : "",
      is_benchmark: false,
    });
  });
  return { parts, skipped };
}

/** Lunes de la semana de una fecha ISO. */
export function mondayOf(iso: string): string {
  const d = new Date(iso + "T12:00:00Z");
  const dow = (d.getUTCDay() + 6) % 7; // 0 = lunes
  return addDays(iso, -dow);
}
