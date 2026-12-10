// Settings page: larger text and deleting all data.

var largeTextBox = document.getElementById("large-text");
var settingsStatus = document.getElementById("settings-status");
var clearButton = document.getElementById("clear-button");
var clearStatus = document.getElementById("clear-status");

// Show the saved setting when the page opens.
largeTextBox.checked = getSettings().largeText === true;

// Save the setting and update the page right away.
largeTextBox.addEventListener("change", function () {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ largeText: largeTextBox.checked }));

  if (largeTextBox.checked) {
    document.documentElement.classList.add("large-text");
    settingsStatus.textContent = "Larger text is on.";
  } else {
    document.documentElement.classList.remove("large-text");
    settingsStatus.textContent = "Larger text is off.";
  }
});

// Ask first, then remove every saved entry.
clearButton.addEventListener("click", function () {
  if (getEntries().length === 0) {
    clearStatus.textContent = "There are no saved entries to delete.";
    return;
  }

  if (confirm("Delete all of your entries? This can't be undone.")) {
    localStorage.removeItem(STORAGE_KEY);
    clearStatus.textContent = "All entries were deleted.";
  }
});
