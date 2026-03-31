const DEFAULT_REJECT_MESSAGES = [
    "This message has been filtered by a user-defined trigger.",
    "Your email contains content that is not accepted by this recipient.",
    "Message rejected due to automated policy."
];

messenger.runtime.onInstalled.addListener(async (details) => {
    if (details.reason === "install") {
        messenger.tabs.create({ url: "setup.html" });
    }
});

// Run this initialization on every extension startup
(async () => {
    try {
        const { rejectMessages, sievePath } = await messenger.storage.local.get(["rejectMessages", "sievePath"]);

        // Attempt to load from disk if a path exists
        if (sievePath) {
            await loadPersistedRejectMessages(sievePath);
        } else if (!rejectMessages) {
            await messenger.storage.local.set({ rejectMessages: DEFAULT_REJECT_MESSAGES });
        }
    } catch (e) {
        console.error("[SieveTrigger] Startup initialization error:", e);
    }
})();

// Listener for runtime messages to handle Sieve updates OR initial load requests
messenger.runtime.onMessage.addListener(async (message) => {
    if (message.action === "updateSieve") {
        await updateSieveFile();
    } else if (message.action === "loadRejectMessages") {
        await loadPersistedRejectMessages(message.path);
    }
});

async function loadPersistedRejectMessages(sievePath) {
    if (!sievePath || !messenger.fileIO) return;

    try {
        const lastSlash1 = sievePath.lastIndexOf("/");
        const lastSlash2 = sievePath.lastIndexOf("\\");
        const splitIndex = Math.max(lastSlash1, lastSlash2);

        if (splitIndex !== -1) {
            const dirPath = sievePath.substring(0, splitIndex + 1);
            const rejectMessagesPath = dirPath + "reject_messages.json";

            const exists = await messenger.fileIO.fileExists(rejectMessagesPath);
            if (exists) {
                const jsonContent = await messenger.fileIO.readJSON(rejectMessagesPath);
                if (jsonContent) {
                    const parsed = JSON.parse(jsonContent);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        await messenger.storage.local.set({ rejectMessages: parsed });
                        console.log("[SieveTrigger] Loaded persisted reject messages from disk.");
                    }
                }
            }
        }
    } catch (e) {
        console.error("[SieveTrigger] Error loading persisted reject messages.", e);
    }
}



// Standard context menu for body selection and links
messenger.menus.create({
    id: "mark-sieve-trigger-page",
    title: "Mark as Sieve Trigger",
    contexts: ["page", "selection", "link"]
});

// Context menu for the message list (Thread Pane)
messenger.menus.create({
    id: "mark-sieve-trigger-message",
    title: "Mark as Sieve Trigger",
    contexts: ["message_list"]
});

messenger.menus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId === "mark-sieve-trigger-page") {
        const pageData = {
            selectionText: (info.selectionText || "").trim(),
            linkText: (info.linkText || "").trim(),
            linkUrl: (info.linkUrl || "").trim()
        };
        handlePageTrigger(pageData);
    } else if (info.menuItemId === "mark-sieve-trigger-message") {
        if (info.selectedMessages && info.selectedMessages.messages.length > 0) {
            const messageId = info.selectedMessages.messages[0].id;
            try {
                // Fetch the full message headers
                const fullMsg = await messenger.messages.getFull(messageId);
                const headers = fullMsg.headers;

                // Extract common headers
                const headerData = {
                    from: headers.from ? headers.from[0] : "",
                    to: headers.to ? headers.to[0] : "",
                    cc: headers.cc ? headers.cc[0] : "",
                    subject: headers.subject ? headers.subject[0] : ""
                };

                console.log("[SieveTrigger] Extracted headers:", headerData);
                await handleMessageHeaderTrigger(headerData);
            } catch (err) {
                console.error("[SieveTrigger] Error fetching message headers:", err);
            }
        }
    }
});



async function handleMessageHeaderTrigger(headerData) {
    await messenger.storage.local.set({
        lastSelection: "",
        isHeaderMode: true,
        headerData: headerData
    });
    messenger.windows.create({
        url: "trigger_popup.html",
        type: "popup",
        width: 500,
        height: 700
    });
}

async function handlePageTrigger(pageData) {
    if (pageData.selectionText || pageData.linkText || pageData.linkUrl) {
        await messenger.storage.local.set({
            isHeaderMode: false,
            pageData: pageData
        });
        messenger.windows.create({
            url: "trigger_popup.html",
            type: "popup",
            width: 500,
            height: 700
        });
    }
}

async function updateSieveFile() {
    try {
        const { sievePath, triggers, rejectMessages } = await messenger.storage.local.get(["sievePath", "triggers", "rejectMessages"]);
        if (!sievePath || !triggers || triggers.length === 0) return;

        // Get the latest trigger (the one just added)
        const latestTrigger = triggers[triggers.length - 1];

        if (messenger.fileIO) {
            // First, update the Sieve file as usual
            let existingContent = "";
            let isNewFile = true;

            const exists = await messenger.fileIO.fileExists(sievePath);
            if (exists) {
                const readContent = await messenger.fileIO.readSieve(sievePath);
                if (readContent) {
                    existingContent = readContent.trim();
                    isNewFile = false;
                }
            }

            let newBlock = "";

            if (isNewFile || !existingContent.includes('require ["reject", "body"];')) {
                // Initialize if it's a completely new file or missing the require block
                newBlock += 'require ["reject", "body"];\n\n';
            } else {
                // If appending, ensure we start on a fresh line after existing content
                newBlock += '\n';
            }

            // Escape double quotes and backslashes for Sieve string syntax
            const escapedText = latestTrigger.text.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
            const escapedMsg = latestTrigger.rejectMessage.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

            newBlock += `# Trigger: ${latestTrigger.text}\n`;
            newBlock += `if anyof (body :contains "${escapedText}",\n`;
            newBlock += `          header :contains ["Subject", "From", "To", "Cc"] "${escapedText}") {\n`;
            newBlock += `    reject "${escapedMsg}";\n`;
            newBlock += `    stop;\n`;
            newBlock += `}\n`;

            const finalContent = isNewFile ? newBlock : existingContent + '\n' + newBlock;

            await messenger.fileIO.writeSieve(sievePath, finalContent);
            console.log("[SieveTrigger] Sieve file updated (appended) with new trigger.");

            // Second, persist the reject messages to a JSON file alongside the sieve file
            if (rejectMessages) {
                // Remove the filename (e.g. rules.sieve) to get the directory path
                // Depending on the OS, path separator could be / or \.
                const lastSlash1 = sievePath.lastIndexOf("/");
                const lastSlash2 = sievePath.lastIndexOf("\\");
                const splitIndex = Math.max(lastSlash1, lastSlash2);

                if (splitIndex !== -1) {
                    const dirPath = sievePath.substring(0, splitIndex + 1);
                    const rejectMessagesPath = dirPath + "reject_messages.json";
                    const jsonContent = JSON.stringify(rejectMessages, null, 2);
                    await messenger.fileIO.writeJSON(rejectMessagesPath, jsonContent);
                    console.log("[SieveTrigger] Reject messages persisted to " + rejectMessagesPath);
                }
            }
        }
    } catch (e) {
        console.error("[SieveTrigger] Error in updateSieveFile:", e);
    }
}
