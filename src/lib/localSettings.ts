const LIVE_WEATHER_KEY = 'ezer.settings.liveWeather'

/** Whether the weather connector should use the browser's geolocation for real forecasts. */
export function isLiveWeatherEnabled(): boolean {
  return localStorage.getItem(LIVE_WEATHER_KEY) === 'true'
}

export function setLiveWeatherEnabled(enabled: boolean): void {
  localStorage.setItem(LIVE_WEATHER_KEY, String(enabled))
}
