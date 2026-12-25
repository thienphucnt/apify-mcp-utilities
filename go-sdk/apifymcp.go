// Package apifymcp provides a zero-dependency Go 1.21+ client for all five
// Apify MCP Utilities Actors (batch REST runs pinned to 256 MB and Standby
// Streamable HTTP MCP endpoints).
package apifymcp

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"sync/atomic"
	"time"
)

const (
	SlugShopifyCatalog = "shopify-catalog-techstack-mcp"
	SlugSaaSPricing    = "saas-pricing-changelog-monitor"
	SlugOpenAPIDiff    = "openapi-docs-diff-mcp"
	SlugStatusPageSLA  = "status-page-sla-monitor"
	SlugRegulatoryFeed = "regulatory-feed-structurer"

	DefaultBaseURL  = "https://api.apify.com/v2"
	DefaultMemoryMB = 256
)

// ActorSlugs lists all five supported utility Actor slugs.
var ActorSlugs = []string{
	SlugShopifyCatalog,
	SlugSaaSPricing,
	SlugOpenAPIDiff,
	SlugStatusPageSLA,
	SlugRegulatoryFeed,
}

// ActorEndpoint describes the Apify Store, REST API, and Standby MCP URLs for an Actor.
type ActorEndpoint struct {
	Slug       string
	APIActorID string
	StoreURL   string
	MCPURL     string
	HealthURL  string
}

// ActorEndpoints maps each Actor slug to its live endpoints.
var ActorEndpoints = map[string]ActorEndpoint{
	SlugShopifyCatalog: newEndpoint(SlugShopifyCatalog),
	SlugSaaSPricing:    newEndpoint(SlugSaaSPricing),
	SlugOpenAPIDiff:    newEndpoint(SlugOpenAPIDiff),
	SlugStatusPageSLA:  newEndpoint(SlugStatusPageSLA),
	SlugRegulatoryFeed: newEndpoint(SlugRegulatoryFeed),
}

func newEndpoint(slug string) ActorEndpoint {
	return ActorEndpoint{
		Slug:       slug,
		APIActorID: "thienphucnt~" + slug,
		StoreURL:   "https://apify.com/thienphucnt/" + slug,
		MCPURL:     "https://thienphucnt--" + slug + ".apify.actor/mcp",
		HealthURL:  "https://thienphucnt--" + slug + ".apify.actor/health",
	}
}

// APIError represents an HTTP or JSON-RPC error returned by Apify or an MCP endpoint.
type APIError struct {
	Message             string
	StatusCode          int
	RPCCode             int
	RetryAfterSeconds   int
	SessionLimitReached bool
	Details             any
}

func (e *APIError) Error() string {
	if e.RPCCode != 0 {
		return fmt.Sprintf("MCP JSON-RPC error (%d): %s", e.RPCCode, e.Message)
	}
	if e.StatusCode != 0 {
		return fmt.Sprintf("Apify HTTP error (%d): %s", e.StatusCode, e.Message)
	}
	return e.Message
}

// Option configures a Client instance.
type Option func(*Client)

// WithToken sets the Apify API token explicitly instead of reading APIFY_TOKEN.
func WithToken(token string) Option {
	return func(c *Client) {
		c.token = strings.TrimSpace(token)
	}
}

// WithBaseURL overrides the Apify REST API base URL (useful for testing).
func WithBaseURL(baseURL string) Option {
	return func(c *Client) {
		c.baseURL = strings.TrimRight(strings.TrimSpace(baseURL), "/")
	}
}

// WithMemoryMB sets the default memory allocation in MB for batch runs (default 256).
func WithMemoryMB(memoryMB int) Option {
	return func(c *Client) {
		if memoryMB > 0 {
			c.memoryMB = memoryMB
		}
	}
}

// WithHTTPClient provides a custom *http.Client.
func WithHTTPClient(httpClient *http.Client) Option {
	return func(c *Client) {
		if httpClient != nil {
			c.httpClient = httpClient
		}
	}
}

// Client calls Apify batch REST endpoints and Standby Streamable HTTP MCP servers.
type Client struct {
	token      string
	baseURL    string
	memoryMB   int
	httpClient *http.Client
	endpoints  map[string]ActorEndpoint
	nextRPCID  atomic.Int64
}

