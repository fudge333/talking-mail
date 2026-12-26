/**
 * Run Script Filter - Main Filter Action
 *
 * Registers a custom mail filter action that runs external scripts.
 *
 * Usage in filter action value:
 *   /path/to/script.py,@SUBJECT@,@AUTHOR@,@MESSAGEID@
 *
 * Available variables:
 *   @SUBJECT@       - Email subject
 *   @AUTHOR@        - From address
 *   @MESSAGEID@     - Message-ID header
 *   @RECIPIENTS@    - To addresses
 *   @CCLIST@        - CC addresses
 *   @DATE@          - Date (human readable)
 *   @DATEINSECONDS@ - Unix timestamp
 *   @MESSAGEURI@    - Thunderbird message URI
 *   @FOLDERNAME@    - Folder name
 *   @ACCOUNT@       - Account name
 */

var RunScriptFilter = {
  _registered: false,
  _customAction: null,

  /**
   * Register the custom filter action with Thunderbird
   */
  register: function() {
    if (this._registered) {
      console.log("Run Script Filter: Already registered");
      return;
    }

    const Cc = Components.classes;
    const Ci = Components.interfaces;

    try {
      const filterService = Cc["@mozilla.org/messenger/services/filters;1"]
        .getService(Ci.nsIMsgFilterService);

      this._customAction = {
        id: "run-script-filter@local.dev#runScript",
        name: "Run Script",

        /**
         * Called when filter matches - runs the external script
         */
        applyAction: function(aMsgHdrs, aActionValue, aListener, aType, aMsgWindow) {
          console.log("Run Script Filter: Action triggered with value:", aActionValue);

          if (!aActionValue || aActionValue.trim() === "") {
            console.error("Run Script Filter: No script path provided");
            return;
          }

          // Parse action value: /path/to/script,arg1,arg2,...
          const args = aActionValue.split(",").map(s => s.trim());
          const scriptPath = args[0];
          const paramTemplates = args.slice(1);

          // Create file reference
          let scriptFile;
          try {
            scriptFile = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
            scriptFile.initWithPath(scriptPath);

            if (!scriptFile.exists()) {
              console.error("Run Script Filter: Script not found:", scriptPath);
              return;
            }
          } catch (ex) {
            console.error("Run Script Filter: Invalid script path:", scriptPath, ex);
            return;
          }

          // Process each matching message
          for (let i = 0; i < aMsgHdrs.length; i++) {
            const msgHdr = aMsgHdrs[i];

            try {
              // Create process
              const process = Cc["@mozilla.org/process/util;1"].createInstance(Ci.nsIProcess);
              process.init(scriptFile);

              // Replace variables in parameters
              const parameters = paramTemplates.map(template =>
                RunScriptFilter._replaceVariables(msgHdr, template)
              );

              console.log("Run Script Filter: Running script with params:", parameters);

              // Run asynchronously (non-blocking)
              process.run(false, parameters, parameters.length);

            } catch (ex) {
              console.error("Run Script Filter: Error running script:", ex);
            }
          }
        },

        /**
         * Determines if action is available for filter type
         */
        isValidForType: function(type, scope) {
          return true; // Available for all filter types
        },

        /**
         * Validate action value (return null if valid, error message if not)
         */
        validateActionValue: function(value, folder, type) {
          return null; // Always valid (we'll check at runtime)
        },

        allowDuplicates: true,
        needsBody: false
      };

      // Register the custom action
      filterService.addCustomAction(this._customAction);
      this._registered = true;
      console.log("Run Script Filter: Filter action registered successfully!");

    } catch (ex) {
      console.error("Run Script Filter: Failed to register:", ex);
    }
  },

  /**
   * Unregister the custom filter action
   */
  unregister: function() {
    if (!this._registered || !this._customAction) {
      return;
    }

    try {
      const Cc = Components.classes;
      const Ci = Components.interfaces;
      const filterService = Cc["@mozilla.org/messenger/services/filters;1"]
        .getService(Ci.nsIMsgFilterService);

      // Note: There's no removeCustomAction in older Thunderbird versions
      // The action will be removed when the add-on is unloaded
      this._registered = false;
      console.log("Run Script Filter: Unregistered");

    } catch (ex) {
      console.error("Run Script Filter: Error unregistering:", ex);
    }
  },

  /**
   * Replace @VARIABLE@ placeholders with actual email header values
   */
  _replaceVariables: function(msgHdr, template) {
    let result = template;

    // @SUBJECT@ - Email subject
    if (result.includes("@SUBJECT@")) {
      result = result.replace(/@SUBJECT@/g, msgHdr.mime2DecodedSubject || "");
    }

    // @AUTHOR@ - From address
    if (result.includes("@AUTHOR@")) {
      result = result.replace(/@AUTHOR@/g, msgHdr.mime2DecodedAuthor || "");
    }

    // @MESSAGEID@ - Message-ID header
    if (result.includes("@MESSAGEID@")) {
      result = result.replace(/@MESSAGEID@/g, msgHdr.messageId || "");
    }

    // @RECIPIENTS@ - To addresses
    if (result.includes("@RECIPIENTS@")) {
      result = result.replace(/@RECIPIENTS@/g, msgHdr.mime2DecodedRecipients || "");
    }

    // @CCLIST@ - CC addresses
    if (result.includes("@CCLIST@")) {
      result = result.replace(/@CCLIST@/g, msgHdr.ccList || "");
    }

    // @DATE@ - Human readable date
    if (result.includes("@DATE@")) {
      const date = new Date(msgHdr.date / 1000);
      result = result.replace(/@DATE@/g, date.toString());
    }

    // @DATEINSECONDS@ - Unix timestamp
    if (result.includes("@DATEINSECONDS@")) {
      result = result.replace(/@DATEINSECONDS@/g, String(msgHdr.dateInSeconds || ""));
    }

    // @MESSAGEURI@ - Thunderbird message URI
    if (result.includes("@MESSAGEURI@")) {
      try {
        const uri = msgHdr.folder.generateMessageURI(msgHdr.messageKey);
        result = result.replace(/@MESSAGEURI@/g, uri);
      } catch (e) {
        result = result.replace(/@MESSAGEURI@/g, "");
      }
    }

    // @FOLDERNAME@ - Folder name
    if (result.includes("@FOLDERNAME@")) {
      try {
        const folderName = msgHdr.folder.prettyName || msgHdr.folder.name || "";
        result = result.replace(/@FOLDERNAME@/g, folderName);
      } catch (e) {
        result = result.replace(/@FOLDERNAME@/g, "");
      }
    }

    // @ACCOUNT@ - Account name
    if (result.includes("@ACCOUNT@")) {
      try {
        const server = msgHdr.folder.server;
        const accountName = server.prettyName || server.hostName || "";
        result = result.replace(/@ACCOUNT@/g, accountName);
      } catch (e) {
        result = result.replace(/@ACCOUNT@/g, "");
      }
    }

    return result;
  }
};
