// Log Today page: load the answers for the chosen date and save the form.

var form = document.getElementById("daily-entry-form");
var dateInput = document.getElementById("date-input");
var entryState = document.getElementById("entry-state");
var formError = document.getElementById("form-error");
var saveStatus = document.getElementById("save-status");
var notesBox = document.getElementById("notes");

// The five radio groups and the question text used in error messages.
var questions = [
  { name: "tremor", text: "How shaky were your hands today?" },
  { name: "caffeine", text: "How much caffeine did you have?" },
  { name: "sleep", text: "How was your sleep?" },
  { name: "stress", text: "How was your stress?" },
  { name: "medication", text: "Did you take your medication?" }
];

// Return the value of the checked radio in a group, or null if none is checked.
function getAnswer(groupName) {
  var checked = document.querySelector('input[name="' + groupName + '"]:checked');

  if (checked === null) {
    return null;
  }

  return checked.value;
}

// Check the radio button that matches a saved value.
function setAnswer(groupName, value) {
  var radios = document.querySelectorAll('input[name="' + groupName + '"]');

  for (var i = 0; i < radios.length; i++) {
    radios[i].checked = (radios[i].value === String(value));
  }
}

// Fill the form with the saved entry for a date, or empty it.
function loadDate(date) {
  form.reset();
  formError.hidden = true;
  saveStatus.textContent = "";

  var entry = findEntry(date);

  if (entry === null) {
    entryState.textContent = "No entry saved for this day yet.";
    return;
  }

  for (var i = 0; i < questions.length; i++) {
    setAnswer(questions[i].name, entry[questions[i].name]);
  }
  notesBox.value = entry.notes;
  entryState.textContent = "You already saved this day. You can change your answers and save again.";
}

// When the form is submitted, check every question is answered, then save.
form.addEventListener("submit", function (event) {
  event.preventDefault();
  saveStatus.textContent = "";

  // Make a list of the questions that have no answer.
  var missing = [];
  for (var i = 0; i < questions.length; i++) {
    if (getAnswer(questions[i].name) === null) {
      missing.push(questions[i]);
    }
  }

  if (missing.length > 0) {
    var missingText = [];
    for (var j = 0; j < missing.length; j++) {
      missingText.push(missing[j].text);
    }
    formError.textContent = "Error: Please answer: " + missingText.join(" ");
    formError.hidden = false;

    // Move keyboard focus to the first unanswered question.
    document.querySelector('input[name="' + missing[0].name + '"]').focus();
    return;
  }

  formError.hidden = true;

  var entry = {
    date: dateInput.value,
    tremor: Number(getAnswer("tremor")),
    caffeine: getAnswer("caffeine"),
    sleep: getAnswer("sleep"),
    stress: getAnswer("stress"),
    medication: getAnswer("medication"),
    notes: notesBox.value
  };

  try {
    saveEntry(entry);
  } catch (error) {
    saveStatus.textContent = "Error: Your entry could not be saved. Please try again.";
    return;
  }

  entryState.textContent = "You already saved this day. You can change your answers and save again.";
  saveStatus.innerHTML = "Entry saved. <a href=\"history.html\">See your history</a>";
});

// When the user picks another date, load that day.
dateInput.addEventListener("change", function () {
  if (dateInput.value !== "") {
    loadDate(dateInput.value);
  }
});

// Start with today's date. Future dates can't be picked.
dateInput.value = getTodayDate();
dateInput.max = getTodayDate();
loadDate(dateInput.value);