// NewClient constructs a Client, falling back to the APIFY_TOKEN environment variable.
func NewClient(opts ...Option) (*Client, error) {
	c := &Client{
		token:      strings.TrimSpace(os.Getenv("APIFY_TOKEN")),
		baseURL:    DefaultBaseURL,
		memoryMB:   DefaultMemoryMB,
		httpClient: &http.Client{Timeout: 30 * time.Second},
		endpoints:  make(map[string]ActorEndpoint, len(ActorEndpoints)),
	}
	for k, v := range ActorEndpoints {
		c.endpoints[k] = v
	}
	for _, opt := range opts {
		opt(c)
	}
	if c.token == "" {
		return nil, errors.New("APIFY_TOKEN is required (pass WithToken or set APIFY_TOKEN)")
	}
	return c, nil
}

// WithEndpointOverride replaces the endpoint URLs for a single Actor slug (useful in tests).
func (c *Client) WithEndpointOverride(slug string, ep ActorEndpoint) {
	c.endpoints[slug] = ep
}

func isHTTPURL(raw any) bool {
	s, ok := raw.(string)
	if !ok || strings.TrimSpace(s) == "" {
		return false
	}
	u, err := url.Parse(strings.TrimSpace(s))
	if err != nil {
		return false
	}
	return (u.Scheme == "http" || u.Scheme == "https") && u.Host != ""
}

func asStringSlice(raw any) ([]string, bool) {
	switch v := raw.(type) {
	case []string:
		return v, true
	case []any:
		out := make([]string, 0, len(v))
		for _, item := range v {
			s, ok := item.(string)
			if !ok {
				return nil, false
			}
			out = append(out, s)
		}
		return out, true
	default:
		return nil, false
	}
}

// ValidateActorInput validates Actor payloads locally before issuing network requests.
func ValidateActorInput(slug string, payload map[string]any) error {
	if _, ok := ActorEndpoints[slug]; !ok {
		return fmt.Errorf("unknown actor slug: %s", slug)
	}
	if payload == nil {
		return errors.New("input payload must not be nil")
	}

	switch slug {
	case SlugShopifyCatalog:
		urls, ok := asStringSlice(payload["storeUrls"])
		if !ok || len(urls) < 1 || len(urls) > 20 {
			return errors.New("storeUrls must contain 1 to 20 URLs")
		}
		for _, u := range urls {
			if !isHTTPURL(u) {
				return errors.New("every item in storeUrls must be a valid http/https URL")
			}
		}

	case SlugSaaSPricing:
		rawTargets, ok := payload["targets"].([]any)
		if !ok {
			if mapTargets, okMap := payload["targets"].([]map[string]any); okMap {
				if len(mapTargets) < 1 || len(mapTargets) > 20 {
					return errors.New("targets must contain 1 to 20 objects")
				}
				for _, t := range mapTargets {
					domain, _ := t["domain"].(string)
					if strings.TrimSpace(domain) == "" {
						return errors.New("each target must include a non-empty domain string")
					}
				}
				return nil
			}
			return errors.New("targets must contain 1 to 20 objects")
		}
		if len(rawTargets) < 1 || len(rawTargets) > 20 {
			return errors.New("targets must contain 1 to 20 objects")
		}
		for _, item := range rawTargets {
			t, ok := item.(map[string]any)
			if !ok {
				return errors.New("each target must be an object")
			}
			domain, _ := t["domain"].(string)
			if strings.TrimSpace(domain) == "" {
				return errors.New("each target must include a non-empty domain string")
			}
		}

	case SlugOpenAPIDiff:
		specContent, _ := payload["specContent"].(string)
		if !isHTTPURL(payload["specUrl"]) && strings.TrimSpace(specContent) == "" {
			return errors.New("provide either a valid specUrl or non-empty specContent")
		}

	case SlugStatusPageSLA:
		urls, ok := asStringSlice(payload["statusUrls"])
		if !ok || len(urls) < 1 || len(urls) > 25 {
			return errors.New("statusUrls must contain 1 to 25 URLs")
		}
		for _, u := range urls {
			if !isHTTPURL(u) {
				return errors.New("every item in statusUrls must be a valid http/https URL")
			}
		}

	case SlugRegulatoryFeed:
		if sourceRaw, exists := payload["source"]; exists && sourceRaw != nil {
			source, _ := sourceRaw.(string)
			if source != "auto" && source != "federal_register" && source != "sec_edgar" {
				return errors.New("source must be 'auto', 'federal_register', or 'sec_edgar'")
			}
		}
		if maxRaw, exists := payload["maxItems"]; exists && maxRaw != nil {
			switch v := maxRaw.(type) {
			case int:
				if v < 1 || v > 100 {
					return errors.New("maxItems must be between 1 and 100")
				}
			case float64:
				if v < 1 || v > 100 || v != float64(int(v)) {
					return errors.New("maxItems must be an integer between 1 and 100")
				}
			default:
				return errors.New("maxItems must be an integer between 1 and 100")
			}
		}
	}

	return nil
}

