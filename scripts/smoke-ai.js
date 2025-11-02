#!/usr/bin/env node

const url = process.env.AI_ASSISTANT_URL

if (!url) {
  console.log("[smoke-ai] AI_ASSISTANT_URL not set. Skipping smoke test.")
  process.exit(0)
}

async function run() {
  const payload = {
    language: "ar",
    messages: [
      { role: "user", content: "ما هو جدول الري المثالي للطماطم؟" },
    ],
  }

  const controller = new AbortController()
  const timeoutMs = Number.parseInt(process.env.AI_SMOKE_TIMEOUT ?? "30000", 10)
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    const rawOutput = await response.text()

    if (!response.ok) {
      console.error("[smoke-ai] Request failed", response.status, response.statusText)
      console.error(rawOutput)
      process.exit(1)
    }

    if (/Unsupported model version/i.test(rawOutput)) {
      console.error("[smoke-ai] Response still contains 'Unsupported model version'")
      process.exit(1)
    }

    if (!rawOutput.trim()) {
      console.error("[smoke-ai] Received empty response body")
      process.exit(1)
    }

    const usedModel = response.headers.get("x-used-model") ?? "unknown"
    const fallbackUsed = response.headers.get("x-model-fallback") ?? "false"

    console.log(`[smoke-ai] ✅ Request successful. Model: ${usedModel} (fallback=${fallbackUsed})`)

    const snippet = rawOutput.split("\n").slice(-5).join("\n").trim()
    if (snippet) {
      console.log("[smoke-ai] Response tail:\n", snippet)
    }
  } catch (error) {
    if (error.name === "AbortError") {
      console.error(`[smoke-ai] Request timed out after ${timeoutMs}ms`)
    } else {
      console.error("[smoke-ai] Unexpected error", error)
    }
    process.exit(1)
  } finally {
    clearTimeout(timeoutId)
  }
}

run()
