package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestLoad(t *testing.T) {
	for name, tc := range map[string]struct {
		json string
		ok   bool
	}{
		"complete":  {`{"tenantId":"a","endpoint":"https://example.com"}`, true},
		"no tenant": {`{"endpoint":"https://example.com"}`, false},
		"not json":  {`tenant=a`, false},
	} {
		p := filepath.Join(t.TempDir(), "agent.json")
		if err := os.WriteFile(p, []byte(tc.json), 0o600); err != nil {
			t.Fatal(err)
		}
		if _, err := load(p); (err == nil) != tc.ok {
			t.Errorf("%s: err = %v", name, err)
		}
	}
}
