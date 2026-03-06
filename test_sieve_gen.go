package main

import (
	"fmt"
	"strings"
)

type Trigger struct {
	Text          string
	RejectMessage string
}

func generateSieveContent(triggers []Trigger) string {
	var sb strings.Builder
	sb.WriteString("require [\"reject\", \"body\"];\n\n")

	for _, trigger := range triggers {
		sb.WriteString(fmt.Sprintf("# Trigger: %s\n", trigger.Text))
		sb.WriteString(fmt.Sprintf("if anyof (body :contains \"%s\",\n", trigger.Text))
		sb.WriteString(fmt.Sprintf("          header :contains [\"Subject\", \"From\", \"To\", \"Cc\"] \"%s\") {\n", trigger.Text))
		sb.WriteString(fmt.Sprintf("    reject \"%s\";\n", trigger.RejectMessage))
		sb.WriteString("    stop;\n")
		sb.WriteString("}\n\n")
	}
	return sb.String()
}

func main() {
	testTriggers := []Trigger{
		{Text: "spam keyword", RejectMessage: "We don't like spam here."},
		{Text: "another trigger", RejectMessage: "Policy violation."},
	}

	result := generateSieveContent(testTriggers)
	fmt.Println("Generated Sieve Content:\n")
	fmt.Println(result)

	success := true
	if !strings.Contains(result, "reject \"We don't like spam here.\"") {
		fmt.Println("Error: Missing reject message 1")
		success = false
	}
	if !strings.Contains(result, "header :contains [\"Subject\", \"From\", \"To\", \"Cc\"] \"another trigger\"") {
		fmt.Println("Error: Missing header check for trigger 2")
		success = false
	}

	if success {
		fmt.Println("\nVerification SUCCESS: Sieve syntax matches expected patterns (including header support).")
	} else {
		fmt.Println("\nVerification FAILED: Content mismatch.")
	}
}
