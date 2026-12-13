// The public overview uses aggregate counts. A status describes support for
// one claim and never serves as a proxy for a physical measurement.
import { mountShell } from "../core/shell.js";
import { h, $, clear } from "../core/dom.js";
import { lab } from "../core/data.js";
import { s, arc } from "./svg.js";

const labels = {
  supported_within_limits: ["supported within stated limits", "The evidence backs only the specific claim as written."],
  open: ["unresolved", "A question remains open or evidence is missing."],
  contradicted: ["contradicted", "Evidence conflicts with the claim or a requirement."],
  superseded: ["superseded", "A newer claim has replaced this one."],
};

// A missing count must never look like zero measurements.
function hasSummary(record) {
  const c = record?.counts;
  if (!c?.claim_status || !record.vocabulary?.claim_statuses || !Array.isArray(record.claims)) return false;
  const statuses = Object.values(c.claim_status);
  return [c.claims, c.accepted_physical_measurements, c.artifacts, c.predictions_not_measured,
    c.predictions_total, c.discrepancies_open, c.discrepancies_total, ...statuses]
    .every(value => Number.isSafeInteger(value) && value >= 0)
    && c.claims === record.claims.length
    && c.claims === statuses.reduce((total, count) => total + count, 0)
    && c.predictions_not_measured <= c.predictions_total
    && c.discrepancies_open <= c.discrepancies_total;
}

function statusRows(counts, vocabulary) {
  const totals = counts.claim_status;
  const keys = [...new Set([...Object.keys(labels), ...Object.keys(totals)])];
  return keys.filter(key => totals[key] > 0).map(key => {
    const [label, description] = labels[key] || vocabulary[key] || [key.replaceAll("_", " "), ""];
    return { key, count: totals[key], label, description };
  });
}

// One sector per claim. The adjacent list carries the same information in text.
function dial(total, rows) {
  const svg = s("svg", { viewBox: "0 0 260 260", "aria-hidden": "true" });
  for (const radius of [121, 104, 73, 65]) {
    svg.append(s("circle", { cx: 130, cy: 130, r: radius, class: "dial-rule" }));
  }
  for (let i = 0; i < 120; i++) {
    svg.append(s("path", {
      d: i % 5 ? "M130 16v3" : "M130 12v9",
      transform: `rotate(${3 * i} 130 130)`,
      class: i % 5 ? "dial-rule" : "dial-tick",
    }));
  }
  const step = 360 / Math.max(1, total);
  const gap = Math.min(2, step / 8);
  let angle = -90;
  for (const { key, count } of rows) {
    const group = s("g", { "data-status": key });
    for (let i = 0; i < count; i++, angle += step) {
      const a = angle + gap;
      const b = angle + step - gap;
      group.append(s("path", { d: arc(130, 130, 88, a, b), class: "dial-sector" }),
        s("path", { d: arc(130, 130, 99, a, b), class: "dial-edge" }));
    }
    svg.append(group);
  }
  return h("div", { class: "claim-dial stat" }, svg, h("b", {}, total), h("span", {}, total === 1 ? "claim" : "claims"));
}

function setupActions(text) {
  $(".obs-actions").hidden = false;
  const status = $("#copy-status");
  const field = $("#manual-copy");
  $("#copy-summary").addEventListener("click", async () => {
    status.textContent = "";
    try {
      await navigator.clipboard.writeText(text);
      field.hidden = true;
      status.textContent = "Summary copied.";
    } catch {
      status.textContent = "Select and copy the summary below.";
      field.value = text;
      field.hidden = false;
      field.focus();
      field.select();
    }
  });
  // Preserve the browser's normal full-page print command.
  $("#print-summary").addEventListener("click", () => {
    document.body.classList.add("print-summary");
    window.print();
  });
  window.addEventListener("afterprint", () => document.body.classList.remove("print-summary"));
}

function renderOverview({ counts: c, vocabulary }) {
  const rows = statusRows(c, vocabulary.claim_statuses);
  const measured = c.accepted_physical_measurements;
  const facts = [
    [measured, "accepted physical measurements"],
    [`${c.predictions_not_measured}/${c.predictions_total}`, "predictions not measured"],
    [`${c.discrepancies_open}/${c.discrepancies_total}`, "discrepancies open"],
    [c.artifacts, "files with recorded checksums"],
  ];
  const verdict = measured === 0
    ? "The record contains no accepted physical measurements. Physical performance remains unverified."
    : "The record includes physical measurements. Each applies only to what was measured under the conditions recorded.";
  $("#overview-verdict").textContent = verdict;
  clear($("#claim-overview"), dial(c.claims, rows),
    h("ul", { class: "status-key", "aria-label": "Claim status" },
      rows.map(({ key, count, label, description }) =>
        h("li", { class: "stat", "data-status": key },
          h("b", {}, count), h("span", {}, label), h("p", {}, description)))));
  const list = $("#record-facts");
  clear(list, facts.map(([value, label]) =>
    h("li", { class: "stat" }, h("b", {}, value), h("span", {}, label))));
  list.hidden = false;

  setupActions([
    `Project 33 · Evidence Observatory · ${c.claims} ${c.claims === 1 ? "claim" : "claims"}`,
    verdict,
    ...rows.map(row => `${row.count} ${row.label}`),
    ...facts.map(([value, label]) => `${value} ${label}`),
    new URL("observatory.html", location.href).href,
  ].join("\n"));
}

mountShell();
$("#record-state").textContent = "Loading the evidence summary…";
const record = await lab.evidence().catch(() => null);
if (hasSummary(record)) {
  renderOverview(record);
  // Keep the text summary usable even if the visualizations cannot start.
  try {
    await import("./main.js");
    // A section hidden during loading cannot receive the initial fragment jump.
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches("#main > section") && !window.scrollY) target.scrollIntoView();
  } catch (error) {
    console.error("Observatory details could not load", error);
    clear($(".obs-jump"), "Detailed views unavailable. ", h("a", { href: "observatory.html" }, "Reload page"));
  }
} else {
  clear($("#record-state"), "The evidence file is missing or incomplete. Counts are unavailable. ",
    h("a", { href: "observatory.html" }, "Try again"), " or ",
    h("a", { href: "https://github.com/topherchris420/33#current-status" }, "read the labels on GitHub"), ".");
}
