import { readEnvString } from "./security.mjs";

// Email summary of the alerts opened during a daily sweep, sent through the
// Resend API. Everything is configured with secrets, so the public repository
// holds no address or key:
//   RESEND_API_KEY   Resend API key with "Sending access"
//   ALERT_EMAIL_FROM sender on a domain verified in Resend, e.g. "Monitor <monitor@example.com>"
//   ALERT_EMAIL_TO   one or more recipients, separated by commas
//   MONITOR_DASHBOARD_URL (optional) link added at the end of the email
// If any of the first three is missing, no email is sent.

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const MAX_DETAILS_PER_ALERT = 8;

export function readEmailConfig(env) {
  const apiKey = readEnvString(env.RESEND_API_KEY);
  const from = readEnvString(env.ALERT_EMAIL_FROM);
  const to = readEnvString(env.ALERT_EMAIL_TO)
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean);

  if (!apiKey || !from || to.length === 0) {
    return null;
  }

  return { apiKey, dashboardUrl: readEnvString(env.MONITOR_DASHBOARD_URL), from, to };
}

function oneLine(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
}

export function buildAlertEmail(alerts, dashboardUrl) {
  const changed = alerts.filter((alert) => alert.type === "diff").length;
  const errors = alerts.length - changed;
  const parts = [];

  if (changed) parts.push(`${changed} page${changed === 1 ? "" : "s"} changed`);
  if (errors) parts.push(`${errors} check${errors === 1 ? "" : "s"} failed`);

  const lines = [
    "The daily check found differences against the baseline.",
    "",
  ];

  for (const alert of alerts) {
    lines.push(`${alert.type === "diff" ? "CHANGED" : "ERROR"} · ${oneLine(alert.targetLabel)}`);
    lines.push(oneLine(alert.targetUrl));
    lines.push(oneLine(alert.summary));

    const summary = oneLine(alert.summary);
    const details = (Array.isArray(alert.details) ? alert.details : []).filter(
      (detail) => oneLine(typeof detail === "string" ? detail : JSON.stringify(detail)) !== summary
    );
    for (const detail of details.slice(0, MAX_DETAILS_PER_ALERT)) {
      lines.push(`  - ${oneLine(typeof detail === "string" ? detail : JSON.stringify(detail))}`);
    }
    if (details.length > MAX_DETAILS_PER_ALERT) {
      lines.push(`  - and ${details.length - MAX_DETAILS_PER_ALERT} more`);
    }
    lines.push("");
  }

  lines.push(
    "If a change is intentional, refresh the baseline of that page from the dashboard:",
    "the same alert will not be emailed again."
  );
  if (dashboardUrl) {
    lines.push(dashboardUrl);
  }

  return {
    subject: `DOM Metadata Monitor: ${parts.join(", ")}`,
    text: lines.join("\n"),
  };
}

// Sends one email for the new alerts. Never throws: a failed email must not
// break the sweep. Returns a short status string for the sweep log.
export async function sendAlertEmail(env, alerts, fetchImpl = fetch) {
  if (!alerts.length) {
    return "no new alerts";
  }

  const config = readEmailConfig(env);
  if (!config) {
    return "email not configured";
  }

  const { subject, text } = buildAlertEmail(alerts, config.dashboardUrl);

  try {
    const response = await fetchImpl(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: config.from, subject, text, to: config.to }),
    });

    if (!response.ok) {
      return `email failed with status ${response.status}`;
    }
    return "email sent";
  } catch (error) {
    return `email failed: ${error.message}`;
  }
}
