export type WeatherKind =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'snow'
  | 'thunder';

export type TimePhase = 'dawn' | 'day' | 'golden' | 'dusk' | 'night';

export interface GeoSuggestion {
  id: number;
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface SavedLocation {
  name: string;
  label: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface WeatherData {
  temperatureC: number;
  apparentC: number;
  humidity: number;
  windKmh: number;
  weatherCode: number;
  kind: WeatherKind;
  description: string;
  isDay: boolean;
}
