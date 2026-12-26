/**
 * Run Script Filter - Background Script
 *
 * Uses WindowListener to inject our filter action into Thunderbird
 */

(async () => {
  // Register chrome URL so our scripts can be loaded
  messenger.WindowListener.registerChromeUrl([
    ["content", "runscript", "content/"]
  ]);

  // Inject filter action registration into the main messenger window
  messenger.WindowListener.registerWindow(
    "chrome://messenger/content/messenger.xhtml",
    "chrome://runscript/content/inject.js"
  );

  // Inject filter editor patch using DomContentScript (required for dialog windows)
  messenger.DomContentScript.registerWindow(
    "chrome://messenger/content/FilterEditor.xhtml",
    "chrome://runscript/content/filter-editor.js"
  );

  // Start listening for window events
  messenger.WindowListener.startListening();

  console.log("Run Script Filter: Background initialized");
})();


// TALKING MAIL VOICE DISCOVERY
(function() {
  console.log("Talking Mail: Starting voice discovery");

  if (!("speechSynthesis" in globalThis)) {
    console.log("Talking Mail: speechSynthesis unavailable");
    return;
  }

  function listVoices() {
    const voices = speechSynthesis.getVoices();

    console.log(
      "Talking Mail: Available voices:",
      voices.length
    );

    voices.forEach((voice, index) => {
      console.log(
        `Talking Mail: ${index}: ${voice.name} (${voice.lang})`
      );
    });
  }

  listVoices();
  speechSynthesis.addEventListener("voiceschanged", listVoices);
})();
