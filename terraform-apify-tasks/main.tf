terraform {
  required_version = ">= 1.5.0"
}

locals {
  actor_id = "thienphucnt~${var.actor_slug}"

  task_payload = {
    actId = local.actor_id
    name  = var.task_name
    options = {
      build       = "latest"
      memoryMbytes = var.memory_mbytes
      timeoutSecs = var.timeout_secs
    }
    input = var.task_input
  }

  schedule_payload = {
    name           = "${var.task_name}-schedule"
    isEnabled      = var.schedule_enabled
    isExclusive    = true
    cronExpression = var.cron_expression
    timezone       = var.timezone
    actions = [
      {
        type        = "RUN_ACTOR_TASK"
        actorTaskId = "${var.apify_username}~${var.task_name}"
      }
    ]
  }

  webhook_payload = var.webhook_url != "" ? {
    isAdHoc     = false
    eventTypes  = var.webhook_events
    condition   = {
      actorTaskId = "${var.apify_username}~${var.task_name}"
    }
    requestUrl  = var.webhook_url
    headersTemplate = var.webhook_secret != "" ? jsonencode({
      "x-apify-webhook-secret" = var.webhook_secret
    }) : "{}"
    description = "Terraform-managed alert webhook for ${var.task_name}"
  } : null
}

resource "terraform_data" "apify_task" {
  triggers_replace = {
    actor_id     = local.actor_id
    task_name    = var.task_name
    memory_mbytes = var.memory_mbytes
    timeout_secs = var.timeout_secs
    input_sha256 = sha256(jsonencode(var.task_input))
  }

  provisioner "local-exec" {
    interpreter = ["bash", "-c"]
    environment = {
      APIFY_TOKEN  = var.apify_token
      TASK_PAYLOAD = jsonencode(local.task_payload)
    }
    command = <<-EOT
      set -euo pipefail
      curl -fsS -X POST "https://api.apify.com/v2/actor-tasks" \
        -H "Authorization: Bearer $APIFY_TOKEN" \
        -H "Content-Type: application/json" \
        -d "$TASK_PAYLOAD" >/dev/null
    EOT
  }
}

resource "terraform_data" "apify_schedule" {
  depends_on = [terraform_data.apify_task]

  triggers_replace = {
    task_name        = var.task_name
    cron_expression  = var.cron_expression
    timezone         = var.timezone
    schedule_enabled = var.schedule_enabled
  }

  provisioner "local-exec" {
    interpreter = ["bash", "-c"]
    environment = {
      APIFY_TOKEN      = var.apify_token
      SCHEDULE_PAYLOAD = jsonencode(local.schedule_payload)
    }
    command = <<-EOT
      set -euo pipefail
      curl -fsS -X POST "https://api.apify.com/v2/schedules" \
        -H "Authorization: Bearer $APIFY_TOKEN" \
        -H "Content-Type: application/json" \
        -d "$SCHEDULE_PAYLOAD" >/dev/null
    EOT
  }
}

resource "terraform_data" "apify_webhook" {
  count      = var.webhook_url != "" ? 1 : 0
  depends_on = [terraform_data.apify_task]

  triggers_replace = {
    task_name      = var.task_name
    webhook_url    = sha256(var.webhook_url)
    webhook_events = join(",", var.webhook_events)
  }

  provisioner "local-exec" {
    interpreter = ["bash", "-c"]
    environment = {
      APIFY_TOKEN     = var.apify_token
      WEBHOOK_PAYLOAD = jsonencode(local.webhook_payload)
    }
    command = <<-EOT
      set -euo pipefail
      curl -fsS -X POST "https://api.apify.com/v2/webhooks" \
        -H "Authorization: Bearer $APIFY_TOKEN" \
        -H "Content-Type: application/json" \
        -d "$WEBHOOK_PAYLOAD" >/dev/null
    EOT
  }
}
