document.addEventListener("DOMContentLoaded", async () => {
    const sourceContainer = document.getElementById("source-container");
    const headerSourceSelect = document.getElementById("header-source");

    const triggerTextInput = document.getElementById("trigger-text");
    const quickActionsContainer = document.getElementById("quick-actions-container");
    const btnExtractEmail = document.getElementById("btn-extract-email");
    const btnExtractDomain = document.getElementById("btn-extract-domain");
    const btnResetText = document.getElementById("btn-reset-text");

    const rejectSelect = document.getElementById("reject-select");
    const newMessageContainer = document.getElementById("new-message-container");
    const newRejectMessageInput = document.getElementById("new-reject-message");

    const saveBtn = document.getElementById("save-btn");
    const cancelBtn = document.getElementById("cancel-btn");

    // Load State
    const { isHeaderMode, headerData, pageData, rejectMessages, triggers, lastRejectMessage } = await messenger.storage.local.get([
        "isHeaderMode", "headerData", "pageData", "rejectMessages", "triggers", "lastRejectMessage"
    ]);

    let currentOriginalText = "";
    let detectedEmail = null;
    let detectedDomain = null;

    function applyTextAndDetect(text) {
        currentOriginalText = (text || "").trim();
        triggerTextInput.value = currentOriginalText;

        detectedEmail = null;
        detectedDomain = null;

        // Reset UI
        btnExtractEmail.style.display = "none";
        btnExtractDomain.style.display = "none";

        if (!currentOriginalText) {
            quickActionsContainer.style.display = "none";
            return;
        }

        const emailMatch = currentOriginalText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        if (emailMatch) {
            detectedEmail = emailMatch[0];
        }

        try {
            if (/^https?:\/\//i.test(currentOriginalText)) {
                let url = new URL(currentOriginalText);
                detectedDomain = url.hostname;
                if (detectedDomain.startsWith("www.")) {
                    detectedDomain = detectedDomain.substring(4);
                }
            } else {
                const baseStr = currentOriginalText.split(/[/?]/)[0];
                if (baseStr.includes("@")) {
                    detectedDomain = baseStr.split("@")[1];
                } else {
                    const domainMatch = baseStr.match(/(?:www\.)?([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
                    if (domainMatch) {
                        detectedDomain = domainMatch[1];
                    }
                }
            }
        } catch (e) {}

        if (!detectedDomain && detectedEmail) {
            detectedDomain = detectedEmail.split("@")[1];
        }

        if (detectedEmail || detectedDomain) {
            quickActionsContainer.style.display = "flex";
            if (detectedEmail) btnExtractEmail.style.display = "block";
            if (detectedDomain) btnExtractDomain.style.display = "block";
        } else {
            quickActionsContainer.style.display = "flex"; // Show just the reset button
        }
    }

    const options = [];

    if (isHeaderMode && headerData) {
        if (headerData.from) options.push({ label: `From: ${headerData.from}`, value: headerData.from });
        if (headerData.to) options.push({ label: `To: ${headerData.to}`, value: headerData.to });
        if (headerData.cc) options.push({ label: `Cc: ${headerData.cc}`, value: headerData.cc });

        if (headerData.subject) {
            let cleanSubj = headerData.subject.replace(/^(Re|Fwd):\s*/i, "").trim();
            options.push({ label: `Subject: ${headerData.subject}`, value: cleanSubj });
        }
    } else if (pageData) {
        if (pageData.selectionText) {
            options.push({ label: `Selection: ${pageData.selectionText}`, value: pageData.selectionText });
        }
        if (pageData.linkText && pageData.linkText !== pageData.selectionText) {
            options.push({ label: `Link Text: ${pageData.linkText}`, value: pageData.linkText });
        }
        if (pageData.linkUrl && pageData.linkUrl !== pageData.linkText && pageData.linkUrl !== pageData.selectionText) {
            let cleanUrl = pageData.linkUrl;
            if (cleanUrl.toLowerCase().startsWith("mailto:")) {
                cleanUrl = cleanUrl.substring(7);
            }
            options.push({ label: `Link Target: ${cleanUrl}`, value: cleanUrl });
        }
    }

    if (options.length > 0) {
        if (options.length > 1 || isHeaderMode) {
            sourceContainer.style.display = "block";
            options.forEach((opt) => {
                const domOpt = document.createElement("option");
                domOpt.value = opt.value;
                domOpt.textContent = (opt.label.length > 60) ? opt.label.substring(0, 60) + "..." : opt.label;
                headerSourceSelect.appendChild(domOpt);
            });
            headerSourceSelect.addEventListener("change", (e) => {
                applyTextAndDetect(e.target.value);
            });
        }
        applyTextAndDetect(options[0].value);
    }

    // Quick Actions
    btnExtractEmail.addEventListener("click", () => {
        if (detectedEmail) triggerTextInput.value = detectedEmail;
    });

    btnExtractDomain.addEventListener("click", () => {
        if (detectedDomain) triggerTextInput.value = detectedDomain;
    });

    btnResetText.addEventListener("click", () => {
        triggerTextInput.value = currentOriginalText;
    });

    // Populate Rejection Messages
    if (rejectMessages && rejectMessages.length > 0) {
        rejectMessages.forEach(msg => {
            const opt = document.createElement("option");
            opt.value = msg;
            opt.textContent = msg.substring(0, 50) + (msg.length > 50 ? "..." : "");
            rejectSelect.insertBefore(opt, rejectSelect.firstChild);
        });

        // Set to last used or first available
        if (lastRejectMessage && rejectMessages.includes(lastRejectMessage)) {
            rejectSelect.value = lastRejectMessage;
        } else {
            rejectSelect.selectedIndex = 0;
        }
    } else {
        rejectSelect.value = "new";
    }

    function updateMessageUI() {
        newMessageContainer.style.display = rejectSelect.value === "new" ? "block" : "none";
    }

    // Call immediately to show if needed
    updateMessageUI();

    rejectSelect.addEventListener("change", updateMessageUI);

    saveBtn.addEventListener("click", async () => {
        const finalTriggerText = triggerTextInput.value.trim();
        if (!finalTriggerText) {
            alert("No trigger text determined.");
            return;
        }

        let finalMessage = rejectSelect.value;
        if (finalMessage === "new") {
            finalMessage = newRejectMessageInput.value.trim();
            if (!finalMessage) {
                alert("Please enter a reject message.");
                return;
            }
            const currentMessages = rejectMessages || [];
            if (!currentMessages.includes(finalMessage)) {
                currentMessages.push(finalMessage);
                await messenger.storage.local.set({ rejectMessages: currentMessages });
            }
        }

        const newTrigger = {
            text: finalTriggerText,
            rejectMessage: finalMessage,
            timestamp: Date.now()
        };

        const currentTriggers = triggers || [];
        currentTriggers.push(newTrigger);

        await messenger.storage.local.set({
            triggers: currentTriggers,
            lastRejectMessage: finalMessage
        });

        await messenger.runtime.sendMessage({ action: "updateSieve" });
        window.close();
    });

    cancelBtn.addEventListener("click", () => {
        window.close();
    });
});
