// Mocking the Sieve generation logic from background.js for testing
function generateSieveContent(triggers) {
    let sieveContent = 'require ["reject", "body"];\n\n';

    for (const trigger of triggers) {
        sieveContent += `# Trigger: ${trigger.text}\n`;
        sieveContent += `if body :contains "${trigger.text}" {\n`;
        sieveContent += `    reject "${trigger.rejectMessage}";\n`;
        sieveContent += `    stop;\n`;
        sieveContent += `}\n\n`;
    }
    return sieveContent;
}

const testTriggers = [
    { text: "spam keyword", rejectMessage: "We don't like spam here." },
    { text: "another trigger", rejectMessage: "Policy violation." }
];

const result = generateSieveContent(testTriggers);
console.log("Generated Sieve Content:\n");
console.log(result);

if (result.includes('reject "We don\'t like spam here."') && result.includes('if body :contains "another trigger"')) {
    console.log("Verification SUCCESS: Sieve syntax matches expected patterns.");
} else {
    console.error("Verification FAILED: Sieve content is incorrect.");
    process.exit(1);
}
