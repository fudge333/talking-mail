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
