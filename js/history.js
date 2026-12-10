// Find the History page elements this script updates.
var rangeFieldset = document.getElementById("history-range");
var chartSummary = document.getElementById("chart-summary");
var chartElement = document.getElementById("history-chart");
var chartLegend = document.getElementById("chart-legend");
var entriesBody = document.getElementById("history-entries");
var historyStatus = document.getElementById("history-status");
var undoButton = document.getElementById("undo-button");

// The chart is this many pixels tall when tremor level is 5.
var CHART_HEIGHT = 160;

// Remember the last deleted entry so the user can undo the delete.
var lastDeletedEntry = null;

// Friendly words for the saved values, used in the table.
var CAFFEINE_LABELS = { none: "None", some: "A little", lots: "A lot" };
var SLEEP_LABELS = { poor: "Poor", okay: "Okay", good: "Good" };
var STRESS_LABELS = { low: "Low", medium: "Medium", high: "High" };
var MEDICATION_LABELS = { yes: "Yes", no: "No", "not-applicable": "Not applicable" };

// Turn "YYYY-MM-DD" into a Date object in the user's local time zone.
function toLocalDate(dateString) {
  var parts = dateString.split("-");
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

// Turn a Date object back into "YYYY-MM-DD".
function toDateString(date) {
  var year = date.getFullYear();
  var month = String(date.getMonth() + 1).padStart(2, "0");
  var day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// Long date for the table and messages, like "Tuesday, December 8, 2026".
function formatLongDate(dateString) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  }).format(toLocalDate(dateString));
}

// Shorter date for the table, like "Tue, Dec 8".
function formatTableDate(dateString) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric"
  }).format(toLocalDate(dateString));
}

// Short weekday for the chart, like "Tue".
function formatWeekday(dateString) {
  return new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(toLocalDate(dateString));
}

// Read which range (7 or 14 days) is selected.
function getSelectedRange() {
  var checkedRadio = rangeFieldset.querySelector('input[name="range"]:checked');

  if (!checkedRadio) {
    return 7;
  }

  return Number(checkedRadio.value);
}

// Make a list of every date in the range, oldest first, ending today.
function getDatesInRange(numberOfDays) {
  var dates = [];
  var today = toLocalDate(getTodayDate());

  for (var daysAgo = numberOfDays - 1; daysAgo >= 0; daysAgo -= 1) {
    var day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysAgo);
    dates.push(toDateString(day));
  }

  return dates;
}

// Keep only the saved entries whose dates are inside the range.
function getEntriesInRange(dates) {
  var allEntries = getEntries();
  var entriesInRange = [];

  for (var index = 0; index < allEntries.length; index += 1) {
    // Skip broken data, and keep only dates inside the range.
    if (isValidEntry(allEntries[index]) && dates.indexOf(allEntries[index].date) !== -1) {
      entriesInRange.push(allEntries[index]);
    }
  }

  return entriesInRange;
}

// Find the entry for one date in a list, or null.
function findEntry(entries, date) {
  for (var index = 0; index < entries.length; index += 1) {
    if (entries[index].date === date) {
      return entries[index];
    }
  }

  return null;
}

// Write the one-sentence chart summary (this is what screen readers hear).
function showSummary(entries, numberOfDays) {
  if (entries.length === 0) {
    chartSummary.textContent = "No entries in the last " + numberOfDays + " days yet.";
    return;
  }

  var total = 0;
  var highestEntry = entries[0];

  for (var index = 0; index < entries.length; index += 1) {
    total += entries[index].tremor;

    if (entries[index].tremor > highestEntry.tremor) {
      highestEntry = entries[index];
    }
  }

  var average = (total / entries.length).toFixed(1);

  chartSummary.textContent =
    "You logged " + entries.length + " of the last " + numberOfDays + " days. " +
    "Average tremor level: " + average + " out of 5. " +
    "Highest: " + highestEntry.tremor + " on " + formatLongDate(highestEntry.date) + ".";
}

// Draw a simple bar for each day. Days without an entry show a flat dashed line and no number.
// Today's bar is brighter, and a dashed line shows the average.
function drawChart(dates, entries) {
  chartElement.textContent = "";
  var today = getTodayDate();

  for (var index = 0; index < dates.length; index += 1) {
    var date = dates[index];
    var entry = findEntry(entries, date);

    var column = document.createElement("div");
    column.className = "chart-column";

    if (date === today) {
      column.classList.add("chart-column-today");
    }

    var value = document.createElement("span");
    value.className = "chart-value";

    var bar = document.createElement("span");
    bar.className = "chart-bar";

    if (entry) {
      value.textContent = entry.tremor;
      bar.style.height = (entry.tremor / 5) * CHART_HEIGHT + "px";
    } else {
      value.textContent = "\u00a0";
      bar.classList.add("chart-bar-empty");
    }

    var label = document.createElement("span");
    label.className = "chart-label";

    if (date === today) {
      label.textContent = "Today";
    } else {
      label.textContent = formatWeekday(date) + " " + toLocalDate(date).getDate();
    }

    column.appendChild(value);
    column.appendChild(bar);
    column.appendChild(label);
    chartElement.appendChild(column);
  }

  drawAverageLine(entries);
}

