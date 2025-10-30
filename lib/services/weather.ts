export interface WeatherCurrentConditions {
  temp: number
  feels_like: number
  humidity: number
  wind_speed: number
  visibility: number
  pressure: number
  condition: string
}

export interface WeatherForecastDay {
  date: string
  temp_max: number
  temp_min: number
  condition: string
}

export interface WeatherSummary {
  source: "openweather"
  fetchedAt: string
  location: {
    label?: string | null
    latitude?: number | null
    longitude?: number | null
  }
  current: WeatherCurrentConditions | null
  forecast: WeatherForecastDay[]
}

interface WeatherSummaryParams {
  latitude?: number
  longitude?: number
  location?: string
  lang?: string
}

export async function getWeatherSummary(params: WeatherSummaryParams = {}): Promise<WeatherSummary | null> {
  const apiKey = process.env.OPENWEATHER_API_KEY
  if (!apiKey) {
    console.error("[hub] OpenWeather API key not configured")
    return null
  }

  const { latitude, longitude, location, lang = "en" } = params

  const query =
    typeof latitude === "number" && typeof longitude === "number"
      ? `lat=${latitude}&lon=${longitude}`
      : `q=${encodeURIComponent(location ?? "Cairo,EG")}`

  const [currentResponse, forecastResponse] = await Promise.all([
    fetch(`https://api.openweathermap.org/data/2.5/weather?${query}&appid=${apiKey}&units=metric&lang=${lang}`),
    fetch(`https://api.openweathermap.org/data/2.5/forecast?${query}&appid=${apiKey}&units=metric&cnt=40&lang=${lang}`),
  ])

  if (!currentResponse.ok) {
    console.error("[hub] OpenWeather current weather error:", await currentResponse.text())
    return null
  }

  if (!forecastResponse.ok) {
    console.error("[hub] OpenWeather forecast error:", await forecastResponse.text())
    return null
  }

  const currentData = await currentResponse.json()
  const forecastData = await forecastResponse.json()

  const dailyForecasts: WeatherForecastDay[] = []
  const processedDates = new Set<string>()

  for (const item of forecastData.list ?? []) {
    if (!item?.dt) continue
    const isoDate = new Date(item.dt * 1000).toISOString()
    const dayKey = isoDate.split("T")[0]
    if (processedDates.has(dayKey)) continue
    processedDates.add(dayKey)
    dailyForecasts.push({
      date: isoDate,
      temp_max: item.main?.temp_max ?? 0,
      temp_min: item.main?.temp_min ?? 0,
      condition: item.weather?.[0]?.description ?? "",
    })
    if (dailyForecasts.length >= 7) break
  }

  const resolvedLocation = {
    label: currentData.name ?? location ?? null,
    latitude: typeof latitude === "number" ? latitude : currentData.coord?.lat ?? null,
    longitude: typeof longitude === "number" ? longitude : currentData.coord?.lon ?? null,
  }

  const summary: WeatherSummary = {
    source: "openweather",
    fetchedAt: new Date().toISOString(),
    location: resolvedLocation,
    current: {
      temp: currentData.main?.temp ?? 0,
      feels_like: currentData.main?.feels_like ?? 0,
      humidity: currentData.main?.humidity ?? 0,
      wind_speed: currentData.wind?.speed ?? 0,
      visibility: currentData.visibility ?? 0,
      pressure: currentData.main?.pressure ?? 0,
      condition: currentData.weather?.[0]?.description ?? "",
    },
    forecast: dailyForecasts,
  }

  return summary
}

export async function testWeatherConnection(): Promise<{ status: string; message: string }> {
  try {
    const summary = await getWeatherSummary({ location: "Cairo,EG" })
    if (!summary) {
      return {
        status: "error",
        message: "OpenWeather connection failed",
      }
    }

    return {
      status: "success",
      message: "OpenWeather connection successful",
    }
  } catch (error) {
    return {
      status: "error",
      message: `Weather connection failed: ${error instanceof Error ? error.message : "Unknown error"}`,
    }
  }
}
