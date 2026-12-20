package main

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestDirectAndGatewayRoutesAreIsolated(t *testing.T) {
	s, _ := newTestServer(t)
	direct := newRouter(s, nil, false, "", t.TempDir(), "", "")
	gateway := fnOSGatewayProxy("/app/techfunway-bookmarks", newRouter(s, nil, true, "/app/techfunway-bookmarks", t.TempDir(), "", ""))
	for _, tc := range []struct {
		name   string
		h      http.Handler
		path   string
		method string
		want   int
	}{
		{"direct health", direct, "/api/health", http.MethodGet, 200},
		{"direct fnos login absent", direct, "/api/auth/fnos/login", http.MethodPost, 404},
		{"direct trampoline absent", direct, "/fnos-entry.html", http.MethodPost, 404},
		{"direct gateway absent", direct, "/app/techfunway-bookmarks/api/health", http.MethodGet, 404},
		{"gateway direct API absent", gateway, "/api/health", http.MethodGet, 404},
		{"gateway health", gateway, "/app/techfunway-bookmarks/api/health", http.MethodGet, 200},
		{"gateway fnos login requires identity", gateway, "/app/techfunway-bookmarks/api/auth/fnos/login", http.MethodPost, 401},
	} {
		t.Run(tc.name, func(t *testing.T) {
			rec := httptest.NewRecorder()
			tc.h.ServeHTTP(rec, httptest.NewRequest(tc.method, tc.path, nil))
			if rec.Code != tc.want {
				t.Fatalf("status=%d want=%d body=%s", rec.Code, tc.want, rec.Body.String())
			}
		})
	}
}

func TestStripGatewayHeaders(t *testing.T) {
	h := stripGatewayHeaders(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		for _, name := range []string{"X-Trim-Userid", "X-Trim-Username", "X-Trim-Isadmin"} {
			if r.Header.Get(name) != "" {
				t.Errorf("%s survived", name)
			}
		}
		w.WriteHeader(http.StatusNoContent)
	}))
	req := httptest.NewRequest(http.MethodGet, "/api/health", nil)
	req.Header.Set("X-Trim-Userid", "1")
	req.Header.Set("X-Trim-Username", "forged")
	req.Header.Set("X-Trim-Isadmin", "true")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusNoContent {
		t.Fatalf("status=%d", rec.Code)
	}
}
