// Migración de calculations.py con asistencia de OpenAI Codex.
// Los casos de referencia provienen del oráculo T2 de CraestUp.
import Fraction from "fraction.js";

const gradedStatuses = new Set(["final", "projected", "pending", "free", "qualitative"]);

// Leer el decimal escrito evita aproximar 8.05 antes de comparar una meta.
function exact(number) {
  const [decimal, exponent] = String(number).split("e");
  const fraction = new Fraction(decimal);
  return exponent ? fraction.mul(new Fraction(10).pow(Number(exponent))) : fraction;
}

function isGrade(number) {
  return Number.isFinite(number) && number >= 0 && number <= 20;
}

function hasStatistics(course) {
  return isGrade(course.mean) && Number.isFinite(course.sd) && course.sd > 0;
}

function hasDocumentedScore(course) {
  return Number.isFinite(course.standardized)
    && typeof course.source === "string"
    && course.source.trim().length > 0;
}

function standardize(grade, mean, sd) {
  return exact(grade).sub(exact(mean)).div(exact(sd)).mul(10).add(50);
}

function scoreOf(course) {
  if (hasDocumentedScore(course)) return exact(course.standardized);
  if (!isGrade(course.grade) || !hasStatistics(course)) return null;
  return standardize(course.grade, course.mean, course.sd);
}

/** Devuelve E en la escala estandarizada, o null si faltan datos utilizables. */
export function standardizedGrade(course) {
  return scoreOf(course)?.valueOf() ?? null;
}

// Cada fila representa un intento. El simulador conserva las repitencias y
// pondera con los créditos del intento, aunque existan créditos reconocidos.
export function isValidHistory(history) {
  if (!history?.enabled) return true;
  return Number.isFinite(history.craest)
    && Number.isFinite(history.credits)
    && history.credits > 0;
}

function summarize(courses, history = null) {
  let subtotal = new Fraction(0);
  let knownCredits = new Fraction(0);
  let incomplete = false;
  let estimated = false;

  if (history?.enabled) {
    if (!isValidHistory(history)) {
      incomplete = true;
    } else {
      const historyCredits = exact(history.credits);
      knownCredits = knownCredits.add(historyCredits);
      subtotal = subtotal.add(exact(history.craest).mul(historyCredits));
      estimated = true;
    }
  }

  for (const course of courses) {
    const { credits, status = "final" } = course;
    if (status === "withdrawn" || status === "recognized") continue;
    if (!gradedStatuses.has(status)) {
      incomplete = true;
      continue;
    }

    const score = scoreOf(course);
    if (status === "qualitative" && score === null) continue;
    if (!Number.isFinite(credits) || credits < 0) {
      incomplete = true;
      continue;
    }
    if (credits === 0) continue;

    const weight = exact(credits);
    knownCredits = knownCredits.add(weight);
    if (score === null) {
      incomplete = true;
      continue;
    }

    subtotal = subtotal.add(weight.mul(score));
    if (status === "projected" || status === "free" || course.reference === true) {
      estimated = true;
    }
  }

  return { subtotal, knownCredits, incomplete, estimated };
}

/**
 * Recibe intentos con credits, grade, mean y sd numéricos. null indica ausencia.
 * Un intento pendiente conserva su peso conocido aunque falte su aporte.
 * El redondeo de presentación se aplica en la interfaz.
 */
export function craest(courses, history = null) {
  const { subtotal, knownCredits, incomplete, estimated } = summarize(courses, history);
  const totals = { subtotal: subtotal.valueOf(), knownCredits: knownCredits.valueOf() };
  if (incomplete) return { ...totals, status: "incompleto", value: null };
  if (knownCredits.equals(0)) return { ...totals, status: "sin_notas", value: null };

  return {
    ...totals,
    status: estimated ? "estimado" : "calculable",
    value: subtotal.div(knownCredits).valueOf(),
  };
}

// Subir un punto incrementa el numerador ponderado en 10 * créditos / sd.
function weightedGain(course) {
  return exact(course.credits).mul(10).div(exact(course.sd));
}

/**
 * Impacto de subir un punto completo manteniendo fijos los estadísticos.
 * totalCredits es el peso de todo el escenario, incluidos los cursos fijos.
 * Solo se consideran notas proyectadas editables con margen para el aumento.
 */