// Draw a dashed line across the chart at the average tremor level.
function drawAverageLine(entries) {
  chartLegend.textContent = "";

  if (entries.length < 2) {
    return;
  }

  var total = 0;

  for (var index = 0; index < entries.length; index += 1) {
    total += entries[index].tremor;
  }

  var average = total / entries.length;

  // The top of a day label is the bottom of the bars, so measure from there.
  var firstLabel = chartElement.querySelector(".chart-label");
  var baseline = firstLabel.offsetTop;

  var line = document.createElement("div");
  line.className = "chart-average";
  line.style.top = baseline - (average / 5) * CHART_HEIGHT + "px";

  chartElement.appendChild(line);
  chartLegend.textContent = "";

  // A small key under the chart explains the dashed line and the bright bar.
  var averageKey = document.createElement("span");
  averageKey.className = "legend-item legend-average";
  averageKey.textContent = "Average " + average.toFixed(1);

  var todayKey = document.createElement("span");
  todayKey.className = "legend-item legend-today";
  todayKey.textContent = "Today";

  chartLegend.appendChild(averageKey);
  chartLegend.appendChild(todayKey);
}

// Make one table cell with plain text (textContent keeps notes safe).
function makeCell(text) {
  var cell = document.createElement("td");
  cell.textContent = text;
  return cell;
}

// Fill the table with entries (newest first), or show a friendly empty message.
function fillTable(entries, numberOfDays) {
  entriesBody.textContent = "";

  if (entries.length === 0) {
    var emptyRow = document.createElement("tr");
    var emptyCell = document.createElement("td");
    emptyCell.colSpan = 8;
    emptyCell.textContent = "No entries in the last " + numberOfDays + " days yet. ";

    var logLink = document.createElement("a");
    logLink.href = "index.html";
    logLink.textContent = "Log today's check-in";
    emptyCell.appendChild(logLink);

    // Offer sample data so people can see how the page works.
    var sampleText = document.createElement("p");
    sampleText.className = "sample-text";
    sampleText.textContent = "Want to see how this page looks with data first?";

    var sampleButton = document.createElement("button");
    sampleButton.type = "button";
    sampleButton.className = "secondary-button";
    sampleButton.textContent = "Add sample entries";
    sampleButton.addEventListener("click", addSampleEntries);

    emptyCell.appendChild(sampleText);
    emptyCell.appendChild(sampleButton);

    emptyRow.appendChild(emptyCell);
    entriesBody.appendChild(emptyRow);
    return;
  }

  for (var index = 0; index < entries.length; index += 1) {
    var entry = entries[index];
    var row = document.createElement("tr");

    // The date is a row header so screen readers announce it with each cell.
    var dateCell = document.createElement("th");
    dateCell.scope = "row";
    dateCell.textContent = formatTableDate(entry.date);
    row.appendChild(dateCell);

    row.appendChild(makeCell(entry.tremor + " of 5"));
    row.appendChild(makeCell(CAFFEINE_LABELS[entry.caffeine]));
    row.appendChild(makeCell(SLEEP_LABELS[entry.sleep]));
    row.appendChild(makeCell(STRESS_LABELS[entry.stress]));
    row.appendChild(makeCell(MEDICATION_LABELS[entry.medication]));
    row.appendChild(makeCell(entry.notes === "" ? "None" : entry.notes));

    var actionCell = document.createElement("td");
    actionCell.appendChild(makeDeleteButton(entry));
    row.appendChild(actionCell);

    entriesBody.appendChild(row);
  }
}

// Make the Delete button for one row. It asks to confirm before deleting.
function makeDeleteButton(entry) {
  var button = document.createElement("button");
  button.type = "button";
  button.className = "secondary-button";
  button.textContent = "Delete";
  button.setAttribute("aria-label", "Delete entry for " + formatLongDate(entry.date));
  button.setAttribute("data-date", entry.date);

  button.addEventListener("click", function () {
    showConfirm(button.parentElement, entry);
  });

  return button;
}

