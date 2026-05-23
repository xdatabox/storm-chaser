/**
 * Weather utility functions for the Storm Chaser app
 */

export interface WeatherData {
  temperature: number;
  windSpeed: number;
  humidity: number;
  rain: number;
  stormRisk: string;
  location: string;
  condition: string;
  conditionIcon: string;
}

/**
 * Get weather condition from Open-Meteo weather code
 */
export const getWeatherCondition = (code: number): { text: string; icon: string } => {
  if (code === 0) return { text: 'Clear Sky', icon: '☀️' };
  if (code <= 3) return { text: 'Partly Cloudy', icon: '⛅' };
  if (code <= 48) return { text: 'Foggy', icon: '🌫️' };
  if (code <= 55) return { text: 'Drizzle', icon: '🌧️' };
  if (code <= 65) return { text: 'Rain', icon: '🌧️' };
  if (code <= 77) return { text: 'Snow', icon: '❄️' };
  if (code <= 86) return { text: 'Showers', icon: '🌦️' };
  if (code <= 99) return { text: 'Thunderstorm', icon: '⛈️' };
  return { text: 'Unknown', icon: '🌤️' };
};

/**
 * Calculate storm risk based on weather conditions
 */
export const getStormRisk = (windSpeed: number, precipitation: number, weatherCode: number): string => {
  if (windSpeed > 80 || precipitation > 50 || weatherCode >= 95) {
    return 'High';
  } else if (windSpeed > 50 || precipitation > 25 || weatherCode >= 80) {
    return 'Medium';
  } else if (windSpeed > 30 || precipitation > 10 || weatherCode >= 60) {
    return 'Low';
  } else {
    return 'None';
  }
};

/**
 * Format location name from reverse geocoding result
 */
export const formatLocationName = (geocodeResult: any[]): string => {
  if (!geocodeResult || geocodeResult.length === 0) {
    return '';
  }
  
  const locationData = geocodeResult[0];
  const parts = [];
  
  if (locationData.city) parts.push(locationData.city);
  if (locationData.region) parts.push(locationData.region);
  if (locationData.country) parts.push(locationData.country);
  
  return parts.join(', ');
};

/**
 * Get fallback weather data for testing/demo purposes
 */
export const getFallbackWeatherData = (latitude: number, longitude: number): WeatherData => {
  return {
    temperature: 22.5,
    windSpeed: 15.3,
    humidity: 65,
    rain: 0.2,
    stormRisk: 'Low',
    location: `Lat: ${latitude.toFixed(4)}, Lon: ${longitude.toFixed(4)}`,
    condition: 'Partly Cloudy',
    conditionIcon: '⛅',
  };
};

/**
 * Get storm risk description
 */
export const getStormRiskDescription = (risk: string): string => {
  switch (risk) {
    case 'High':
      return 'High risk of severe weather. Take precautions.';
    case 'Medium':
      return 'Moderate storm risk. Stay alert.';
    case 'Low':
      return 'Low storm risk. Normal conditions.';
    case 'None':
      return 'No significant storm risk expected.';
    default:
      return 'Storm risk assessment unavailable.';
  }
};

/**
 * Get storm risk color
 */
export const getStormRiskColor = (risk: string): string => {
  switch (risk) {
    case 'High':
      return '#ff6b6b';
    case 'Medium':
      return '#ffd93d';
    case 'Low':
      return '#6bcf7f';
    case 'None':
      return '#a0a0a0';
    default:
      return '#a0a0a0';
  }
};

/**
 * Format weather summary
 */
export const formatWeatherSummary = (weather: WeatherData): string => {
  return `Current conditions show ${weather.condition.toLowerCase()} with ${weather.temperature.toFixed(1)}°C temperature. 
Wind speed is ${weather.windSpeed.toFixed(1)} km/h and humidity is ${weather.humidity}%. 
${weather.rain > 0 ? ` Rain accumulation: ${weather.rain.toFixed(1)} mm.` : ' No rain currently.'}`;
};