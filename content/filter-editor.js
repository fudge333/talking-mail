/**
 * Run Script Filter - Filter Editor Patch
 *
 * This script patches Thunderbird's filter editor to show a text input
 * field when "Run Script" action is selected.
 */

{
  console.log("Run Script Filter: Patching filter editor...");

  function patchRuleactiontargetWrapper() {
    let wrapper = customElements.get("ruleactiontarget-wrapper");
    if (!wrapper) {
      console.log("Run Script Filter: ruleactiontarget-wrapper not found");
      return;
    }

    // Check if already patched
    if (wrapper.prototype._patchedByRunScriptFilter) {
      console.log("Run Script Filter: Already patched");
      return;
    }

    let prevMethod = wrapper.prototype._getChildNode;
    if (prevMethod) {
      wrapper.prototype._getChildNode = function(type) {
        // For our "Run Script" action, use the same text input as "forward to"
        if (type === "run-script-filter@local.dev#runScript") {
          // Create a text input element (same as forward-to uses)
          return document.createXULElement("ruleactiontarget-forwardto");
        }
        // Fall back to original method for other types
        return prevMethod.call(this, type);
      };
      wrapper.prototype._patchedByRunScriptFilter = true;
      console.log("Run Script Filter: Filter editor patched successfully!");
    }
  }

  // Patch immediately
  patchRuleactiontargetWrapper();

  // Also try to patch after a short delay (in case elements aren't ready)
  setTimeout(patchRuleactiontargetWrapper, 100);
}
