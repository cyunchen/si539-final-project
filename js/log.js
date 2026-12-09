// Find the Log Today form and the page elements it updates.
var entryForm = document.getElementById("daily-entry-form");
var entryDateElement = document.getElementById("entry-date-value");
var entryState = document.getElementById("entry-state");
var formError = document.getElementById("form-error");
var saveStatus = document.getElementById("save-status");
var notesField = document.getElementById("notes");
var radioGroups = ["tremor", "caffeine", "sleep", "stress", "medication"];
var dateInput = document.getElementById("date-input");
var saveButton = document.getElementById("save-button");
var answerCount = document.getElementById("answer-count");

// The date the form is showing. It starts as today and changes when the user picks a date.
var selectedDate = getTodayDate();

// Turn "YYYY-MM-DD" into words, like "Tuesday, December 8, 2026".
function formatFriendlyDate(dateString) {
  var dateParts = dateString.split("-");
  var localDate = new Date(
    Number(dateParts[0]),
    Number(dateParts[1]) - 1,
    Number(dateParts[2])
  );

  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  }).format(localDate);
}

// Move a "YYYY-MM-DD" date back or forward by a number of days.
function addDays(dateString, numberOfDays) {
  var dateParts = dateString.split("-");
  var day = new Date(
    Number(dateParts[0]),
    Number(dateParts[1]) - 1,
    Number(dateParts[2]) + numberOfDays
  );
  var month = String(day.getMonth() + 1).padStart(2, "0");
  var dayOfMonth = String(day.getDate()).padStart(2, "0");
  return day.getFullYear() + "-" + month + "-" + dayOfMonth;
}

// Words used in messages: "today's entry" or "the entry for Monday, December 7".
function entryName(dateString) {
  if (dateString === getTodayDate()) {
    return "today's entry";
  }

  return "the entry for " + formatFriendlyDate(dateString);
}

// Show the date in a friendly format and keep its machine-readable value.
function showEntryDate(dateString) {
  entryDateElement.setAttribute("datetime", dateString);
  entryDateElement.textContent = formatFriendlyDate(dateString);
}

// Find the selected value in one radio group.
function getSelectedValue(groupName) {
  var selectedRadio = entryForm.querySelector(
    'input[name="' + groupName + '"]:checked'
  );

  if (!selectedRadio) {
    return null;
  }

  return selectedRadio.value;
}

// Select the saved value when it matches one of the page's radio choices.
function selectSavedValue(groupName, savedValue) {
  var radios = entryForm.querySelectorAll('input[name="' + groupName + '"]');

  for (var index = 0; index < radios.length; index += 1) {
    if (String(radios[index].value) === String(savedValue)) {
      radios[index].checked = true;
      return;
    }
  }
}

// Update the entry state and mark storage errors clearly.
function showEntryState(message, isError) {
  entryState.textContent = message;

  if (isError) {
    entryState.classList.add("error-message");
  } else {
    entryState.classList.remove("error-message");
  }
}

// Update the save message. Errors get the error style; a success shows as a card.
function showSaveStatus(message, isError) {
  saveStatus.textContent = message;
  saveStatus.classList.remove("error-message");
  saveStatus.classList.remove("save-card");

  if (isError) {
    saveStatus.classList.add("error-message");
  } else if (message !== "") {
    saveStatus.classList.add("save-card");
  }
}

// Compare the saved tremor level with the 7 days before it, in plain words.
function compareWithLastWeek(entry) {
  var total = 0;
  var count = 0;

  for (var daysBefore = 1; daysBefore <= 7; daysBefore += 1) {
    var earlierEntry = getEntryByDate(addDays(entry.date, -daysBefore));

    if (earlierEntry) {
      total += earlierEntry.tremor;
      count += 1;
    }
  }

  if (count === 0) {
    return "This is your first entry in a week. Check in again tomorrow to start seeing patterns.";
  }

  var average = total / count;
  var difference = entry.tremor - average;
  var averageText = average.toFixed(1);
  var comparison;

  if (difference >= 1) {
    comparison = "higher than";
  } else if (difference >= 0.3) {
    comparison = "a little higher than";
  } else if (difference > -0.3) {
    comparison = "about the same as";
  } else if (difference > -1) {
    comparison = "a little lower than";
  } else {
    comparison = "lower than";
  }

  return "Tremor " + entry.tremor + " is " + comparison + " your average of " + averageText + " for the 7 days before.";
}

// Show the success card: what was saved, how it compares, and a link to History.
function showSaveCard(savedText, entry) {
  showSaveStatus("", false);
  saveStatus.classList.add("save-card");

  var title = document.createElement("strong");
  title.className = "save-card-title";
  title.textContent = savedText;

  var detail = document.createElement("span");
  detail.className = "save-card-detail";
  detail.textContent = compareWithLastWeek(entry);

  var link = document.createElement("a");
  link.href = "history.html";
  link.textContent = "See your history";

  saveStatus.appendChild(title);
  saveStatus.appendChild(detail);
  saveStatus.appendChild(link);
}

// Hide the old error and remove its description from every fieldset.
function clearFormError() {
  var fieldsets = entryForm.querySelectorAll("fieldset");

  for (var index = 0; index < fieldsets.length; index += 1) {
    fieldsets[index].removeAttribute("aria-describedby");
  }

  formError.textContent = "";
  formError.hidden = true;
}

