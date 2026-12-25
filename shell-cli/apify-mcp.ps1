<#
.SYNOPSIS
Zero-dependency PowerShell 5.1+ / 7+ CLI wrapper for Apify MCP Utilities (batch + Standby MCP).
Uses Authorization: Bearer $env:APIFY_TOKEN headers (never query-string tokens).
#>
[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [string]$Command = "help",

    [Parameter(Position = 1)]
    [string]$Actor = "",

    [Parameter(Position = 2)]
    [string]$Target = "",

    [Parameter(Position = 3)]
    [string]$JsonArgs = "",

    [int]$Memory = 256
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

$ApiBase = if ($env:APIFY_BASE_URL) { $env:APIFY_BASE_URL.TrimEnd("/") } else { "https://api.apify.com" }

function Show-Usage {
    @"
Usage:
  apify-mcp.ps1 actors
  apify-mcp.ps1 health <actor>
  apify-mcp.ps1 tools-list <actor>
  apify-mcp.ps1 tools-call <actor> <tool_name> [json_args_or_@file]
  apify-mcp.ps1 batch <actor> [json_input_or_@file] [-Memory 256]

Actors (full slug or short alias):
  shopify     -> shopify-catalog-techstack-mcp
  saas        -> saas-pricing-changelog-monitor
  openapi     -> openapi-docs-diff-mcp
  status      -> status-page-sla-monitor
  regulatory  -> regulatory-feed-structurer

Environment:
  APIFY_TOKEN     Required for tools-list, tools-call, and batch
  APIFY_BASE_URL  Default: https://api.apify.com
  APIFY_MCP_URL   Optional override for /mcp and /health base URL
"@
}

function Resolve-ActorSlug {
    param([string]$Name)
    switch ($Name) {
        { $_ -in @("shopify", "shopify-catalog-techstack-mcp") } { return "shopify-catalog-techstack-mcp" }
        { $_ -in @("saas", "saas-pricing-changelog-monitor") } { return "saas-pricing-changelog-monitor" }
        { $_ -in @("openapi", "openapi-docs-diff-mcp") } { return "openapi-docs-diff-mcp" }
        { $_ -in @("status", "status-page-sla-monitor") } { return "status-page-sla-monitor" }
        { $_ -in @("regulatory", "regulatory-feed-structurer") } { return "regulatory-feed-structurer" }
        default { throw "Unknown actor: $Name" }
    }
}

function Get-DefaultBatchInput {
    param([string]$Slug)
    switch ($Slug) {
        "shopify-catalog-techstack-mcp" { return '{"storeUrl":"https://allbirds.com","maxProducts":5,"detectTechStack":true}' }
        "saas-pricing-changelog-monitor" { return '{"urls":["https://linear.app/pricing"],"mode":"pricing"}' }
        "openapi-docs-diff-mcp" { return '{"mode":"summarize","specUrl":"https://petstore3.swagger.io/api/v3/openapi.json"}' }
        "status-page-sla-monitor" { return '{"statusUrls":["https://www.githubstatus.com/api/v2/summary.json"]}' }
        "regulatory-feed-structurer" { return '{"sources":["federal_register"],"maxItems":5}' }
        default { return "{}" }
    }
}

function Read-JsonPayload {
    param([string]$Raw, [string]$Fallback = "{}")
    if ([string]::IsNullOrWhiteSpace($Raw)) {
        return $Fallback
    }
    if ($Raw.StartsWith("@")) {
        $filePath = $Raw.Substring(1)
        if (-not (Test-Path -LiteralPath $filePath)) {
            throw "File not found: $filePath"
        }
        return (Get-Content -LiteralPath $filePath -Raw -Encoding UTF8)
    }
    return $Raw
}

function Get-McpBaseUrl {
    param([string]$Slug)
    if ($env:APIFY_MCP_URL) {
        return $env:APIFY_MCP_URL.TrimEnd("/")
    }
    return "https://thienphucnt--$Slug.apify.actor"
}

function Require-Token {
    if ([string]::IsNullOrWhiteSpace($env:APIFY_TOKEN)) {
        throw "APIFY_TOKEN environment variable is required."
    }
}

function Parse-McpResponse {
    param([string]$Body)
    $trimmed = $Body.Trim()
    if ($trimmed.StartsWith("data:") -or $trimmed.Contains("`ndata:")) {
        $lines = $trimmed -split "`r?`n"
        $dataLines = @()
        foreach ($line in $lines) {
            if ($line.StartsWith("data:")) {
                $dataLines += $line.Substring(5).Trim()
            }
        }
        if ($dataLines.Count -gt 0) {
            return ($dataLines[$dataLines.Count - 1])
        }
    }
    return $trimmed
}

switch ($Command) {
    { $_ -in @("help", "-h", "--help") } {
        Show-Usage
        exit 0
    }
    "actors" {
        @(
            "shopify-catalog-techstack-mcp",
            "saas-pricing-changelog-monitor",
            "openapi-docs-diff-mcp",
            "status-page-sla-monitor",
            "regulatory-feed-structurer"
        ) | ForEach-Object { Write-Output $_ }
        exit 0
    }
    "health" {
        if ([string]::IsNullOrWhiteSpace($Actor)) { throw "Actor argument is required." }
        $slug = Resolve-ActorSlug -Name $Actor
        $base = Get-McpBaseUrl -Slug $slug
        $headers = @{}
        if ($env:APIFY_TOKEN) {
            $headers["Authorization"] = "Bearer $($env:APIFY_TOKEN)"
        }
        $resp = Invoke-WebRequest -Uri "$base/health" -Method Get -Headers $headers -UseBasicParsing
        Write-Output $resp.Content
        exit 0
    }
    "tools-list" {
        if ([string]::IsNullOrWhiteSpace($Actor)) { throw "Actor argument is required." }
        Require-Token
        $slug = Resolve-ActorSlug -Name $Actor
        $base = Get-McpBaseUrl -Slug $slug
        $payload = '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
        $headers = @{
            "Authorization" = "Bearer $($env:APIFY_TOKEN)"
            "Content-Type"  = "application/json"
            "Accept"        = "application/json, text/event-stream"
        }
        $resp = Invoke-WebRequest -Uri "$base/mcp" -Method Post -Headers $headers -Body $payload -UseBasicParsing
        Write-Output (Parse-McpResponse -Body $resp.Content)
        exit 0
    }
    "tools-call" {
        if ([string]::IsNullOrWhiteSpace($Actor) -or [string]::IsNullOrWhiteSpace($Target)) {
            throw "Usage: apify-mcp.ps1 tools-call <actor> <tool_name> [json_args_or_@file]"
        }
        Require-Token
        $slug = Resolve-ActorSlug -Name $Actor
        $base = Get-McpBaseUrl -Slug $slug
        $argsText = Read-JsonPayload -Raw $JsonArgs -Fallback "{}"
        $argsObj = $argsText | ConvertFrom-Json
        $bodyObj = @{
            jsonrpc = "2.0"
            id      = 1
            method  = "tools/call"
            params  = @{
                name      = $Target
                arguments = $argsObj
            }
        }
        $payload = $bodyObj | ConvertTo-Json -Depth 16 -Compress
        $headers = @{
            "Authorization" = "Bearer $($env:APIFY_TOKEN)"
            "Content-Type"  = "application/json"
            "Accept"        = "application/json, text/event-stream"
        }
        $resp = Invoke-WebRequest -Uri "$base/mcp" -Method Post -Headers $headers -Body $payload -UseBasicParsing
        Write-Output (Parse-McpResponse -Body $resp.Content)
        exit 0
    }
    "batch" {
        if ([string]::IsNullOrWhiteSpace($Actor)) { throw "Actor argument is required." }
        Require-Token
        $slug = Resolve-ActorSlug -Name $Actor
        $fallback = Get-DefaultBatchInput -Slug $slug
        $inputText = Read-JsonPayload -Raw $Target -Fallback $fallback
        $url = "$ApiBase/v2/acts/thienphucnt~$slug/run-sync-get-dataset-items?memory=$Memory"
        $headers = @{
            "Authorization" = "Bearer $($env:APIFY_TOKEN)"
            "Content-Type"  = "application/json"
        }
        $resp = Invoke-WebRequest -Uri $url -Method Post -Headers $headers -Body $inputText -UseBasicParsing
        Write-Output $resp.Content
        exit 0
    }
    default {
        throw "Unknown command: $Command"
    }
}
