// Functions for saving and reading entries in localStorage.
// Each entry looks like:
// { date: "2026-12-09", tremor: 3, caffeine: "some", sleep: "okay",
//   stress: "medium", medication: "yes", notes: "" }

var STORAGE_KEY = "steadyLog.entries";

// Get all saved entries. Returns an empty list if nothing is saved.
function getEntries() {
  var savedText = localStorage.getItem(STORAGE_KEY);

  if (savedText === null) {
    return [];
  }

  try {
    return JSON.parse(savedText);
  } catch (error) {
    // The saved text was broken, so start with an empty list.
    return [];
  }
}

// Save the whole list of entries.
function saveEntries(entries) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

// Find the entry for one date. Returns null if there is no entry.
function findEntry(date) {
  var entries = getEntries();

  for (var i = 0; i < entries.length; i++) {
    if (entries[i].date === date) {
      return entries[i];
    }
  }

  return null;
}

// Add a new entry, or replace the entry that has the same date.
function saveEntry(newEntry) {
  var entries = getEntries();
  var replaced = false;

  for (var i = 0; i < entries.length; i++) {
    if (entries[i].date === newEntry.date) {
      entries[i] = newEntry;
      replaced = true;
    }
  }

  if (!replaced) {
    entries.push(newEntry);
  }

  saveEntries(entries);
}

// Remove the entry for one date.
function deleteEntry(date) {
  var entries = getEntries();
  var remaining = [];

  for (var i = 0; i < entries.length; i++) {
    if (entries[i].date !== date) {
      remaining.push(entries[i]);
    }
  }

  saveEntries(remaining);
}

// Today's date as "YYYY-MM-DD" in the user's own time zone.
function getTodayDate() {
  return formatDateValue(new Date());
}

// Turn a Date object into "YYYY-MM-DD".
function formatDateValue(dateObject) {
  var year = dateObject.getFullYear();
  var month = String(dateObject.getMonth() + 1).padStart(2, "0");
  var day = String(dateObject.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// Turn "YYYY-MM-DD" into a Date object (local time, not UTC).
function toDateObject(dateValue) {
  var parts = dateValue.split("-");
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}
