variable "apify_token" {
  type        = string
  description = "Apify API token. Pass via TF_VAR_apify_token; never commit to tfvars."
  sensitive   = true

  validation {
    condition     = length(trimspace(var.apify_token)) > 0
    error_message = "apify_token must be non-empty. Set TF_VAR_apify_token in your environment."
  }
}

variable "apify_username" {
  type        = string
  description = "Your Apify account username or organization handle used to reference created tasks."
}

variable "actor_slug" {
  type        = string
  description = "Target browserless utility Actor slug under thienphucnt."

  validation {
    condition = contains([
      "shopify-catalog-techstack-mcp",
      "saas-pricing-changelog-monitor",
      "openapi-docs-diff-mcp",
      "status-page-sla-monitor",
      "regulatory-feed-structurer",
    ], var.actor_slug)
    error_message = "actor_slug must be one of the 5 supported Apify MCP utility slugs."
  }
}

variable "task_name" {
  type        = string
  description = "Name for the Apify Actor Task (lowercase letters, digits, and hyphens)."

  validation {
    condition     = can(regex("^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$", var.task_name))
    error_message = "task_name must be 3-63 characters of lowercase letters, digits, and hyphens."
  }
}

variable "task_input" {
  type        = any
  description = "JSON-compatible input object matching the selected Actor's input_schema.json."
  default     = {}
}

variable "memory_mbytes" {
  type        = number
  description = "Container memory in MB. Defaults to 256 MB (0.25 CU) for browserless utilities."
  default     = 256

  validation {
    condition     = contains([128, 256, 512, 1024], var.memory_mbytes)
    error_message = "memory_mbytes must be 128, 256, 512, or 1024."
  }
}

variable "timeout_secs" {
  type        = number
  description = "Maximum run timeout in seconds."
  default     = 60

  validation {
    condition     = var.timeout_secs >= 10 && var.timeout_secs <= 3600
    error_message = "timeout_secs must be between 10 and 3600."
  }
}

variable "cron_expression" {
  type        = string
  description = "5-field cron expression for the Apify Schedule (e.g. '*/15 * * * *' or '0 9 * * *')."
  default     = "0 9 * * *"
}

variable "timezone" {
  type        = string
  description = "IANA timezone for the Apify Schedule."
  default     = "UTC"
}

variable "schedule_enabled" {
  type        = bool
  description = "Whether the Apify Schedule is active immediately after apply."
  default     = true
}

variable "webhook_url" {
  type        = string
  description = "Optional HTTPS webhook destination (Slack, Discord, n8n, or incident bridge) for run alerts."
  default     = ""
  sensitive   = true
}

variable "webhook_secret" {
  type        = string
  description = "Optional shared secret sent in the x-apify-webhook-secret header."
  default     = ""
  sensitive   = true
}

variable "webhook_events" {
  type        = list(string)
  description = "Apify webhook event types to subscribe to when webhook_url is set."
  default     = ["ACTOR.RUN.SUCCEEDED", "ACTOR.RUN.FAILED"]
}
