import { useCallback, useEffect, useState } from 'react';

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
    setWeather((prev) => ({ ...prev, loading: true, error: null, unit }));

    try {
      let lat = 40.7128;
      let lon = -74.006;
      let resolvedCity = configuredCity || 'New York';

      if (autoDetect) {
        try {
          const geoRes = await fetch('https://ipapi.co/json/');
          if (geoRes.ok) {
            const geo = (await geoRes.json()) as {
              latitude?: number;
              longitude?: number;
              city?: string;
            };
            if (typeof geo.latitude === 'number' && typeof geo.longitude === 'number') {
              lat = geo.latitude;
              lon = geo.longitude;
              resolvedCity = geo.city || resolvedCity;
            }
          }
        } catch {
          // Fall through to city geocoding if IP geo fails
        }
      }

      if (!autoDetect || resolvedCity === configuredCity) {
        if (configuredCity.trim()) {
          const cityRes = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
              configuredCity
            )}&count=1&language=en&format=json`
          );
          if (cityRes.ok) {
            const cityJson = (await cityRes.json()) as {
              results?: Array<{ latitude: number; longitude: number; name: string }>;
            };
            const first = cityJson.results?.[0];
            if (first) {
              lat = first.latitude;
              lon = first.longitude;
              resolvedCity = first.name;
            }
          }
        }
      }

      const tempUnit = unit === 'F' ? 'fahrenheit' : 'celsius';
      const wxRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m,is_day&temperature_unit=${tempUnit}&wind_speed_unit=kmh`
      );
      if (!wxRes.ok) {
        throw new Error('Weather API unavailable');
      }
      const wxJson = (await wxRes.json()) as {
        current?: {
          temperature_2m: number;
          weather_code: number;
          wind_speed_10m: number;
          is_day: number;
        };
      };

      const cur = wxJson.current;
      if (!cur) throw new Error('Missing current weather payload');

      setWeather({
        city: resolvedCity,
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
      setWeather((prev) => ({
        ...prev,
        loading: false,
        condition: 'Offline',
        error: err instanceof Error ? err.message : 'Weather unavailable',
      }));
    }
  }, [autoDetect, configuredCity, unit]);

  useEffect(() => {
    fetchWeather();
    const timer = setInterval(fetchWeather, 15 * 60 * 1000);
    return () => clearInterval(timer);
  }, [fetchWeather]);

  return { ...weather, refresh: fetchWeather };
}
