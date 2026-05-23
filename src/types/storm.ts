/**
 * Storm report data type
 */

export interface StormReport {
  id: string;
  photoUri: string;
  weatherConditions: string;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  dateTime: string; // ISO string
  notes: string;
  stormType: StormType;
  temperature?: number;
  windSpeed?: number;
  humidity?: number;
  rain?: number;
}

export type StormType =
  | 'thunderstorm'
  | 'tornado'
  | 'hurricane'
  | 'blizzard'
  | 'sandstorm'
  | 'monsoon'
  | 'other';

export interface WeatherData {
  temperature: number;
  windSpeed: number;
  humidity: number;
  rain: number;
  condition: string;
  conditionIcon: string;
}

export interface CameraPhoto {
  uri: string;
  width: number;
  height: number;
  base64?: string;
}

// option
export const STORM_TYPES: { value: StormType; label: string; icon: string }[] =
  [
    { value: 'thunderstorm', label: 'Thunderstorm', icon: '⛈️' },
    { value: 'tornado', label: 'Tornado', icon: '🌪️' },
    { value: 'hurricane', label: 'Hurricane', icon: '🌀' },
    { value: 'blizzard', label: 'Blizzard', icon: '❄️' },
    { value: 'sandstorm', label: 'Sandstorm', icon: '🌪️' },
    { value: 'monsoon', label: 'Monsoon', icon: '🌧️' },
    { value: 'other', label: 'Other', icon: '🌤️' },
  ];

// desc
export const STORM_TYPE_DESCRIPTIONS: Record<StormType, string> = {
  thunderstorm: 'Heavy rain with thunder and lightning',
  tornado: 'Rotating column of air touching the ground',
  hurricane: 'Large rotating storm with high winds',
  blizzard: 'Heavy snowstorm with strong winds',
  sandstorm: 'Strong winds carrying sand particles',
  monsoon: 'Seasonal heavy rainfall',
  other: 'Other storm types not listed',
};
