// setup.js - Robust choice handling
document.addEventListener("DOMContentLoaded", async () => {
    const pickFolderBtn = document.getElementById("pick-folder");
    const refreshMenuBtn = document.getElementById("refresh-menu");
    const pathInfo = document.getElementById("path-info");
    const filePathDiv = document.getElementById("file-path");
    const successMsg = document.getElementById("success-msg");
    const conflictContainer = document.getElementById("file-conflict");
    const useExistingBtn = document.getElementById("btn-use-existing");
    const overwriteBtn = document.getElementById("btn-overwrite");

    let pendingPath = "";

    console.log("[SieveTrigger] Setup Page loaded.");

    async function updateDisplay() {
        const { sievePath } = await messenger.storage.local.get("sievePath");
        if (sievePath) {
            pathInfo.style.display = "block";
            filePathDiv.textContent = sievePath;
        }
    }
    await updateDisplay();

    pickFolderBtn.addEventListener("click", async () => {
        try {
            console.log("[SieveTrigger] Opening folder picker...");
            // Reset UI state before picking
            conflictContainer.style.display = "none";
            successMsg.style.display = "none";

            const folderPath = await messenger.fileIO.pickFolder();
            if (folderPath) {
                const separator = folderPath.includes("\\") ? "\\" : "/";
                pendingPath = folderPath + separator + "rules.sieve";

                console.log("[SieveTrigger] Folder picked. Checking existence of:", pendingPath);
                const exists = await messenger.fileIO.fileExists(pendingPath);

                if (exists) {
                    console.log("[SieveTrigger] File exists. Showing conflict choice.");
                    conflictContainer.style.display = "block";
                } else {
                    console.log("[SieveTrigger] New folder. Finalizing setup.");
                    await finalizeSetup(pendingPath, true);
                }
            }
        } catch (e) {
            console.error("[SieveTrigger] Folder pick error:", e);
        }
    });

    useExistingBtn.addEventListener("click", async () => {
        console.log("[SieveTrigger] User chose: USE EXISTING.");
        // Set path but DO NOT trigger sieve rewrite
        await finalizeSetup(pendingPath, false);
    });

    overwriteBtn.addEventListener("click", async () => {
        console.log("[SieveTrigger] User chose: OVERWRITE.");
        // Set path AND trigger sieve rewrite
        await finalizeSetup(pendingPath, true);
    });

    async function finalizeSetup(path, shouldOverwrite) {
        await messenger.storage.local.set({ sievePath: path });
        await updateDisplay();
        conflictContainer.style.display = "none";
        successMsg.style.display = "block";

        if (shouldOverwrite) {
            console.log("[SieveTrigger] Triggering initial sieve write.");
            await messenger.runtime.sendMessage({ action: "updateSieve" });
        } else {
            console.log("[SieveTrigger] Skipping initial sieve write (Using existing file).");
            // If we are using an existing file, try to load any existing reject_messages.json
            await messenger.runtime.sendMessage({ action: "loadRejectMessages", path: path });
        }
    }

    refreshMenuBtn.addEventListener("click", async () => {
        await messenger.runtime.sendMessage({ action: "reRegisterMenus" });
    });
});
