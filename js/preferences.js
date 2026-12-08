// Display settings (text size and motion) are saved separately from entries.
// This file loads in the <head> of every page, so the settings apply before the page shows.
var SETTINGS_KEY = "steadyLog.settings";

// Return the saved settings, or the defaults when nothing is saved.
function getSettings() {
  var defaults = { largeText: false, reduceMotion: false };
  var savedText;

  try {
    savedText = localStorage.getItem(SETTINGS_KEY);
  } catch (error) {
    return defaults;
  }

  if (savedText === null) {
    return defaults;
  }

  try {
    var saved = JSON.parse(savedText);
    return {
      largeText: saved.largeText === true,
      reduceMotion: saved.reduceMotion === true
    };
  } catch (error) {
    return defaults;
  }
}

// Save the settings. Returns true when it worked.
function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch (error) {
    return false;
  }
}

// Add or remove classes on <html>. The CSS uses these classes to change the page.
function applySettings(settings) {
  var page = document.documentElement;

  if (settings.largeText) {
    page.classList.add("large-text");
  } else {
    page.classList.remove("large-text");
  }

  if (settings.reduceMotion) {
    page.classList.add("reduce-motion");
  } else {
    page.classList.remove("reduce-motion");
  }
}

applySettings(getSettings());
