import type { Connector } from './types'
import { simulateLatency } from './types'
import { isLiveWeatherEnabled } from '../localSettings'

const CONDITIONS = ['Clear', 'Partly Cloudy', 'Overcast', 'Light Rain', 'Sunny'] as const

/** WMO weather codes (Open-Meteo), collapsed to the labels this app displays. */
const WMO_CONDITIONS: Record<number, string> = {
  0: 'Clear',
  1: 'Mostly Clear',
  2: 'Partly Cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Fog',
  51: 'Light Drizzle',
  61: 'Light Rain',
  63: 'Rain',
  65: 'Heavy Rain',
  71: 'Snow',
  80: 'Rain Showers',
  95: 'Thunderstorm',
}

function getPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported in this browser'))
      return
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
  })
}

/** Real weather via Open-Meteo — free, no API key required. Needs only browser geolocation permission. */
async function fetchRealWeather(): Promise<unknown> {
  const { coords } = await getPosition()
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude}&longitude=${coords.longitude}&current=temperature_2m,weather_code&temperature_unit=fahrenheit`

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Weather API error ${res.status}`)
  const data = (await res.json()) as {
    current?: { temperature_2m?: number; weather_code?: number }
  }

  return {
    source: 'weather',
    demoMode: false,
    tempF: Math.round(data.current?.temperature_2m ?? 0),
    condition: WMO_CONDITIONS[data.current?.weather_code ?? -1] ?? 'Unknown',
  }
}

async function demoWeather(): Promise<unknown> {
  await simulateLatency()

  const tempF = 58 + Math.round(Math.random() * 25)
  const condition = CONDITIONS[Math.floor(Math.random() * CONDITIONS.length)]

  return { source: 'weather', demoMode: true, tempF, condition }
}

export const weatherConnector: Connector = async () => {
  if (isLiveWeatherEnabled()) {
    try {
      return await fetchRealWeather()
    } catch {
      // Permission denied, no geolocation support, or the API is down — demo data keeps the pipeline running.
      return demoWeather()
    }
  }
  return demoWeather()
}
