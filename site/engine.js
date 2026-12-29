export const settings = [
  ["Usable water (L)", "2", 0, 10000000],
  ["Days until refill", "0", 1, 3650],
];
export const columns = [["Litres per day", "2", 0, 1000000]];
export const example = [
  [120, 4],
  [[18], [15]],
  ["Cooking", "Washing"],
];
const decimal = (n) =>
  (n / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const money = decimal;

// Parse fixed precision fields from text to avoid floating point input rounding.
function parse(value, [label, precision, min, max]) {
  if (typeof value !== "string" && typeof value !== "number")
    throw Error(label + " is required.");
  const text = String(value).trim();
  if (precision === "time") {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(text))
      throw Error("Enter an appointment time.");
    return Number(text.slice(0, 2)) * 60 + Number(text.slice(3));
  }
  const [whole, fraction = ""] = text.split(".");
  if (
    text.length > 30 ||
    !/^\d+(?:\.\d+)?$/.test(text) ||
    fraction.length > Number(precision) ||
    Number(text) < min ||
    Number(text) > max
  )
    throw Error(
      label +
        " must be " +
        min +
        " to " +
        max +
        " with up to " +
        precision +
        " decimal places.",
    );
  return Number(whole + fraction.padEnd(Number(precision), "0"));
}
export function calculate(inputs, entries) {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > 50)
    throw Error("Include 1 to 50 rows.");
  if (!Array.isArray(inputs) || inputs.length !== settings.length)
    throw Error("Check the plan settings.");
  const [goal, second] = settings.map((field, i) => parse(inputs[i], field));
  const rows = Array.from(entries, (row, i) => {
    if (!Array.isArray(row) || row.length !== columns.length)
      throw Error("Check fields in row " + (i + 1));
    try {
      return columns.map((field, j) => parse(row[j], field));
    } catch (e) {
      throw Error("Row " + (i + 1) + ": " + e.message);
    }
  });
  const daily = rows.reduce((s, [amount]) => s + amount, 0);
  if (!daily) throw Error("Enter at least one daily use above zero.");
  const remaining = goal - daily * second;
  return [
    decimal(Math.abs(remaining)) + " L",
    remaining < 0 ? "Shortfall before refill" : "Water left at refill",
    rows.map(([v]) => [
      "Planned use",
      decimal(v) + " L per day",
      decimal(v * second) + " L",
    ]),
    decimal(daily) +
      " L per day · " +
      Math.floor(goal / daily) +
      " complete days covered",
  ];
}
