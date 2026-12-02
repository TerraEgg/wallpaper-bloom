import type { GeoSuggestion, SavedLocation, TimePhase, WeatherData, WeatherKind } from './types';

export function detectSystemTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export async function detectApproximateLocation(): Promise<SavedLocation | null> {
  try {
    const res = await fetch('https://ipwho.is/');
    if (!res.ok) return null;
    const data = (await res.json()) as {
      success?: boolean;
      city?: string;
      region?: string;
      country?: string;
      latitude?: number;
      longitude?: number;
      timezone?: { id?: string };
    };
    if (!data.success || !data.city || data.latitude == null || data.longitude == null) {
      return null;
    }
    const label = [data.city, data.region, data.country].filter(Boolean).join(', ');
    return {
      name: data.city,
      label,
      latitude: data.latitude,
      longitude: data.longitude,
      timezone: data.timezone?.id || detectSystemTimezone(),
    };
  } catch {
    return null;
  }
}

export function getLocalTimeInfo(timezone: string): {
  hourFloat: number;
  formatted: string;
  phase: TimePhase;
} {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const hour24 = hour % 24;
  const hourFloat = hour24 + minute / 60;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 || 12;
  const formatted = `${hour12}:${String(minute).padStart(2, '0')} ${period}`;

  let phase: TimePhase;
  if (hourFloat >= 5.5 && hourFloat < 7.5) {
    phase = 'dawn';
  } else if (hourFloat >= 7.5 && hourFloat < 17) {
    phase = 'day';
  } else if (hourFloat >= 17 && hourFloat < 19) {
    phase = 'golden';
  } else if (hourFloat >= 19 && hourFloat < 20.5) {
    phase = 'dusk';
  } else {
    phase = 'night';
  }

  return { hourFloat, formatted, phase };
}

export function mapWmoCode(code: number): { kind: WeatherKind; description: string } {
  if (code === 0) return { kind: 'clear', description: 'Clear sky' };
  if (code === 1 || code === 2) return { kind: 'partly-cloudy', description: 'Partly cloudy' };
  if (code === 3) return { kind: 'cloudy', description: 'Overcast' };
  if (code === 45 || code === 48) return { kind: 'fog', description: 'Misty & foggy' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { kind: 'rain', description: code >= 63 ? 'Rainy' : 'Light rain' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { kind: 'snow', description: 'Snowy' };
  }
  if (code >= 95) {
    return { kind: 'thunder', description: 'Thunderstorm' };
  }
  return { kind: 'cloudy', description: 'Cloudy' };
}

export async function searchLocations(query: string): Promise<GeoSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', trimmed);
  url.searchParams.set('count', '6');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const res = await fetch(url.toString());
  if (!res.ok) return [];
  const data = (await res.json()) as { results?: GeoSuggestion[] };
  return data.results ?? [];
}

export async function fetchWeather(
  latitude: number,
  longitude: number,
  timezone: string
): Promise<WeatherData> {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set(
    'current',
    'temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,wind_speed_10m'
  );
  url.searchParams.set('timezone', timezone);

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`Weather request failed (${res.status})`);
  }

  const json = (await res.json()) as {
    current: {
      temperature_2m: number;
      apparent_temperature: number;
      relative_humidity_2m: number;
      is_day: number;
      weather_code: number;
      wind_speed_10m: number;
    };
  };

  const c = json.current;
  const mapped = mapWmoCode(c.weather_code);
  return {
    temperatureC: Math.round(c.temperature_2m),
    apparentC: Math.round(c.apparent_temperature),
    humidity: Math.round(c.relative_humidity_2m),
    windKmh: Math.round(c.wind_speed_10m),
    weatherCode: c.weather_code,
    kind: mapped.kind,
    description: mapped.description,
    isDay: c.is_day === 1,
  };
}
