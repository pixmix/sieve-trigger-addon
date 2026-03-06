var fileIO = class extends (globalThis.ExtensionCommon ? globalThis.ExtensionCommon.ExtensionAPI : ExtensionAPI) {
  getAPI(context) {
    const { Cc, Ci, Services, IOUtils } = globalThis;

    return {
      fileIO: {
        async pickFile() { /* unchanged */ },
        async pickFolder() {
          console.log("[SieveTrigger] pickFolder() started.");
          try {
            const fp = Cc["@mozilla.org/filepicker;1"].createInstance(Ci.nsIFilePicker);
            let window = Services.wm.getMostRecentWindow("mail:3pane") || Services.wm.getMostRecentWindow(null);
            try {
              if (window && window.browsingContext) {
                fp.init(window.browsingContext, "Select Folder", Ci.nsIFilePicker.modeGetFolder);
              } else {
                fp.init(window, "Select Folder", Ci.nsIFilePicker.modeGetFolder);
              }
            } catch (e) {
              fp.init(null, "Select Folder", Ci.nsIFilePicker.modeGetFolder);
            }
            return new Promise((resolve) => {
              fp.open((result) => {
                if (result == Ci.nsIFilePicker.returnOK) resolve(fp.file.path);
                else resolve(null);
              });
            });
          } catch (e) { throw e; }
        },
        async writeSieve(path, content) {
          try { await IOUtils.writeUTF8(path, content); return true; } catch (e) { return false; }
        },
        async fileExists(path) {
          try { return await IOUtils.exists(path); } catch (e) { return false; }
        },
        async readSieve(path) {
          try {
            const exists = await IOUtils.exists(path);
            if (!exists) return null;
            return await IOUtils.readUTF8(path);
          } catch (e) { return null; }
        },
        async writeJSON(path, content) {
          try { await IOUtils.writeUTF8(path, content); return true; } catch (e) { return false; }
        },
        async readJSON(path) {
          try {
            const exists = await IOUtils.exists(path);
            if (!exists) return null;
            return await IOUtils.readUTF8(path);
          } catch (e) { return null; }
        }
      }
    };
  }
};
