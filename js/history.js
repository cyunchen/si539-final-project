// My History page: show a bar chart and a table for the last 7 or 14 days.

var rangeSelect = document.getElementById("range-select");
var chart = document.getElementById("history-chart");
var chartSummary = document.getElementById("chart-summary");
var tableBody = document.getElementById("history-entries");
var historyStatus = document.getElementById("history-status");
var entriesHeading = document.getElementById("entries-heading");

// Words to show in the table instead of the saved values.
var labels = {
  none: "None", some: "A little", lots: "A lot",
  poor: "Poor", okay: "Okay", good: "Good",
  low: "Low", medium: "Medium", high: "High",
  yes: "Yes", no: "No", "not-applicable": "Not applicable"
};

// Make a list of dates, from the oldest to today.
function getLastDays(numberOfDays) {
  var dates = [];

  for (var i = numberOfDays - 1; i >= 0; i--) {
    var day = new Date();
    day.setDate(day.getDate() - i);
    dates.push(formatDateValue(day));
  }

  return dates;
}

// Short date for the chart, like "Mon 7".
function shortDate(dateValue) {
  var day = toDateObject(dateValue);
  var weekday = day.toLocaleDateString("en-US", { weekday: "short" });
  return weekday + " " + day.getDate();
}

// Longer date for the table, like "Mon, Dec 7".
function tableDate(dateValue) {
  return toDateObject(dateValue).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric"
  });
}

// Draw one bar for each day. A day with no entry has no bar.
function drawChart(dates) {
  chart.innerHTML = "";
  var count = 0;
  var total = 0;

  for (var i = 0; i < dates.length; i++) {
    var entry = findEntry(dates[i]);

    var column = document.createElement("div");
    column.className = "chart-column";

    var value = document.createElement("span");
    var bar = document.createElement("div");
    bar.className = "chart-bar";

    if (entry !== null) {
      value.textContent = entry.tremor;
      bar.style.height = (entry.tremor * 30) + "px";
      count++;
      total += entry.tremor;
    } else {
      value.textContent = " ";
      bar.style.height = "0px";
    }

    var label = document.createElement("span");
    label.className = "chart-label";
    label.textContent = shortDate(dates[i]);

    column.appendChild(value);
    column.appendChild(bar);
    column.appendChild(label);
    chart.appendChild(column);
  }

  // A one-sentence summary for everyone, including screen reader users.
  if (count === 0) {
    chartSummary.textContent = "No entries in this date range yet.";
  } else {
    var average = (total / count).toFixed(1);
    chartSummary.textContent = "You logged " + count + " of the last " + dates.length +
      " days. Your average tremor level was " + average + " out of 5.";
  }
}

// Fill the table with one row per saved entry, newest first.
function drawTable(dates) {
  tableBody.innerHTML = "";

  for (var i = dates.length - 1; i >= 0; i--) {
    var entry = findEntry(dates[i]);

    if (entry === null) {
      continue;
    }

    var row = document.createElement("tr");
    addCell(row, tableDate(entry.date));
    addCell(row, entry.tremor + " of 5");
    addCell(row, labels[entry.caffeine]);
    addCell(row, labels[entry.sleep]);
    addCell(row, labels[entry.stress]);
    addCell(row, labels[entry.medication]);
    addCell(row, entry.notes === "" ? "None" : entry.notes);

    var buttonCell = document.createElement("td");
    var deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", "Delete " + tableDate(entry.date));
    deleteButton.setAttribute("data-date", entry.date);
    deleteButton.addEventListener("click", handleDelete);
    buttonCell.appendChild(deleteButton);
    row.appendChild(buttonCell);

    tableBody.appendChild(row);
  }

  if (tableBody.children.length === 0) {
    tableBody.innerHTML = '<tr><td colspan="8">No entries in this date range yet. <a href="index.html">Log today</a></td></tr>';
  }
}

function addCell(row, text) {
  var cell = document.createElement("td");
  cell.textContent = text;
  row.appendChild(cell);
}

// Ask before deleting, then redraw the page.
function handleDelete(event) {
  var date = event.target.getAttribute("data-date");

  if (confirm("Delete the entry for " + tableDate(date) + "? This can't be undone.")) {
    deleteEntry(date);
    showHistory();
    historyStatus.textContent = "Deleted the entry for " + tableDate(date) + ".";
    // The button is gone now, so move focus to the table heading.
    entriesHeading.focus();
  }
}

function showHistory() {
  var dates = getLastDays(Number(rangeSelect.value));
  drawChart(dates);
  drawTable(dates);
}

rangeSelect.addEventListener("change", function () {
  historyStatus.textContent = "";
  showHistory();
});

showHistory();
