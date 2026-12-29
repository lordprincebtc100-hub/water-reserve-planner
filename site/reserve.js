import { calculate } from "./engine.js";

const hundredths = (value, max, label) => {
  const text = String(value).trim();
  if (text.length > 30 || !/^\d+(?:\.\d{1,2})?$/.test(text) || Number(text) > max)
    throw Error(label + " must be 0 to " + max + " with up to two decimals.");
  const [whole, fraction = ""] = text.split(".");
  return Number(whole)*100 + Number(fraction.padEnd(2,"0"));
};
export const litres = n => (n/100).toLocaleString("en-US", {
  minimumFractionDigits:2, maximumFractionDigits:2,
});

/** Assess a user-specified delay while leaving a selected protected amount
 * untouched. This is arithmetic only: no water quality or safe-use assumptions.
 */
export function reserveDelay(options, rows, reserve, delay) {
  calculate(options, rows);
  const entered = hundredths(options[0],10000000,"Entered water");
  const protectedAmount = hundredths(reserve,10000000,"Protected reserve");
  if (protectedAmount > entered) throw Error("Protected reserve cannot exceed the entered water.");
  const extra = String(delay).trim();
  if (!/^\d{1,3}$/.test(extra) || Number(extra)>365)
    throw Error("Delay must be a whole number from 0 to 365 days.");
  const days = Number(options[1]);
  const delayedDays = days + Number(extra);
  const daily = rows.reduce((sum,[amount])=>sum+hundredths(amount,1000000,"Daily use"),0);
  const usable=entered-protectedAmount;
  const scheduledBalance=usable-daily*days;
  const delayedBalance=usable-daily*delayedDays;
  return {
    protectedAmount, usable, daily, days, delayedDays,
    scheduledBalance, delayedBalance,
    additionalWater:Math.max(0,-delayedBalance),
    fullDays:Math.floor(usable/daily),
    firstUncoveredDay:delayedBalance<0 ? Math.floor(usable/daily)+1 : null,
  };
}
