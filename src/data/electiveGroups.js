export const ALL_ELECTIVE_GROUPS = "todos";

export const ELECTIVE_GROUPS = [
  { value: ALL_ELECTIVE_GROUPS, label: "Todos" },
  { value: "eh1", label: "EH1", fullLabel: "Electivos de humanidades 1" },
  { value: "eh2", label: "EH2", fullLabel: "Electivos de humanidades 2" },
  { value: "religion", label: "Religión", fullLabel: "Electivos de religión" },
];

// Códigos verificados de los CSV de electivos del Plan 2026 (malla antigua).
const codesByGroup = {
  eh1: [
    "1EGC01",
    "1EGC02",
    "1HIS02",
    "1HIS03",
    "1HUM02",
    "1PSI02",
    "1PSI03",
    "1HUM03",
  ],
  eh2: [
    "1EGC03",
    "1EGC04",
    "1ANT01",
    "1ARQ11",
    "1LIT16",
    "1PSI04",
    "1SOC01",
    "CCO103",
    "1HUM04",
  ],
  religion: [
    "1CDR01",
    "CDR121",
    "1TEO04",
    "1TEO02",
    "CDR123",
    "1TEO03",
    "1TEO01",
    "TEO111",
  ],
};

const groupByCode = new Map(
  Object.entries(codesByGroup).flatMap(([group, codes]) =>
    codes.map(code => [code, group])
  )
);

/** Devuelve "eh1", "eh2", "religion" o null si el código no pertenece a un grupo. */
export function electiveGroupOf(code) {
  return groupByCode.get(code) ?? null;
}
