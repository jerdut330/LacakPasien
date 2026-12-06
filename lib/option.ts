export const STATUSES = [
  "registered",
  "in_triage",
  "waiting_doctor", "being_treated", 
  "waiting_results","waiting_bed", "bed_assigned", 
  "transferring", "moved_inpatient", "discharged", 
  "referred", "speak_to_staff"

];

export const LOCATIONS = [
  "waiting_area",
  "triage", "resus", "treatment", 
  "observation", "radiology_ct", "lab", "moving"
];

export const BED_TYPES = ["ward", "hcu", "icu"];

// These statuses MUST have a bed type (the database refuses them without one)
export const NEEDS_BED_TYPE = ["waiting_bed", "bed_assigned", "moved_inpatient"];
// Tap mode shows these first: what usually comes next after the current status.
export const LIKELY_NEXT: Record<string, string[]> = {
  registered: ["in_triage"],
  in_triage: ["waiting_doctor", "being_treated"],
  waiting_doctor: ["being_treated"],
  being_treated: ["waiting_results", "waiting_bed", "discharged"],
  waiting_results: ["being_treated", "waiting_bed", "discharged"],
  waiting_bed: ["bed_assigned"],
  bed_assigned: ["transferring"],
  transferring: ["moved_inpatient"],
  speak_to_staff: ["being_treated"],
};

// Staff screens show enum values as words in sentence case: "in_triage" -> "In triage".
// A few read better spelled out.
const STAFF_WORD: Record<string, string> = {
  waiting_doctor: "Waiting for doctor",
  waiting_results: "Waiting for results",
  waiting_bed: "Waiting for bed",
  moved_inpatient: "Moved to ward",
  radiology_ct: "Radiology / CT",
};
export const word = (value: string) => {
  if (STAFF_WORD[value]) return STAFF_WORD[value];
  const w = value.replaceAll("_", " ");
  return w.charAt(0).toUpperCase() + w.slice(1);
};

// Tap mode's "All statuses" groups, in the order an ER visit runs.
export const STATUS_GROUPS: { label: string; statuses: string[] }[] = [
  { label: "In the ER", statuses: ["registered", "in_triage", "waiting_doctor", "being_treated", "waiting_results", "speak_to_staff"] },
  { label: "Bed", statuses: ["waiting_bed", "bed_assigned", "transferring", "moved_inpatient"] },
  { label: "Leaving the ER", statuses: ["discharged", "referred"] },
];

// Cookie that remembers the nurse list's chosen tile (read on the server, written in the browser).
// Lives here, not in the "use client" filter file, because a server page can't import plain values from one.
export const FILTER_COOKIE = "nurse_filter";
