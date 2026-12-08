// Keep the storage key in one place for every page that uses entries.
var STORAGE_KEY = "steadyLog.entries";

// Read the saved text and report whether browser storage could be read.
function readStorageData() {
  var savedText;

  try {
    savedText = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    return { entries: [], available: false };
  }

  if (savedText === null) {
    return { entries: [], available: true };
  }

  try {
    var savedEntries = JSON.parse(savedText);

    if (!Array.isArray(savedEntries)) {
      return { entries: [], available: true };
    }

    return { entries: savedEntries, available: true };
  } catch (error) {
    return { entries: [], available: true };
  }
}

// Return today's date in the user's local time zone.
function getTodayDate() {
  var today = new Date();
  var year = today.getFullYear();
  var month = String(today.getMonth() + 1).padStart(2, "0");
  var day = String(today.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// Sort entries from the newest date to the oldest date.
function sortEntries(entries) {
  entries.sort(function (firstEntry, secondEntry) {
    var firstDate = firstEntry && firstEntry.date ? firstEntry.date : "";
    var secondDate = secondEntry && secondEntry.date ? secondEntry.date : "";

    if (firstDate < secondDate) {
      return 1;
    }

    if (firstDate > secondDate) {
      return -1;
    }

    return 0;
  });

  return entries;
}

// Return all entries, or an empty array when storage data is missing or broken.
function getEntries() {
  var storageData = readStorageData();
  return sortEntries(storageData.entries);
}

// Find and return one entry for a date, or null when there is no match.
function getEntryByDate(date) {
  var entries = getEntries();

  for (var index = 0; index < entries.length; index += 1) {
    if (entries[index] && entries[index].date === date) {
      return entries[index];
    }
  }

  return null;
}

// Check that an entry uses the fields and choices in the project data model.
function isValidEntry(entry) {
  var validCaffeine = ["none", "some", "lots"];
  var validSleep = ["poor", "okay", "good"];
  var validStress = ["low", "medium", "high"];
  var validMedication = ["yes", "no", "not-applicable"];

  if (!entry || typeof entry.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) {
    return false;
  }

  if (typeof entry.tremor !== "number" || entry.tremor < 1 || entry.tremor > 5 || entry.tremor % 1 !== 0) {
    return false;
  }

  if (validCaffeine.indexOf(entry.caffeine) === -1) {
    return false;
  }

  if (validSleep.indexOf(entry.sleep) === -1) {
    return false;
  }

  if (validStress.indexOf(entry.stress) === -1) {
    return false;
  }

  if (validMedication.indexOf(entry.medication) === -1) {
    return false;
  }

  return typeof entry.notes === "string";
}

// Replace an entry for the same date or add a new date, then sort and save.
function saveEntry(entry) {
  if (!isValidEntry(entry)) {
    return false;
  }

  var storageData = readStorageData();

  if (!storageData.available) {
    return false;
  }

  var updatedEntries = [];
  var foundDate = false;

  for (var index = 0; index < storageData.entries.length; index += 1) {
    var savedEntry = storageData.entries[index];

    if (savedEntry && savedEntry.date === entry.date) {
      if (!foundDate) {
        updatedEntries.push(entry);
        foundDate = true;
      }
    } else {
      updatedEntries.push(savedEntry);
    }
  }

  if (!foundDate) {
    updatedEntries.push(entry);
  }

  sortEntries(updatedEntries);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedEntries));
    return true;
  } catch (error) {
    return false;
  }
}

// Remove entries for one date and return whether storage could be updated.
function deleteEntry(date) {
  var storageData = readStorageData();

  if (!storageData.available) {
    return false;
  }

  var remainingEntries = [];

  for (var index = 0; index < storageData.entries.length; index += 1) {
    var savedEntry = storageData.entries[index];

    if (!savedEntry || savedEntry.date !== date) {
      remainingEntries.push(savedEntry);
    }
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(remainingEntries));
    return true;
  } catch (error) {
    return false;
  }
}

// Remove all saved entries after the page has confirmed the action.
function clearAllEntries() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    return false;
  }
}

// Check whether saved entries can be read in this browser.
function isStorageAvailable() {
  return readStorageData().available;
}
