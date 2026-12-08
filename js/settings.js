// Find the Settings page elements this script updates.
var textSizeFieldset = document.getElementById("text-size-setting");
var motionFieldset = document.getElementById("motion-setting");
var settingsStatus = document.getElementById("settings-status");
var clearArea = document.getElementById("clear-area");
var clearStatus = document.getElementById("clear-status");
var clearUndoButton = document.getElementById("clear-undo-button");

// Return "1 entry" or "3 entries" so the wording is always correct.
function countText(count) {
  if (count === 1) {
    return "1 entry";
  }

  return count + " entries";
}

// Remember the deleted entries so the user can undo "Delete all entries".
var deletedEntries = [];

// Check the radio buttons that match the saved settings.
function showSavedSettings() {
  var settings = getSettings();
  var textValue = settings.largeText ? "larger" : "standard";
  var motionValue = settings.reduceMotion ? "reduced" : "device";

  textSizeFieldset.querySelector('input[value="' + textValue + '"]').checked = true;
  motionFieldset.querySelector('input[value="' + motionValue + '"]').checked = true;
}

// Read the radios, save the settings, and apply them right away.
function updateSettings(message) {
  var textChoice = textSizeFieldset.querySelector('input[name="text-size"]:checked');
  var motionChoice = motionFieldset.querySelector('input[name="motion"]:checked');

  var settings = {
    largeText: textChoice.value === "larger",
    reduceMotion: motionChoice.value === "reduced"
  };

  applySettings(settings);

  if (saveSettings(settings)) {
    settingsStatus.textContent = message;
    settingsStatus.classList.remove("error-message");
  } else {
    settingsStatus.textContent = "Error: This setting works on this page, but it could not be saved in this browser.";
    settingsStatus.classList.add("error-message");
  }
}

textSizeFieldset.addEventListener("change", function () {
  var choice = textSizeFieldset.querySelector('input[name="text-size"]:checked');

  if (choice.value === "larger") {
    updateSettings("Saved. Larger text is on for every page.");
  } else {
    updateSettings("Saved. Text is back to the standard size.");
  }
});

motionFieldset.addEventListener("change", function () {
  var choice = motionFieldset.querySelector('input[name="motion"]:checked');

  if (choice.value === "reduced") {
    updateSettings("Saved. Motion is turned off on every page.");
  } else {
    updateSettings("Saved. Motion follows your device setting.");
  }
});

// Show a message under the "Delete all entries" section.
function showClearStatus(message, isError) {
  clearStatus.textContent = message;

  if (isError) {
    clearStatus.classList.add("error-message");
  } else {
    clearStatus.classList.remove("error-message");
  }
}

// Show the first button: "Delete all entries".
function showClearButton() {
  clearArea.textContent = "";

  var button = document.createElement("button");
  button.type = "button";
  button.id = "clear-button";
  button.className = "secondary-button";
  button.textContent = "Delete all entries";

  button.addEventListener("click", function () {
    var count = getEntries().length;

    if (count === 0) {
      showClearStatus("There are no saved entries to delete.", false);
      return;
    }

    showClearConfirm(count);
  });

  clearArea.appendChild(button);
  return button;
}

// Ask "Are you sure?" in place, with Cancel focused as the safe choice.
function showClearConfirm(count) {
  clearArea.textContent = "";

  var question = document.createElement("p");
  question.className = "confirm-question";
  question.textContent = "Delete " + countText(count) + " saved in this browser?";

  var yesButton = document.createElement("button");
  yesButton.type = "button";
  yesButton.className = "danger-button";
  yesButton.textContent = "Yes, delete all";

  var cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "secondary-button";
  cancelButton.textContent = "Cancel";

  yesButton.addEventListener("click", function () {
    clearEverything();
  });

  cancelButton.addEventListener("click", function () {
    var clearButton = showClearButton();
    clearButton.focus();
  });

  clearArea.appendChild(question);
  clearArea.appendChild(yesButton);
  clearArea.appendChild(cancelButton);
  cancelButton.focus();
}

// Delete everything, but keep a copy in memory so Undo can put it back.
function clearEverything() {
  deletedEntries = getEntries();

  if (!clearAllEntries()) {
    showClearButton();
    showClearStatus("Error: Your entries could not be deleted. Please try again.", true);
    return;
  }

  showClearButton();
  showClearStatus("Deleted " + countText(deletedEntries.length) + ".", false);
  clearUndoButton.hidden = false;
  clearUndoButton.focus();
}

// Put every deleted entry back.
clearUndoButton.addEventListener("click", function () {
  var allRestored = true;

  for (var index = 0; index < deletedEntries.length; index += 1) {
    if (!saveEntry(deletedEntries[index])) {
      allRestored = false;
    }
  }

  clearUndoButton.hidden = true;

  if (allRestored) {
    showClearStatus("Restored " + countText(deletedEntries.length) + ".", false);
  } else {
    showClearStatus("Error: Some entries could not be restored.", true);
  }

  deletedEntries = [];
  document.getElementById("clear-button").focus();
});

// First setup when the page loads.
showSavedSettings();
showClearButton();
