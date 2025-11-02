#!/usr/bin/env node

const baseUrl = process.env.SMOKE_AI_BASE_URL ?? "http://localhost:3003"
const endpoint = `${baseUrl.replace(/\/$/, "")}/api/ai-assistant`

async function run() {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), Number(process.env.SMOKE_AI_TIMEOUT_MS ?? 15000))

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        language: "en",
        messages: [
          {
            role: "user",
            content: "What is an ideal irrigation schedule for tomatoes in a hot climate?",
          },
        ],
      }),
      signal: controller.signal,
    })

    clearTimeout(timeout)

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`)
    }

    const usedModel = response.headers.get("x-used-model") ?? "unknown"
    const responseText = await response.text()

    if (responseText.toLowerCase().includes("unsupported model version")) {
      throw new Error("Response still contains unsupported model version error")
    }

    console.log(
      JSON.stringify(
        {
          endpoint,
          usedModel,
          snippet: responseText.slice(0, 200),
        },
        null,
        2,
      ),
    )
  } catch (error) {
    console.error("Smoke test failed", error)
    process.exitCode = 1
  }
}

run()
