const DECIMAL_PATTERN = /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;

/**
 * Interpreta texto numérico ingresado con punto o coma decimal.
 * Un campo vacío se considera válido con valor null.
 */
export function parseDecimal(raw) {
  const trimmed = String(raw).trim();
  if (trimmed === "") {
    return { validText: true, number: null };
  }
  if (!DECIMAL_PATTERN.test(trimmed)) {
    return { validText: false, number: null };
  }
  const number = Number(trimmed.replace(",", "."));
  return Number.isFinite(number)
    ? { validText: true, number }
    : { validText: false, number: null };
}