// Read the missing question names from their visible legends.
function getMissingQuestions() {
  var missingQuestions = [];

  for (var index = 0; index < radioGroups.length; index += 1) {
    var groupName = radioGroups[index];

    if (getSelectedValue(groupName) === null) {
      var firstRadio = entryForm.querySelector('input[name="' + groupName + '"]');
      var fieldset = firstRadio.closest("fieldset");
      var legend = fieldset.querySelector("legend");

      missingQuestions.push({
        fieldset: fieldset,
        question: legend.textContent.trim()
      });
    }
  }

  return missingQuestions;
}

// Show one error that names every unanswered question and focus the first one.
function showMissingQuestionsError(missingQuestions) {
  var questionNames = [];

  for (var index = 0; index < missingQuestions.length; index += 1) {
    questionNames.push(missingQuestions[index].question);
  }

  var questionWord = missingQuestions.length === 1 ? "question" : "questions";
  formError.textContent =
    "Error: Please answer " +
    missingQuestions.length +
    " " +
    questionWord +
    ": " +
    questionNames.join(", ");
  formError.hidden = false;

  var firstMissingFieldset = missingQuestions[0].fieldset;
  firstMissingFieldset.setAttribute("aria-describedby", "form-error");
  firstMissingFieldset.focus();
}

// Uncheck every answer and empty the notes box.
function clearForm() {
  var radios = entryForm.querySelectorAll('input[type="radio"]');

  for (var index = 0; index < radios.length; index += 1) {
    radios[index].checked = false;
  }

  notesField.value = "";
  updateAnswerCount();
}

// Put the chosen date in the date box, and stop future dates from being picked.
function updateDateInput(dateString) {
  dateInput.value = dateString;
  dateInput.max = getTodayDate();
}

// Show how many of the five questions have an answer, next to the Save button.
function updateAnswerCount() {
  var answered = 0;

  for (var index = 0; index < radioGroups.length; index += 1) {
    if (getSelectedValue(radioGroups[index]) !== null) {
      answered += 1;
    }
  }

  answerCount.textContent = answered + " of " + radioGroups.length + " answered";

  if (answered === radioGroups.length) {
    answerCount.classList.add("answer-count-done");
  } else {
    answerCount.classList.remove("answer-count-done");
  }
}

// The Save button says "today's entry" only when the date is today.
function updateSaveButton(dateString) {
  if (dateString === getTodayDate()) {
    saveButton.textContent = "Save today’s entry";
  } else {
    saveButton.textContent = "Save this entry";
  }
}

// Show the chosen date and load that day's saved answers, if there are any.
function loadEntryForDate(dateString) {
  selectedDate = dateString;
  clearForm();
  clearFormError();
  showSaveStatus("", false);
  showEntryDate(dateString);
  updateDateInput(dateString);
  updateSaveButton(dateString);

  if (!isStorageAvailable()) {
    showEntryState("Error: Entries can’t be saved in this browser.", true);
    return;
  }

  var savedEntry = getEntryByDate(dateString);

  if (!savedEntry) {
    if (dateString === getTodayDate()) {
      showEntryState("No entry saved for today yet.", false);
    } else {
      showEntryState("No entry saved for this day yet.", false);
    }
    return;
  }

  selectSavedValue("tremor", savedEntry.tremor);
  selectSavedValue("caffeine", savedEntry.caffeine);
  selectSavedValue("sleep", savedEntry.sleep);
  selectSavedValue("stress", savedEntry.stress);
  selectSavedValue("medication", savedEntry.medication);

  if (typeof savedEntry.notes === "string") {
    notesField.value = savedEntry.notes;
  }

  updateAnswerCount();

  showEntryState(
    "You already saved this day. You can change the answers and save again.",
    false
  );
}

// Build an entry from the current radio choices and optional notes.
function makeEntry(dateString) {
  return {
    date: dateString,
    tremor: Number(getSelectedValue("tremor")),
    caffeine: getSelectedValue("caffeine"),
    sleep: getSelectedValue("sleep"),
    stress: getSelectedValue("stress"),
    medication: getSelectedValue("medication"),
    notes: notesField.value
  };
}

// Check answers, save the entry, and announce the result.
function handleFormSubmit(event) {
  event.preventDefault();
  clearFormError();
  showSaveStatus("", false);

  var missingQuestions = getMissingQuestions();

  if (missingQuestions.length > 0) {
    showMissingQuestionsError(missingQuestions);
    return;
  }

  var existingEntry = getEntryByDate(selectedDate);
  var isUpdate = existingEntry !== null;
  var entry = makeEntry(selectedDate);

  if (!saveEntry(entry)) {
    showSaveStatus(
      "Error: Your entry could not be saved. Your answers are still here — please try again.",
      true
    );
    return;
  }

  showEntryState(
    "You already saved this day. You can change the answers and save again.",
    false
  );

  if (isUpdate) {
    showSaveCard("Updated " + entryName(selectedDate) + ".", entry);
  } else {
    showSaveCard("Saved " + entryName(selectedDate) + ".", entry);
  }
}

// Clear the form error whenever a radio choice changes or receives input.
function handleRadioChange(event) {
  updateAnswerCount();

  if (event.target.type === "radio") {
    clearFormError();
  }
}

// Load today's answers and connect the form and the date box.
if (entryForm) {
  loadEntryForDate(getTodayDate());

  entryForm.addEventListener("submit", handleFormSubmit);
  entryForm.addEventListener("change", handleRadioChange);
  entryForm.addEventListener("input", handleRadioChange);

  // The date box only loads a day that is not in the future.
  dateInput.addEventListener("change", function () {
    if (dateInput.value !== "" && dateInput.value <= getTodayDate()) {
      loadEntryForDate(dateInput.value);
    }
  });
}
