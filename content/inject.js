/**
 * Run Script Filter - Injection Script
 *
 * This script is injected into the messenger window and registers
 * our custom filter action with Thunderbird's filter service.
 */

// Load the main filter action code
Services.scriptloader.loadSubScript(
  "chrome://runscript/content/runscript-filter.js",
  window,
  "UTF-8"
);

function onLoad(activatedWhileWindowOpen) {
  console.log("Run Script Filter: Window loaded, registering filter action...");
  if (window.RunScriptFilter) {
    window.RunScriptFilter.register();
  }
}

function onUnload(isAddOnShutdown) {
  console.log("Run Script Filter: Window unloading...");
  if (window.RunScriptFilter) {
    window.RunScriptFilter.unregister();
  }
}
