// Wait-time estimate tests: the plain-code maths (lib/wait-math.ts) and the family sentence
// (waitText in lib/label.ts). No database, no AI.
// Run: node --test tests/          (Node 22.6+ runs the .ts files directly)

import { test } from "node:test";
import assert from "node:assert/strict";
import { estimateWait } from "../lib/wait-math.ts";
import { waitText } from "../lib/label.ts";

// Made-up assumption for the tests (the real ones live in the wait_assumptions table): 3 h to 10 h.
const ICU = { min_minutes: 180, max_minutes: 600 };

test("no estimate when the patient is not waiting for a bed", () => {
  for (const status of ["being_treated", "bed_assigned", "transferring", "discharged", null]) {
    assert.equal(estimateWait(status, "icu", 30, ICU, 0), null, String(status));
  }
});

test("no estimate when data is missing (bed type, minutes, assumption, queue)", () => {
  assert.equal(estimateWait("waiting_bed", null, 30, ICU, 0), null);
  assert.equal(estimateWait("waiting_bed", "icu", null, ICU, 0), null);
  assert.equal(estimateWait("waiting_bed", "icu", 30, null, 0), null);
  assert.equal(estimateWait("waiting_bed", "icu", 30, ICU, null), null);
});

test("just started waiting: the full assumed range", () => {
  assert.deepEqual(estimateWait("waiting_bed", "icu", 0, ICU, 2), {
    kind: "range", minLeft: 180, maxLeft: 600, patientsAhead: 2, bedType: "icu",
  });
});

test("partway: what is left of the range", () => {
  const w = estimateWait("waiting_bed", "icu", 120, ICU, 0);
  assert.equal(w.kind, "range");
  assert.equal(w.minLeft, 60);
  assert.equal(w.maxLeft, 480);
});

test("past the minimum: the low end is 0, never negative", () => {
  const w = estimateWait("waiting_bed", "icu", 300, ICU, 0);
  assert.equal(w.minLeft, 0);
  assert.equal(w.maxLeft, 300);
});

test("one minute before the cut-off still gives a range", () => {
  const w = estimateWait("waiting_bed", "icu", 539, ICU, 0);
  assert.equal(w.kind, "range");
  assert.equal(w.maxLeft, 61);
});

test("within an hour of the maximum, or past it: 'longer than usual', never a small number", () => {
  for (const minutes of [540, 599, 600, 700, 5000]) {
    assert.deepEqual(estimateWait("waiting_bed", "icu", minutes, ICU, 4), {
      kind: "longer_than_usual", patientsAhead: 4, bedType: "icu",
    }, `${minutes} min`);
  }
});

test("fractional minutes from the database are rounded", () => {
  const w = estimateWait("waiting_bed", "icu", 100.4, ICU, 0);
  assert.equal(w.minLeft, 80);
  assert.equal(w.maxLeft, 500);
});

test("for every minute from 0 to 1000: never a negative number, never under an hour left", () => {
  for (let m = 0; m <= 1000; m++) {
    const w = estimateWait("waiting_bed", "icu", m, ICU, 0);
    if (w.kind === "range") {
      assert.ok(w.minLeft >= 0, `minLeft at ${m}`);
      assert.ok(w.maxLeft > 60, `maxLeft at ${m}`);
      assert.ok(w.minLeft <= w.maxLeft, `order at ${m}`);
    }
  }
});

test("family sentence, English range", () => {
  const w = estimateWait("waiting_bed", "icu", 120, ICU, 0);
  assert.equal(
    waitText(w, "en"),
    "About 1 h to 8 h more (estimate based on assumptions, not measured). No one else has been waiting longer for an ICU bed.",
  );
});

test("family sentence, Indonesian range", () => {
  const w = estimateWait("waiting_bed", "icu", 120, ICU, 3);
  assert.equal(
    waitText(w, "id"),
    "Sekitar 1 jam sampai 8 jam lagi (perkiraan berdasarkan asumsi, bukan hasil pengukuran). 3 pasien lain sudah menunggu tempat tidur ICU lebih lama.",
  );
});

test("family sentence when the low end is 0 says 'Up to', with no 0 h", () => {
  const text = waitText(estimateWait("waiting_bed", "icu", 300, ICU, 1), "en");
  assert.ok(text.startsWith("Up to 5 h more"), text);
  assert.ok(text.includes("1 other patient has been waiting longer"), text);
});

test("family sentence for a long wait asks the staff and gives no number", () => {
  const en = waitText(estimateWait("waiting_bed", "icu", 590, ICU, 2), "en");
  const id = waitText(estimateWait("waiting_bed", "icu", 590, ICU, 2), "id");
  assert.ok(en.includes("so there is no estimate; please ask the staff"), en);
  assert.ok(!/Up to|About/.test(en), en);
  assert.ok(id.includes("silakan tanyakan ke petugas"), id);
  assert.ok(en.includes("2 other patients have been waiting longer"), en);
});

test("family sentence uses 'a ward bed' and 'an HCU bed'", () => {
  const ward = { min_minutes: 60, max_minutes: 240 };
  assert.ok(waitText(estimateWait("waiting_bed", "ward", 0, ward, 0), "en").includes("for a ward bed"));
  assert.ok(waitText(estimateWait("waiting_bed", "hcu", 0, ICU, 0), "en").includes("for an HCU bed"));
});

test("no estimate means no sentence (the page shows 'No estimate available')", () => {
  assert.equal(waitText(null, "en"), null);
  assert.equal(waitText(estimateWait("being_treated", null, null, null, null), "id"), null);
});