// ParseSSEOrJSON parses either a plain JSON object or a Streamable HTTP SSE stream.
func ParseSSEOrJSON(raw []byte, contentType string) (map[string]any, error) {
	text := strings.TrimSpace(string(raw))
	if text == "" {
		return nil, &APIError{Message: "empty response body from MCP server"}
	}

	isSSE := strings.Contains(strings.ToLower(contentType), "text/event-stream") ||
		strings.HasPrefix(text, "event:") ||
		strings.HasPrefix(text, "data:")

	if !isSSE {
		var parsed map[string]any
		if err := json.Unmarshal([]byte(text), &parsed); err != nil {
			return nil, fmt.Errorf("invalid JSON response from MCP server: %w", err)
		}
		return parsed, nil
	}

	var lastFrame map[string]any
	for _, line := range strings.Split(text, "\n") {
		trimmed := strings.TrimSpace(line)
		if !strings.HasPrefix(trimmed, "data:") {
			continue
		}
		dataStr := strings.TrimSpace(strings.TrimPrefix(trimmed, "data:"))
		if dataStr == "" || dataStr == "[DONE]" {
			continue
		}
		var frame map[string]any
		if err := json.Unmarshal([]byte(dataStr), &frame); err == nil && frame != nil {
			lastFrame = frame
		}
	}

	if lastFrame == nil {
		return nil, &APIError{Message: "no JSON data frames found in SSE response"}
	}
	return lastFrame, nil
}

// RunActor executes a synchronous batch run pinned to memoryMB (default 256 MB)
// and returns the resulting dataset items.
func (c *Client) RunActor(ctx context.Context, slug string, payload map[string]any, memoryMB ...int) ([]map[string]any, error) {
	if err := ValidateActorInput(slug, payload); err != nil {
		return nil, err
	}
	ep, ok := c.endpoints[slug]
	if !ok {
		return nil, fmt.Errorf("unknown actor slug: %s", slug)
	}
	mem := c.memoryMB
	if len(memoryMB) > 0 && memoryMB[0] > 0 {
		mem = memoryMB[0]
	}

	bodyBytes, err := json.Marshal(payload)
	if err != nil {
		return nil, fmt.Errorf("marshal input payload: %w", err)
	}

	endpointURL := fmt.Sprintf("%s/acts/%s/run-sync-get-dataset-items?memory=%d", c.baseURL, ep.APIActorID, mem)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpointURL, bytes.NewReader(bodyBytes))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+c.token)
	req.Header.Set("Content-Type", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	raw, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, &APIError{
			Message:    string(raw),
			StatusCode: resp.StatusCode,
			Details:    string(raw),
		}
	}

	var items []map[string]any
	if err := json.Unmarshal(raw, &items); err != nil {
		return nil, &APIError{
			Message:    fmt.Sprintf("expected JSON array from dataset items endpoint: %v", err),
			StatusCode: resp.StatusCode,
			Details:    string(raw),
		}
	}
	return items, nil
}

// RunShopifyCatalog runs shopify-catalog-techstack-mcp synchronously.
func (c *Client) RunShopifyCatalog(ctx context.Context, payload map[string]any, memoryMB ...int) ([]map[string]any, error) {
	return c.RunActor(ctx, SlugShopifyCatalog, payload, memoryMB...)
}

// RunSaaSPricing runs saas-pricing-changelog-monitor synchronously.
func (c *Client) RunSaaSPricing(ctx context.Context, payload map[string]any, memoryMB ...int) ([]map[string]any, error) {
	return c.RunActor(ctx, SlugSaaSPricing, payload, memoryMB...)
}

// RunOpenAPIDiff runs openapi-docs-diff-mcp synchronously.
func (c *Client) RunOpenAPIDiff(ctx context.Context, payload map[string]any, memoryMB ...int) ([]map[string]any, error) {
	return c.RunActor(ctx, SlugOpenAPIDiff, payload, memoryMB...)
}

// RunStatusPageSLA runs status-page-sla-monitor synchronously.
func (c *Client) RunStatusPageSLA(ctx context.Context, payload map[string]any, memoryMB ...int) ([]map[string]any, error) {
	return c.RunActor(ctx, SlugStatusPageSLA, payload, memoryMB...)
}

