import { reserveDelay, litres } from "./reserve.js";
import { stress, scenario, encode, decode } from "./plan.js";
import { settings, columns, example, calculate } from "./engine.js";
const find = (s) => document.querySelector(s);
const entries = find("#entries"),
  result = find("#result"),
  error = find("[role=alert]"),
  print = find("#print");
function element(tag, text = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function field([label, precision], value = "") {
  const container = element("label", label),
    input = element("input");
  if (precision === "time") input.type = "time";
  else if (precision === "label") {
    input.maxLength = 45;
    input.placeholder = "Optional";
    input.spellcheck = false;
  } else {
    input.inputMode = precision === "0" ? "numeric" : "decimal";
    input.placeholder = precision === "0" ? "0" : "0.00";
  }
  if (precision !== "label") {
    input.required = true;
    input.maxLength = 30;
  }
  input.value = value;
  container.append(input);
  return container;
}
function dirty() {
  Array.from(entries.children).forEach((row, i) => {
    row.querySelector("legend").textContent = "Row " + (i + 1);
    row
      .querySelector("button")
      .setAttribute("aria-label", "Remove row " + (i + 1));
  });
  result.textContent =
    "Enter your details and select Calculate, or try the example.";
  error.textContent = "";
  print.hidden = true;
  find("#save").hidden = true;
  find("#pin").hidden = true;
  find("#reserveControls").hidden = true;
  find("#add").disabled = entries.childElementCount >= 50;
}
function add(values = [], title = "") {
  if (entries.childElementCount >= 50) return;
  const row = element("fieldset"),
    remove = element("button", "Remove");
  remove.type = "button";
  remove.onclick = () => {
    const next = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    if (!entries.childElementCount) add();
    (next || entries.firstElementChild).querySelector("input").focus();
    dirty();
  };
  row.append(
    element("legend"),
    field(["Label", "label"], title),
    ...columns.map((col, i) => field(col, values[i])),
    remove,
  );
  entries.append(row);
  dirty();
}
function reset(data = [[], [[]], []]) {
  const [options, values, names] = data;
  find("#settings").replaceChildren(
    ...settings.map((v, i) => field(v, options[i])),
  );
  entries.replaceChildren();
  values.forEach((v, i) => add(v, names[i]));
}
function read(node) {
  return Array.from(node.querySelectorAll("input"), (i) => i.value);
}
function show() {
  dirty();
  try {
    const rows = Array.from(entries.children, read);
    const [value, label, items, summary] = calculate(
      read(find("#settings")),
      rows.map((r) => r.slice(1)),
    );
    result.replaceChildren(element("small", label), element("strong", value));
    if (summary) result.append(element("p", summary));
    items.forEach(([status, note, amount], i) => {
      const line = element("section");
      line.append(
        element("b", rows[i][0].trim() || "Row " + (i + 1)),
        element("div", status + " · " + amount),
        element("small", note),
      );
      result.append(line);
    });
    const alternative = element("section");
    alternative.id = "scenario";
    alternative.append(element("b", "What if?"), element("p", scenario));
    try {
      const [total, metric, changes, detail] = stress(read(find("#settings")), rows.map(r => r.slice(1)));
      alternative.append(element("div", metric + " · " + total));
      if (detail) alternative.append(element("small", detail));
      const breakdown = element("details");
      breakdown.append(element("summary", "Scenario breakdown"));
      changes.forEach(([state, note, amount], i) => {
        const name = rows[i][0].trim() || "Row " + (i + 1);
        breakdown.append(element("p", [name, state, note, amount].join(" · ")));
      });
      alternative.append(breakdown);
    } catch (e) {
      alternative.append(element("small", "Scenario outside limits. " + e.message));
    }
    result.append(alternative);
    const current = describeInputs();
    current.id = "currentInputs";
    result.prepend(current);
    print.hidden = false;
    find("#save").hidden = false;
    find("#pin").hidden = false;
    setupReserve();
  } catch (e) {
    error.textContent = e.message;
    error.focus();
    result.textContent = "Check the highlighted message before continuing.";
  }
}
find("form").onsubmit = (e) => {
  e.preventDefault();
  show();
};
find("form").oninput = dirty;
find("#add").onclick = () => {
  add();
  entries.lastElementChild.querySelector("input").focus();
};
function replace(data) {
  if (
    (!find("#comparison").hidden ||
      [...find("form").querySelectorAll("input")].some((i) => i.value)) &&
    !confirm("Replace all entries and remove any pinned plan?")
  )
    return false;
  clearPinned();
  reset(data);
  return true;
}
find("#sample").onclick = () => {
  if (replace(example)) show();
};
find("#clear").onclick = () => replace();
print.onclick = () => window.print();
reset();

function clearPinned() {
  find("#comparison").hidden = true;
  find("#snapshot").replaceChildren();
  find("#pin").textContent = "Pin for comparison";
}
function describeInputs() {
  const settingsText = read(find("#settings"))
    .map((v, i) => settings[i][0] + " = " + v)
    .join(" · ");
  const inputs = Array.from(entries.children, (row, i) => {
    const [name, ...values] = read(row);
    return element(
      "li",
      (name || "Row " + (i + 1)) +
        " — " +
        values.map((v, j) => columns[j][0] + " = " + v).join(", "),
    );
  });
  const list = element("ol");
  list.append(...inputs);
  const inputsBlock = element("div");
  inputsBlock.append(element("p", settingsText), list);
  return inputsBlock;
}
find("#pin").onclick = () => {
  find("#snapshot").replaceChildren(
    ...Array.from(result.children, (node) => {
      const copy = node.cloneNode(true);
      copy.removeAttribute("id");
      return copy;
    }),
  );
  find("#comparison").hidden = false;
  find("#pin").textContent = "Replace pinned plan";
};
find("#unpin").onclick = clearPinned;

find("#boot").remove();

find("#save").onclick = () => {
  const rows = Array.from(entries.children, read);
  const data = encode(read(find("#settings")), rows.map(r => r.slice(1)), rows.map(r => r[0]));
  const link = element("a");
  link.download = "water-reserve-planner.json";
  link.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
const picker = find("#file");
find("#open").onclick = () => picker.click();
picker.onchange = async () => {
  const file = picker.files[0];
  picker.value = "";
  if (!file) return;
  try {
    if (file.size > 65536) throw Error("Choose a file under 64 KiB.");
    const data = decode(await file.text());
    if (replace(data)) show();
  } catch (e) {
    error.textContent = e instanceof SyntaxError ? "Invalid JSON plan." : e.message;
    error.focus();
  }
};

function clearReserve() {
  find("#reserveReport")?.remove();
  find("#reserveMessage").textContent="";
}
function setupReserve() {
  find("#protectedAmount").value="0";
  find("#extraDelay").value="1";
  clearReserve();
  find("#reserveControls").hidden=false;
}
find("#protectedAmount").oninput=clearReserve;
find("#extraDelay").oninput=clearReserve;
find("#calculateReserve").onclick=()=>{
  clearReserve();
  try {
    const r=reserveDelay(read(find("#settings")),
      Array.from(entries.children,row=>read(row).slice(1)),
      find("#protectedAmount").value,find("#extraDelay").value);
    const report=element("section");
    report.id="reserveReport";
    const summary=r.additionalWater
      ? litres(r.additionalWater) + " L planned shortfall before delayed refill"
      : litres(r.delayedBalance) + " L planned usable water left at delayed refill";
    const scheduled= r.scheduledBalance<0
      ? litres(-r.scheduledBalance) + " L short"
      : litres(r.scheduledBalance) + " L remaining";
    report.append(element("b",summary),
      element("p","Protected amount excluded from planned use: " + litres(r.protectedAmount) + " L"),
      element("p",litres(r.usable) + " L available for planned use · " + r.fullDays + " complete days"),
      element("p","At original day " + r.days + ": " + scheduled + " · Delayed refill day " + r.delayedDays),
      element("p",r.firstUncoveredDay===null ? "No planned gap under these inputs." : "First day not fully covered: day " + r.firstUncoveredDay),
      element("small","The protected amount is not used in this calculation. This is a scenario based solely on entered quantities, not safety, water quality or actual delivery information."));
    result.append(report);
    find("#reserveMessage").textContent=summary;
  } catch(e) {
    find("#reserveMessage").textContent=e.message;
  }
};
