document.addEventListener("DOMContentLoaded", () => {
    const btnClipboard = document.getElementById("btn-clipboard");
    const btnSettings = document.getElementById("btn-settings");

    btnSettings.addEventListener("click", () => {
        messenger.tabs.create({ url: "setup.html" });
        window.close();
    });

    btnClipboard.addEventListener("click", async () => {
        try {
            // Because reading clipboard requires the document to be focused/active
            // and we need "clipboardRead" permission which might prompt,
            // we create a temporary textarea to try and execute a paste command.

            // First require clipboardRead in manifest. We will add it.
            // But standard WebExtensions in browser action popups can just use nav.clipboard
            const clipboardText = await navigator.clipboard.readText();

            if (!clipboardText || !clipboardText.trim()) {
                alert("Clipboard is empty.");
                return;
            }

            // Save to storage and open the trigger popup
            await messenger.storage.local.set({
                isHeaderMode: false,
                pageData: {
                    selectionText: clipboardText.trim()
                }
            });

            messenger.windows.create({
                url: "trigger_popup.html",
                type: "popup",
                width: 500,
                height: 700
            });
            window.close();
        } catch (err) {
            console.error("Clipboard read failed:", err);
            alert("Could not read clipboard. Ensure you have copied text.");
        }
    });
});