// RunRegulatoryFeed runs regulatory-feed-structurer synchronously.
func (c *Client) RunRegulatoryFeed(ctx context.Context, payload map[string]any, memoryMB ...int) ([]map[string]any, error) {
	return c.RunActor(ctx, SlugRegulatoryFeed, payload, memoryMB...)
}

// CheckHealth queries the Standby /health endpoint for an Actor.
func (c *Client) CheckHealth(ctx context.Context, slug string) (map[string]any, error) {
	ep, ok := c.endpoints[slug]
	if !ok {
		return nil, fmt.Errorf("unknown actor slug: %s", slug)
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, ep.HealthURL, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/json")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	raw, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, &APIError{
			Message:    string(raw),
			StatusCode: resp.StatusCode,
			Details:    string(raw),
		}
	}

	var parsed map[string]any
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return nil, err
	}
	return parsed, nil
}

func (c *Client) rpc(ctx context.Context, slug, method string, params map[string]any) (map[string]any, error) {
	ep, ok := c.endpoints[slug]
	if !ok {
		return nil, fmt.Errorf("unknown actor slug: %s", slug)
	}

	if params == nil {
		params = map[string]any{}
	}
	rpcID := c.nextRPCID.Add(1)
	reqBody, err := json.Marshal(map[string]any{
		"jsonrpc": "2.0",
		"id":      rpcID,
		"method":  method,
		"params":  params,
	})
	if err != nil {
		return nil, err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, ep.MCPURL, bytes.NewReader(reqBody))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+c.token)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json, text/event-stream")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	raw, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, &APIError{
			Message:    string(raw),
			StatusCode: resp.StatusCode,
			Details:    string(raw),
		}
	}

	parsed, err := ParseSSEOrJSON(raw, resp.Header.Get("Content-Type"))
	if err != nil {
		return nil, err
	}

	if rpcErr, ok := parsed["error"].(map[string]any); ok {
		apiErr := &APIError{
			StatusCode: resp.StatusCode,
			Details:    rpcErr,
		}
		if msg, ok := rpcErr["message"].(string); ok {
			apiErr.Message = msg
		} else {
			apiErr.Message = "unknown JSON-RPC error"
		}
		if codeFloat, ok := rpcErr["code"].(float64); ok {
			apiErr.RPCCode = int(codeFloat)
		}
		if data, ok := rpcErr["data"].(map[string]any); ok {
			apiErr.Details = data
			if retryFloat, ok := data["retryAfterSeconds"].(float64); ok {
				apiErr.RetryAfterSeconds = int(retryFloat)
			}
			if sessionLimited, ok := data["sessionLimitReached"].(bool); ok {
				apiErr.SessionLimitReached = sessionLimited
			}
		}
		return nil, apiErr
	}

	if result, ok := parsed["result"].(map[string]any); ok {
		return result, nil
	}
	return map[string]any{}, nil
}

// Initialize sends an MCP initialize request to the Standby /mcp endpoint.
func (c *Client) Initialize(ctx context.Context, slug string) (map[string]any, error) {
	return c.rpc(ctx, slug, "initialize", map[string]any{
		"protocolVersion": "2024-11-05",
		"capabilities":    map[string]any{},
		"clientInfo": map[string]any{
			"name":    "apify-mcp-utilities-go",
			"version": "0.1.0",
		},
	})
}

// ListTools lists all MCP tools exposed by the Actor's Standby /mcp server.
func (c *Client) ListTools(ctx context.Context, slug string) ([]map[string]any, error) {
	result, err := c.rpc(ctx, slug, "tools/list", map[string]any{})
	if err != nil {
		return nil, err
	}
	rawTools, ok := result["tools"].([]any)
	if !ok {
		return []map[string]any{}, nil
	}
	tools := make([]map[string]any, 0, len(rawTools))
	for _, item := range rawTools {
		if m, ok := item.(map[string]any); ok {
			tools = append(tools, m)
		}
	}
	return tools, nil
}

// CallTool invokes a named MCP tool on the Actor's Standby /mcp server.
func (c *Client) CallTool(ctx context.Context, slug, toolName string, arguments map[string]any) (map[string]any, error) {
	if strings.TrimSpace(toolName) == "" {
		return nil, errors.New("toolName is required")
	}
	if arguments == nil {
		arguments = map[string]any{}
	}
	return c.rpc(ctx, slug, "tools/call", map[string]any{
		"name":      toolName,
		"arguments": arguments,
	})
}
