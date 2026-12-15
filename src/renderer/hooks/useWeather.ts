import { useCallback, useEffect, useRef, useState } from 'react';

export interface WeatherData {
  city: string;
  temperature: number;
  unit: 'C' | 'F';
  weatherCode: number;
  condition: string;
  windKmh: number;
  isDay: boolean;
  loading: boolean;
  error: string | null;
}

interface ResolvedLocation {
  lat: number;
  lon: number;
  city: string;
}

const LAST_WEATHER_LOCATION_KEY = 'reeces-player:last-weather-location';
const WEATHER_FETCH_TIMEOUT_MS = 8000;

/**
 * Last-resort coordinates used only when IP geolocation, cached coordinates,
 * and Open-Meteo city geocoding are all unreachable.
 */
const EMERGENCY_FALLBACK_LOCATION: ResolvedLocation = {
  lat: 40.7128,
  lon: -74.006,
  city: 'New York',
};

function loadCachedLocation(): ResolvedLocation | null {
  try {
    const raw = window.localStorage.getItem(LAST_WEATHER_LOCATION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ResolvedLocation>;
    if (
      typeof parsed.lat === 'number' &&
      typeof parsed.lon === 'number' &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lon) &&
      typeof parsed.city === 'string' &&
      parsed.city.trim().length > 0
    ) {
      return { lat: parsed.lat, lon: parsed.lon, city: parsed.city.trim() };
    }
  } catch {
    // ignore storage failures
  }
  return null;
}

function saveCachedLocation(loc: ResolvedLocation): void {
  try {
    window.localStorage.setItem(LAST_WEATHER_LOCATION_KEY, JSON.stringify(loc));
  } catch {
    // ignore storage failures
  }
}

async function fetchJsonWithTimeout<T>(url: string, parentSignal: AbortSignal): Promise<T | null> {
  const controller = new AbortController();
  const onParentAbort = () => controller.abort();
  parentSignal.addEventListener('abort', onParentAbort, { once: true });
  const timeout = window.setTimeout(() => controller.abort(), WEATHER_FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeout);
    parentSignal.removeEventListener('abort', onParentAbort);
  }
}

export function describeWmoCode(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code <= 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code <= 48) return 'Foggy';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Showers';
  if (code <= 86) return 'Snow Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Cloudy';
}

export function useWeather(
  autoDetect: boolean,
  configuredCity: string,
  unit: 'C' | 'F'
): WeatherData & { refresh: () => void } {
  const abortRef = useRef<AbortController | null>(null);
  const [weather, setWeather] = useState<WeatherData>({
    city: configuredCity || 'Local',
    temperature: 0,
    unit,
    weatherCode: 0,
    condition: 'Syncing...',
    windKmh: 0,
    isDay: true,
    loading: true,
    error: null,
  });

  const fetchWeather = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setWeather((prev) => ({ ...prev, loading: true, error: null, unit }));

    try {
      let location: ResolvedLocation | null = null;

      if (autoDetect) {
        const geo = await fetchJsonWithTimeout<{
          latitude?: number;
          longitude?: number;
          city?: string;
        }>('https://ipapi.co/json/', controller.signal);

        if (
          geo &&
          typeof geo.latitude === 'number' &&
          typeof geo.longitude === 'number' &&
          Number.isFinite(geo.latitude) &&
          Number.isFinite(geo.longitude)
        ) {
          location = {
            lat: geo.latitude,
            lon: geo.longitude,
            city: geo.city?.trim() || configuredCity.trim() || 'Local',
          };
          saveCachedLocation(location);
        } else {
          // Reuse last known good IP-detected location before falling back to configured city.
          location = loadCachedLocation();
        }
      }

      if (!location && configuredCity.trim()) {
        const cityJson = await fetchJsonWithTimeout<{
          results?: Array<{ latitude: number; longitude: number; name: string }>;
        }>(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            configuredCity.trim()
          )}&count=1&language=en&format=json`,
          controller.signal
        );
        const first = cityJson?.results?.[0];
        if (first) {
          location = {
            lat: first.latitude,
            lon: first.longitude,
            city: first.name,
          };
          if (!autoDetect) saveCachedLocation(location);
        }
      }

      if (controller.signal.aborted) return;

      const resolved = location ?? loadCachedLocation() ?? EMERGENCY_FALLBACK_LOCATION;
      const tempUnit = unit === 'F' ? 'fahrenheit' : 'celsius';
      const wxJson = await fetchJsonWithTimeout<{
        current?: {
          temperature_2m: number;
          weather_code: number;
          wind_speed_10m: number;
          is_day: number;
        };
      }>(
        `https://api.open-meteo.com/v1/forecast?latitude=${resolved.lat}&longitude=${resolved.lon}&current=temperature_2m,weather_code,wind_speed_10m,is_day&temperature_unit=${tempUnit}&wind_speed_unit=kmh`,
        controller.signal
      );

      if (controller.signal.aborted) return;

      const cur = wxJson?.current;
      if (!cur) throw new Error('Weather API unavailable');

      setWeather({
        city: resolved.city,
        temperature: Math.round(cur.temperature_2m),
        unit,
        weatherCode: cur.weather_code,
        condition: describeWmoCode(cur.weather_code),
        windKmh: Math.round(cur.wind_speed_10m),
        isDay: cur.is_day === 1,
        loading: false,
        error: null,
      });
    } catch (err) {
      if (controller.signal.aborted) return;
      setWeather((prev) => ({
        ...prev,
        loading: false,
        condition: 'Offline',
        error: err instanceof Error ? err.message : 'Weather unavailable',
      }));
    }
  }, [autoDetect, configuredCity, unit]);

  useEffect(() => {
    void fetchWeather();
    const timer = window.setInterval(() => void fetchWeather(), 15 * 60 * 1000);
    return () => {
      window.clearInterval(timer);
      abortRef.current?.abort();
    };
  }, [fetchWeather]);

  return { ...weather, refresh: fetchWeather };
}
