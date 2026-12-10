// This file runs in the <head> of every page.
// If the user turned on "larger text" in Settings, add the large-text class
// to <html> before the page shows. The CSS makes all text bigger.

var SETTINGS_KEY = "steadyLog.settings";

function getSettings() {
  var savedText = localStorage.getItem(SETTINGS_KEY);

  if (savedText === null) {
    return { largeText: false };
  }

  try {
    return JSON.parse(savedText);
  } catch (error) {
    return { largeText: false };
  }
}

if (getSettings().largeText === true) {
  document.documentElement.classList.add("large-text");
}