// Replace the Delete button with an inline "Are you sure?" choice.
function showConfirm(actionCell, entry) {
  actionCell.textContent = "";

  var question = document.createElement("p");
  question.className = "confirm-question";
  question.textContent = "Delete this entry?";

  var yesButton = document.createElement("button");
  yesButton.type = "button";
  yesButton.className = "danger-button";
  yesButton.textContent = "Yes, delete";
  yesButton.setAttribute("aria-label", "Yes, delete entry for " + formatLongDate(entry.date));

  var cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "secondary-button";
  cancelButton.textContent = "Cancel";

  yesButton.addEventListener("click", function () {
    removeEntry(entry);
  });

  cancelButton.addEventListener("click", function () {
    actionCell.textContent = "";
    var deleteButton = makeDeleteButton(entry);
    actionCell.appendChild(deleteButton);
    deleteButton.focus();
  });

  actionCell.appendChild(question);
  actionCell.appendChild(yesButton);
  actionCell.appendChild(cancelButton);

  // Focus starts on Cancel, the safe choice, so a shaky tap or Enter does not delete.
  cancelButton.focus();
}

// Delete the entry, redraw the page, and offer Undo.
function removeEntry(entry) {
  if (!deleteEntry(entry.date)) {
    showStatus("Error: This entry could not be deleted. Please try again.", true);
    return;
  }

  lastDeletedEntry = entry;
  renderHistory();
  showStatus("Deleted the entry for " + formatLongDate(entry.date) + ".", false);

  // Show Undo and move focus to it, since the row the user was on is gone.
  undoButton.hidden = false;
  undoButton.focus();
}

// Put the last deleted entry back.
function undoDelete() {
  if (!lastDeletedEntry) {
    return;
  }

  if (!saveEntry(lastDeletedEntry)) {
    showStatus("Error: The entry could not be restored.", true);
    return;
  }

  var restoredDate = lastDeletedEntry.date;
  lastDeletedEntry = null;
  undoButton.hidden = true;
  renderHistory();
  showStatus("Restored the entry for " + formatLongDate(restoredDate) + ".", false);

  // Move focus back to the restored row's Delete button.
  var restoredButton = entriesBody.querySelector('button[data-date="' + restoredDate + '"]');

  if (restoredButton) {
    restoredButton.focus();
  }
}

// Sample entries for the last 13 days (not today), so the chart and table can be seen.
// Each row is: days ago, tremor, caffeine, sleep, stress, medication.
// Two days are left out on purpose to show what a missed day looks like.
var SAMPLE_DAYS = [
  [13, 2, "none", "good", "low", "yes"],
  [12, 3, "some", "okay", "medium", "yes"],
  [11, 3, "some", "okay", "medium", "yes"],
  [10, 4, "lots", "poor", "high", "no"],
  [8, 2, "none", "good", "low", "yes"],
  [7, 2, "some", "good", "low", "yes"],
  [6, 3, "some", "okay", "medium", "yes"],
  [4, 5, "lots", "poor", "high", "no"],
  [3, 4, "lots", "poor", "high", "yes"],
  [2, 3, "some", "okay", "medium", "yes"],
  [1, 2, "none", "good", "low", "yes"]
];

// Add the sample entries, but never replace a real entry on the same date.
function addSampleEntries() {
  var today = toLocalDate(getTodayDate());
  var addedCount = 0;

  for (var index = 0; index < SAMPLE_DAYS.length; index += 1) {
    var row = SAMPLE_DAYS[index];
    var day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - row[0]);
    var date = toDateString(day);

    if (getEntryByDate(date) === null) {
      var saved = saveEntry({
        date: date,
        tremor: row[1],
        caffeine: row[2],
        sleep: row[3],
        stress: row[4],
        medication: row[5],
        notes: "Sample entry"
      });

      if (saved) {
        addedCount += 1;
      }
    }
  }

  // Show 14 days so all the sample entries are visible.
  rangeFieldset.querySelector('input[value="14"]').checked = true;
  renderHistory();
  showStatus("Added " + addedCount + " sample entries. To remove them, use Delete all entries in Settings.", false);

  // The button is gone now, so move focus to the chart summary.
  chartSummary.setAttribute("tabindex", "-1");
  chartSummary.focus();
}

// Show a status message (announced by the aria-live region).
function showStatus(message, isError) {
  historyStatus.textContent = message;

  if (isError) {
    historyStatus.classList.add("error-message");
  } else {
    historyStatus.classList.remove("error-message");
  }
}

// Redraw the summary, chart, and table for the selected range.
function renderHistory() {
  var numberOfDays = getSelectedRange();
  var dates = getDatesInRange(numberOfDays);
  var entries = getEntriesInRange(dates);

  showSummary(entries, numberOfDays);
  drawChart(dates, entries);
  fillTable(entries, numberOfDays);
}

// Redraw when the user picks 7 or 14 days.
rangeFieldset.addEventListener("change", function () {
  renderHistory();
});

undoButton.addEventListener("click", undoDelete);

// First draw when the page loads. Show an error if storage can't be read.
if (!isStorageAvailable()) {
  showStatus("Error: Saved entries can't be read in this browser, so history is not available.", true);
}

renderHistory();