export function impactPerPoint(course, totalCredits) {
  if (course.status !== "projected" || hasDocumentedScore(course)) return null;
  if (!isGrade(course.grade) || course.grade > 19 || !hasStatistics(course)) return null;
  if (!Number.isFinite(course.credits) || course.credits <= 0) return null;
  if (!Number.isFinite(totalCredits) || totalCredits < course.credits) return null;
  return weightedGain(course).div(exact(totalCredits)).valueOf();
}

function exclusionReason(course) {
  if (course.status !== "projected") return "Curso con estado fijo (no proyectado)";
  if (hasDocumentedScore(course)) return "Usa nota estandarizada fija";
  if (!Number.isFinite(course.credits) || course.credits <= 0) return "Sin créditos válidos (> 0)";
  if (!isGrade(course.grade)) return "Falta nota válida (0 a 20)";
  if (course.grade > 19) return "Nota mayor a 19 (sin margen para +1 punto)";
  if (!Number.isFinite(course.sd) || course.sd <= 0) return "Desviación estándar (σ) debe ser mayor a 0";
  if (!isGrade(course.mean)) return "Falta promedio (μ) válido (0 a 20)";
  return "Datos insuficientes";
}

/**
 * Ordena los cursos proyectados de mayor a menor impacto por +1 punto.
 * Separa los cursos no elegibles en `excluded` con el motivo correspondiente.
 */
export function rankByImpact(courses, history = null) {
  if (!isValidHistory(history)) {
    return { entries: [], excluded: [], incomplete: true };
  }
  if (courses.length === 0) return { entries: [], excluded: [], incomplete: false };

  const summary = craest(courses, history);
  if (summary.status === "incompleto") {
    return { entries: [], excluded: [], incomplete: true };
  }

  const entries = [];
  const excluded = [];
  courses.forEach((course, index) => {
    const name = course.name?.trim() || `Curso ${index + 1}`;
    const impact = impactPerPoint(course, summary.knownCredits);
    if (impact !== null) {
      entries.push({ id: course.id ?? `course-${index}`, name, impact });
    } else {
      excluded.push({ id: course.id ?? `course-${index}`, name, reason: exclusionReason(course) });
    }
  });

  entries.sort((a, b) => b.impact - a.impact);
  return { entries, excluded, incomplete: false };
}

/**
 * Busca la menor nota entera de 0 a 20 que alcanza el CRAEst objetivo.
 * Todos los cursos con status "free" reciben la misma nota, incluso si ya
 * tenían una proyección. threshold conserva el umbral continuo sin recortarlo.
 */
export function minimumGrade(target, courses, history = null) {
  const unresolved = { status: "incompleto", threshold: null, grade: null };
  if (!Number.isFinite(target)) return unresolved;

  const fixed = summarize(courses.filter(course => course.status !== "free"), history);
  const free = courses.filter(course => course.status === "free");
  if (fixed.incomplete) return unresolved;

  if (free.length === 0) {
    if (fixed.knownCredits.equals(0)) return unresolved;
    const required = exact(target).mul(fixed.knownCredits);
    const reached = fixed.subtotal.compare(required) >= 0;
    return { status: reached ? "cumplida" : "inalcanzable", threshold: null, grade: null };
  }

  // Con nota común x, la suma ponderada es base + gain * x.
  let weight = fixed.knownCredits;
  let base = fixed.subtotal;
  let gain = new Fraction(0);
  for (const course of free) {
    if (!Number.isFinite(course.credits) || course.credits <= 0 || !hasStatistics(course)) {
      return unresolved;
    }
    const credits = exact(course.credits);
    weight = weight.add(credits);
    base = base.add(credits.mul(standardize(0, course.mean, course.sd)));
    gain = gain.add(weightedGain(course));
  }

  const required = exact(target).mul(weight);
  const threshold = required.sub(base).div(gain).valueOf();
  // Solo hay 21 candidatos. La primera igualdad o superación exacta basta.
  for (let grade = 0; grade <= 20; grade++) {
    if (base.add(gain.mul(grade)).compare(required) >= 0) {
      return { status: "alcanzable", threshold, grade };
    }
  }
  return { status: "inalcanzable", threshold, grade: null };
}
