# Thunderbird Sieve Trigger Add-on

A Thunderbird extension (for v115+) that allows you to easily generate Sieve scripts directly from your emails to block unwanted senders, domains, or specific subjects.

## Features
- **Context Menu Integration:** Right-click on any email in your message list, any selected text, or any hyperlink within an email to mark it as a "Sieve Trigger".
- **Smart Extraction:** Automatically extract email addresses and domains from text selections or links. Cleans up `mailto:` links automatically.
- **Header Parsing:** When used from the message list, automatically parses the `From`, `To`, `Cc`, and `Subject` fields to choose from.
- **Custom Reject Messages:** Define custom reject messages that are saved persistently in a JSON file alongside your Sieve file.
- **Sieve File Append:** Rules are automatically and safely appended to your specified `.sieve` file, avoiding overwrites of your existing configurations.
- **Clipboard Trigger:** Create a new Sieve rule directly from whatever text you have currently copied to your clipboard via the toolbar icon.

## Installation

This add-on utilizes the privileged **Thunderbird Experiment API** to access the local file system in order to directly append rules to your Sieve files. It requires full permissions to operate.

1. Download or clone this repository to your local machine.
2. Open Thunderbird and go to **Add-ons and Themes**.
3. Click the gear icon ⚙️ and select **Debug Add-ons**.
4. Click **Load Temporary Add-on...**
5. Select the `manifest.json` file from the downloaded repository.
6. A "Sieve Trigger Setup" tab will immediately open, prompting you to select the folder where your `rules.sieve` file should be stored.

## Usage

* **From the Message List:** Right-click an email in the thread pane and select **Mark as Sieve Trigger** to build a rule based on the sender, subject, or recipient.
* **From an Email Body:** Highlight text, or right-click a link/email address, and select **Mark as Sieve Trigger** to build a rule based on that specific content.
* **From the Toolbar:** Click the Sieve Trigger icon in your toolbar to instantly create a trigger from your clipboard contents, or to change your target Sieve folder.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
