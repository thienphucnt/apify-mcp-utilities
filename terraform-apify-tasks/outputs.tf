output "actor_id" {
  description = "Apify Store Actor ID in username~slug format."
  value       = local.actor_id
}

output "mcp_endpoint" {
  description = "Standby Streamable HTTP MCP endpoint for the selected Actor."
  value       = "https://thienphucnt--${var.actor_slug}.apify.actor/mcp"
}

output "task_config_preview" {
  description = "Non-sensitive summary of the provisioned Task, Schedule, and Webhook."
  value = {
    actor_id         = local.actor_id
    task_name        = var.task_name
    memory_mbytes    = var.memory_mbytes
    timeout_secs     = var.timeout_secs
    cron_expression  = var.cron_expression
    timezone         = var.timezone
    schedule_enabled = var.schedule_enabled
    webhook_enabled  = var.webhook_url != ""
  }
}

output "task_payload_json" {
  description = "JSON payload sent to Apify /v2/actor-tasks."
  value       = jsonencode(local.task_payload)
}
