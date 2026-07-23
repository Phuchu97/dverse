package service

import (
	"fmt"
	"regexp"
	"strings"
)

var notificationPlaceholderRe = regexp.MustCompile(`\{\{([^}]*)\}\}`)

var notificationRuleAllowedVars = map[string]map[string]struct{}{
	"new_chapter": {
		"series":         {},
		"chapter_number": {},
	},
	"series_completed": {
		"series": {},
	},
}

var notificationVarNameRe = regexp.MustCompile(`^[a-z][a-z0-9_]*$`)

// ValidateNotificationRuleTemplate checks that all {{placeholders}} in a template
// use supported variable names for the given event type.
func ValidateNotificationRuleTemplate(eventType, template string) error {
	allowed, ok := notificationRuleAllowedVars[eventType]
	if !ok {
		return fmt.Errorf("unknown notification rule event type: %s", eventType)
	}

	for _, match := range notificationPlaceholderRe.FindAllStringSubmatch(template, -1) {
		raw := match[1]
		name := strings.TrimSpace(raw)
		if name == "" {
			return fmt.Errorf("invalid template placeholder: empty {{}}")
		}
		if raw != name {
			return fmt.Errorf("invalid template placeholder: {{%s}} (no spaces inside braces)", raw)
		}
		if !notificationVarNameRe.MatchString(name) {
			return fmt.Errorf("invalid template placeholder: {{%s}}", raw)
		}
		if _, known := allowed[name]; !known {
			return fmt.Errorf(
				"unknown template variable {{%s}} for %s; allowed: %s",
				name,
				eventType,
				formatAllowedVars(allowed),
			)
		}
	}

	remainder := notificationPlaceholderRe.ReplaceAllString(template, "")
	if strings.Contains(remainder, "{{") {
		return fmt.Errorf("invalid template placeholder syntax (unclosed or malformed {{...}})")
	}

	return nil
}

func formatAllowedVars(allowed map[string]struct{}) string {
	names := make([]string, 0, len(allowed))
	for name := range allowed {
		names = append(names, "{{"+name+"}}")
	}
	// stable order for tests/errors
	if len(names) == 2 {
		if names[0] > names[1] {
			names[0], names[1] = names[1], names[0]
		}
	}
	return strings.Join(names, ", ")
}
