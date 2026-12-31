package apifymcp

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestNewClientRequiresToken(t *testing.T) {
	t.Setenv("APIFY_TOKEN", "")
	_, err := NewClient()
	if err == nil {
		t.Fatal("expected error when APIFY_TOKEN is missing")
	}
}

func TestValidateActorInput(t *testing.T) {
	validCases := []struct {
		slug    string
		payload map[string]any
	}{
		{SlugShopifyCatalog, map[string]any{"storeUrls": []string{"https://allbirds.com"}}},
		{SlugSaaSPricing, map[string]any{"targets": []map[string]any{{"domain": "linear.app"}}}},
		{SlugOpenAPIDiff, map[string]any{"specUrl": "https://petstore3.swagger.io/api/v3/openapi.json"}},
		{SlugStatusPageSLA, map[string]any{"statusUrls": []string{"https://www.githubstatus.com"}}},
		{SlugRegulatoryFeed, map[string]any{"source": "auto", "maxItems": 10}},
	}

	for _, tc := range validCases {
		if err := ValidateActorInput(tc.slug, tc.payload); err != nil {
			t.Fatalf("expected valid input for %s, got %v", tc.slug, err)
		}
	}

	if err := ValidateActorInput("unknown-actor", map[string]any{}); err == nil {
		t.Fatal("expected error for unknown actor slug")
	}
	if err := ValidateActorInput(SlugShopifyCatalog, map[string]any{"storeUrls": []string{"ftp://bad"}}); err == nil {
		t.Fatal("expected error for non-http storeUrl")
	}
	if err := ValidateActorInput(SlugRegulatoryFeed, map[string]any{"maxItems": 200}); err == nil {
		t.Fatal("expected error for maxItems > 100")
	}
}

func TestRunActorPinnedMemoryAndBearerAuth(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			t.Fatalf("expected POST, got %s", r.Method)
		}
		if r.URL.Path != "/acts/thienphucnt~status-page-sla-monitor/run-sync-get-dataset-items" {
			t.Fatalf("unexpected path: %s", r.URL.Path)
		}
		if r.URL.Query().Get("memory") != "256" {
			t.Fatalf("expected memory=256, got %q", r.URL.Query().Get("memory"))
		}
		if r.Header.Get("Authorization") != "Bearer test-token" {
			t.Fatalf("unexpected Authorization header: %q", r.Header.Get("Authorization"))
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`[{"provider":"github","status":"operational"}]`))
	}))
	defer srv.Close()

	client, err := NewClient(WithToken("test-token"), WithBaseURL(srv.URL))
	if err != nil {
		t.Fatalf("NewClient failed: %v", err)
	}

	items, err := client.RunStatusPageSLA(context.Background(), map[string]any{
		"statusUrls": []string{"https://www.githubstatus.com"},
	})
	if err != nil {
		t.Fatalf("RunStatusPageSLA failed: %v", err)
	}
	if len(items) != 1 || items[0]["provider"] != "github" {
		t.Fatalf("unexpected items: %#v", items)
	}
}

func TestCheckHealthAndMCPListToolsSSE(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/health":
			if r.Method != http.MethodGet {
				t.Fatalf("expected GET /health, got %s", r.Method)
			}
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write([]byte(`{"status":"ok","server":"openapi-docs-diff-mcp"}`))

		case "/mcp":
			if r.Header.Get("Authorization") != "Bearer test-token" {
				t.Fatalf("missing bearer header on /mcp")
			}
			var body map[string]any
			if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
				t.Fatalf("decode MCP body: %v", err)
			}
			if body["method"] == "tools/list" {
				w.Header().Set("Content-Type", "text/event-stream")
				_, _ = w.Write([]byte("event: message\ndata: {\"jsonrpc\":\"2.0\",\"id\":1,\"result\":{\"tools\":[{\"name\":\"summarize_openapi_spec\"}]}}\n\n"))
				return
			}
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write([]byte(`{"jsonrpc":"2.0","id":2,"error":{"code":-32029,"message":"Rate limit exceeded","data":{"retryAfterSeconds":12,"sessionLimitReached":false}}}`))

		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer srv.Close()

	client, err := NewClient(WithToken("test-token"))
	if err != nil {
		t.Fatalf("NewClient failed: %v", err)
	}
	client.WithEndpointOverride(SlugOpenAPIDiff, ActorEndpoint{
		Slug:       SlugOpenAPIDiff,
		APIActorID: "thienphucnt~" + SlugOpenAPIDiff,
		MCPURL:     srv.URL + "/mcp",
		HealthURL:  srv.URL + "/health",
	})

	health, err := client.CheckHealth(context.Background(), SlugOpenAPIDiff)
	if err != nil || health["status"] != "ok" {
		t.Fatalf("CheckHealth failed: %v %#v", err, health)
	}

	tools, err := client.ListTools(context.Background(), SlugOpenAPIDiff)
	if err != nil {
		t.Fatalf("ListTools failed: %v", err)
	}
	if len(tools) != 1 || tools[0]["name"] != "summarize_openapi_spec" {
		t.Fatalf("unexpected tools: %#v", tools)
	}

	_, err = client.CallTool(context.Background(), SlugOpenAPIDiff, "summarize_openapi_spec", map[string]any{
		"specUrl": "https://petstore3.swagger.io/api/v3/openapi.json",
	})
	var apiErr *APIError
	if !errors.As(err, &apiErr) {
		t.Fatalf("expected *APIError, got %T (%v)", err, err)
	}
	if apiErr.RPCCode != -32029 || apiErr.RetryAfterSeconds != 12 {
		t.Fatalf("unexpected rate limit error fields: %+v", apiErr)
	}
	if !strings.Contains(apiErr.Error(), "-32029") {
		t.Fatalf("expected -32029 in error string, got %q", apiErr.Error())
	}
}
