// Find the Log Today form and the page elements it updates.
var entryForm = document.getElementById("daily-entry-form");
var entryDateElement = document.getElementById("entry-date-value");
var entryState = document.getElementById("entry-state");
var formError = document.getElementById("form-error");
var saveStatus = document.getElementById("save-status");
var notesField = document.getElementById("notes");
var radioGroups = ["tremor", "caffeine", "sleep", "stress", "medication"];

// Show the date in a friendly format and keep its machine-readable value.
function showEntryDate(dateString) {
  var dateParts = dateString.split("-");
  var localDate = new Date(
    Number(dateParts[0]),
    Number(dateParts[1]) - 1,
    Number(dateParts[2])
  );
  var friendlyDate = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  }).format(localDate);

  entryDateElement.setAttribute("datetime", dateString);
  entryDateElement.textContent = friendlyDate;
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

// Update the save message and apply the error style only when needed.
function showSaveStatus(message, isError) {
  saveStatus.textContent = message;

  if (isError) {
    saveStatus.classList.add("error-message");
  } else {
    saveStatus.classList.remove("error-message");
  }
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

// Load today's saved choices into the form when an entry already exists.
function loadTodayEntry(todayDate) {
  if (!isStorageAvailable()) {
    showEntryState("Error: Entries can’t be saved in this browser.", true);
    return;
  }

  var todayEntry = getEntryByDate(todayDate);

  if (!todayEntry) {
    showEntryState("No entry saved for today yet.", false);
    return;
  }

  selectSavedValue("tremor", todayEntry.tremor);
  selectSavedValue("caffeine", todayEntry.caffeine);
  selectSavedValue("sleep", todayEntry.sleep);
  selectSavedValue("stress", todayEntry.stress);
  selectSavedValue("medication", todayEntry.medication);

  if (typeof todayEntry.notes === "string") {
    notesField.value = todayEntry.notes;
  }

  showEntryState(
    "You already saved today's entry. You can change it and save again.",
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

  var todayDate = getTodayDate();
  showEntryDate(todayDate);

  var existingEntry = getEntryByDate(todayDate);
  var isUpdate = existingEntry !== null;
  var entry = makeEntry(todayDate);

  if (!saveEntry(entry)) {
    showSaveStatus(
      "Error: Your entry could not be saved. Your answers are still here — please try again.",
      true
    );
    return;
  }

  showEntryState(
    "You already saved today's entry. You can change it and save again.",
    false
  );

  if (isUpdate) {
    showSaveStatus("Updated today's entry.", false);
  } else {
    showSaveStatus("Saved today's entry.", false);
  }
}

// Clear the form error whenever a radio choice changes or receives input.
function handleRadioChange(event) {
  if (event.target.type === "radio") {
    clearFormError();
  }
}

// Set today's date, load saved answers, and connect the form events.
if (entryForm) {
  var todayDate = getTodayDate();
  showEntryDate(todayDate);
  loadTodayEntry(todayDate);

  entryForm.addEventListener("submit", handleFormSubmit);
  entryForm.addEventListener("change", handleRadioChange);
  entryForm.addEventListener("input", handleRadioChange);
}
