package service

import "testing"

func TestValidateNotificationRuleTemplate(t *testing.T) {
	tests := []struct {
		name      string
		eventType string
		template  string
		wantErr   bool
	}{
		{
			name:      "valid new chapter",
			eventType: "new_chapter",
			template:  "Chương mới: {{series}} — Chương {{chapter_number}}",
		},
		{
			name:      "valid series completed",
			eventType: "series_completed",
			template:  "{{series}} đã hoàn thành",
		},
		{
			name:      "unknown variable",
			eventType: "new_chapter",
			template:  "{{chapter}} mới",
			wantErr:   true,
		},
		{
			name:      "chapter number on completed rule",
			eventType: "series_completed",
			template:  "Chương {{chapter_number}}",
			wantErr:   true,
		},
		{
			name:      "spaces inside braces",
			eventType: "new_chapter",
			template:  "{{ series }}",
			wantErr:   true,
		},
		{
			name:      "empty placeholder",
			eventType: "new_chapter",
			template:  "Xin chào {{}}",
			wantErr:   true,
		},
		{
			name:      "malformed unclosed",
			eventType: "new_chapter",
			template:  "Chương {{series",
			wantErr:   true,
		},
		{
			name:      "plain text ok",
			eventType: "new_chapter",
			template:  "Chương mới đã ra!",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			err := ValidateNotificationRuleTemplate(tt.eventType, tt.template)
			if tt.wantErr && err == nil {
				t.Fatalf("expected error, got nil")
			}
			if !tt.wantErr && err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
		})
	}
}
