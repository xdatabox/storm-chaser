import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import {
  WeatherData,
  formatWeatherSummary,
  getStormRisk,
  getStormRiskColor,
  getStormRiskDescription,
  getWeatherCondition,
} from '@/utils/weatherUtils';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function WeatherScreen() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [locationPermission, setLocationPermission] =
    useState<Location.PermissionStatus | null>(null);

  // Check Location Permission
  const checkLocationPermission = async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      setLocationPermission(status);
      return status;
    } catch (err) {
      console.error('Error checking location permission:', err);
      return null;
    }
  };

  // Check Location Services
  const checkLocationServices = async (): Promise<boolean> => {
    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        Alert.alert(
          'Location Services Disabled',
          'Please enable location services in your device settings to get weather information.',
          [
            { text: 'OK', style: 'default' },
            {
              text: 'Open Settings',
              onPress: () => Location.enableNetworkProviderAsync(),
            },
          ],
        );
        return false;
      }
      return true;
    } catch (err) {
      console.error('Error checking location services:', err);
      return false;
    }
  };

  const fetchWeatherData = async (useDemoMode: boolean = false) => {
    try {
      setLoading(true);
      setError(null);

      // Check Demo Mode
      if (useDemoMode) {
        // Use Demo Data
        const demoWeather: WeatherData = {
          temperature: 22.5,
          windSpeed: 15.3,
          humidity: 65,
          rain: 0.2,
          stormRisk: 'Low',
          location: 'Demo Location (Seoul, South Korea)',
          condition: 'Partly Cloudy',
          conditionIcon: '⛅',
        };
        setWeather(demoWeather);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      // 1. Check Location Services
      const servicesEnabled = await checkLocationServices();
      if (!servicesEnabled) {
        setError(
          'Location services are disabled. Please enable them in device settings or use demo mode.',
        );
        setLoading(false);
        return;
      }

      // 2. Check and Request Location Permission
      let permissionStatus = await checkLocationPermission();

      if (permissionStatus === null || permissionStatus === 'undetermined') {
        const { status } = await Location.requestForegroundPermissionsAsync();
        permissionStatus = status;
        setLocationPermission(status);
      }

      if (permissionStatus !== 'granted') {
        setError(
          'Location permission is required to get weather information. You can use demo mode instead.',
        );
        setLoading(false);
        return;
      }

      // 3. Get Current Position
      let latitude = 37.5665;
      let longitude = 126.978;

      try {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Lowest,
        });

        latitude = location.coords.latitude;
        longitude = location.coords.longitude;
      } catch (locationError: any) {
        console.warn('Using fallback location due to:', locationError.message);
      }

      // 4. Call Open-Meteo API
      const apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&timezone=auto`;

      console.log('Fetching weather from:', apiUrl);

      const response = await fetch(apiUrl, {
        headers: {
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        console.error(
          'API response not OK:',
          response.status,
          response.statusText,
        );
        throw new Error(`Weather API Error: ${response.status}`);
      }

      const data = await response.json();
      console.log('Weather API response:', data);

      // 5. Location Name (Geocode)
      let locationName = `Lat: ${latitude.toFixed(4)}, Lon: ${longitude.toFixed(4)}`;
      try {
        const reverseGeocode = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });

        console.log('Reverse geocode result:', reverseGeocode);

        if (reverseGeocode && reverseGeocode.length > 0) {
          const locationData = reverseGeocode[0];
          const parts = [];

          if (locationData.city) parts.push(locationData.city);
          if (locationData.region) parts.push(locationData.region);
          if (locationData.country) parts.push(locationData.country);

          if (parts.length > 0) {
            locationName = parts.join(', ');
          }
        }
      } catch (geocodeError) {
        console.log(
          'Reverse geocoding failed, using coordinates:',
          geocodeError,
        );
      }

      // 6. Handle Weather Data
      const current = data.current;
      if (!current) {
        console.error('No current data in API response:', data);
        throw new Error('No current weather data available from API');
      }

      const conditionInfo = getWeatherCondition(current.weather_code);

      const weatherData: WeatherData = {
        temperature: current.temperature_2m || 0,
        windSpeed: current.wind_speed_10m || 0,
        humidity: current.relative_humidity_2m || 0,
        rain: current.precipitation || 0,
        stormRisk: getStormRisk(
          current.wind_speed_10m || 0,
          current.precipitation || 0,
          current.weather_code || 0,
        ),
        location: locationName,
        condition: conditionInfo.text,
        conditionIcon: conditionInfo.icon,
      };

      console.log('Weather data set:', weatherData);
      setWeather(weatherData);
    } catch (err: any) {
      console.error('Weather fetch error:', err);

      // Detail Error Message
      if (
        err.message &&
        err.message.includes('Location provider is unavailable')
      ) {
        setError(
          'Location services are unavailable. You can use demo mode to see sample weather data.',
        );
      } else if (err.message && err.message.includes('permission')) {
        setError(
          'Location permission is required. You can use demo mode instead.',
        );
      } else if (
        (err.message && err.message.includes('network')) ||
        err.message.includes('fetch')
      ) {
        setError(
          'Network error. Please check your internet connection or use demo mode.',
        );
      } else if (err.message && err.message.includes('API')) {
        setError(
          'Weather service is temporarily unavailable. You can use demo mode.',
        );
      } else {
        setError(
          `Failed to fetch weather data: ${err.message}. You can use demo mode.`,
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchWeatherData();
  };

  useEffect(() => {
    // Initialize Location
    const initializeLocation = async () => {
      try {
        await checkLocationPermission();
        // Fetch Weather Data After Timeout
        setTimeout(() => {
          fetchWeatherData();
        }, 500);
      } catch (err) {
        console.error('Initialization error:', err);
        fetchWeatherData();
      }
    };

    initializeLocation();
  }, []);

  if (loading && !refreshing) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" />
            <ThemedText type="default" style={styles.loadingText}>
              Fetching weather data...
            </ThemedText>
          </View>
        </SafeAreaView>
      </ThemedView>
    );
  }

  if (error) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ScrollView
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.errorContainer}>
              <ThemedText type="title" style={styles.errorTitle}>
                ⚠️ Location Issue
              </ThemedText>
              <ThemedText type="default" style={styles.errorText}>
                {error}
              </ThemedText>

              <View style={styles.errorActions}>
                <ThemedView
                  type="backgroundElement"
                  style={styles.errorButton}
                  onTouchEnd={() => {
                    Alert.alert(
                      'Enable Location Services',
                      'To fix this issue:\n\n1. Go to device Settings\n2. Find Location/GPS settings\n3. Enable location services\n4. Make sure this app has location permission',
                      [
                        { text: 'OK', style: 'default' },
                        { text: 'Retry', onPress: onRefresh },
                      ],
                    );
                  }}
                >
                  <ThemedText type="default" style={styles.errorButtonText}>
                    How to Fix
                  </ThemedText>
                </ThemedView>

                <ThemedView
                  type="backgroundElement"
                  style={styles.errorButton}
                  onTouchEnd={() => {
                    // Open Settings
                    Location.enableNetworkProviderAsync().catch(() => {
                      Alert.alert(
                        'Open Settings',
                        'Please manually enable location services in your device settings.',
                      );
                    });
                  }}
                >
                  <ThemedText type="default" style={styles.errorButtonText}>
                    Open Settings
                  </ThemedText>
                </ThemedView>
              </View>

              <ThemedView
                type="backgroundElement"
                style={styles.demoButton}
                onTouchEnd={() => {
                  Alert.alert(
                    'Demo Mode',
                    'Show sample weather data for testing purposes?',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Show Demo',
                        onPress: () => fetchWeatherData(true),
                      },
                    ],
                  );
                }}
              >
                <ThemedText type="default" style={styles.demoButtonText}>
                  Try Demo Mode
                </ThemedText>
              </ThemedView>

              <ThemedText type="small" style={styles.retryText}>
                Pull down to retry or use demo mode for testing
              </ThemedText>
            </View>
          </ScrollView>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.header}>
            <ThemedText type="title" style={styles.title}>
              🌤️ Current Weather
            </ThemedText>
            <ThemedText type="default" style={styles.location}>
              {weather?.location}
            </ThemedText>
          </View>

          {weather && (
            <View style={styles.weatherContainer}>
              {/* Main Weather Card */}
              <ThemedView type="backgroundElement" style={styles.primaryCard}>
                <View style={styles.weatherHeader}>
                  <ThemedText type="title" style={styles.conditionIcon}>
                    {weather.conditionIcon}
                  </ThemedText>
                  <View style={styles.weatherHeaderText}>
                    <ThemedText type="title" style={styles.temperature}>
                      {weather.temperature.toFixed(1)}°C
                    </ThemedText>
                    <ThemedText type="subtitle" style={styles.condition}>
                      {weather.condition}
                    </ThemedText>
                  </View>
                </View>
              </ThemedView>

              {/* Required Weather Stats Grid */}
              <View style={styles.statsGrid}>
                <ThemedView type="backgroundElement" style={styles.statCard}>
                  <ThemedText type="subtitle">🌡️ Temperature</ThemedText>
                  <ThemedText type="title">
                    {weather.temperature.toFixed(1)}°C
                  </ThemedText>
                </ThemedView>

                <ThemedView type="backgroundElement" style={styles.statCard}>
                  <ThemedText type="subtitle">💨 Wind Speed</ThemedText>
                  <ThemedText type="title">
                    {weather.windSpeed.toFixed(1)} km/h
                  </ThemedText>
                </ThemedView>

                <ThemedView type="backgroundElement" style={styles.statCard}>
                  <ThemedText type="subtitle">💦 Humidity</ThemedText>
                  <ThemedText type="title">{weather.humidity}%</ThemedText>
                </ThemedView>

                <ThemedView type="backgroundElement" style={styles.statCard}>
                  <ThemedText type="subtitle">🌧️ Rain</ThemedText>
                  <ThemedText type="title">
                    {weather.rain.toFixed(1)} mm
                  </ThemedText>
                </ThemedView>
              </View>

              {/* Storm Risk Card */}
              <ThemedView type="backgroundElement" style={styles.stormRiskCard}>
                <View style={styles.stormRiskHeader}>
                  <ThemedText type="title" style={styles.stormRiskTitle}>
                    ⚡ Storm Risk
                  </ThemedText>
                  <ThemedView
                    style={[
                      styles.stormRiskBadge,
                      { backgroundColor: getStormRiskColor(weather.stormRisk) },
                    ]}
                  >
                    <ThemedText type="default" style={styles.stormRiskText}>
                      {weather.stormRisk}
                    </ThemedText>
                  </ThemedView>
                </View>
                <ThemedText type="default" style={styles.stormRiskDescription}>
                  {getStormRiskDescription(weather.stormRisk)}
                </ThemedText>
              </ThemedView>

              {/* Location Card */}
              <ThemedView type="backgroundElement" style={styles.locationCard}>
                <ThemedText type="subtitle">📍 Location</ThemedText>
                <ThemedText type="title" style={styles.locationText}>
                  {weather.location}
                </ThemedText>
              </ThemedView>

              {/* Weather Summary */}
              <ThemedView type="backgroundElement" style={styles.summaryCard}>
                <ThemedText type="subtitle">📊 Weather Summary</ThemedText>
                <ThemedText type="default">
                  {formatWeatherSummary(weather)}
                </ThemedText>
              </ThemedView>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    flexDirection: 'row',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
  },
  scrollContent: {
    paddingVertical: Spacing.three,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.three,
  },
  loadingText: {
    opacity: 0.7,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.six,
    gap: Spacing.three,
  },
  errorTitle: {
    textAlign: 'center',
  },
  errorText: {
    textAlign: 'center',
    opacity: 0.8,
  },
  retryText: {
    opacity: 0.6,
    marginTop: Spacing.two,
  },
  errorActions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  errorButton: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
    minWidth: 120,
    alignItems: 'center',
  },
  errorButtonText: {
    fontWeight: '600',
  },
  demoButton: {
    marginTop: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
    alignItems: 'center',
    backgroundColor: '#4CAF50',
  },
  demoButtonText: {
    fontWeight: '600',
    color: '#ffffff',
  },
  header: {
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.four,
  },
  title: {
    textAlign: 'center',
    fontSize: 28,
    fontWeight: 'bold',
  },
  location: {
    textAlign: 'center',
    opacity: 0.7,
  },
  weatherContainer: {
    gap: Spacing.four,
  },
  weatherHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  weatherHeaderText: {
    alignItems: 'center',
  },
  conditionIcon: {
    fontSize: 48,
  },
  primaryCard: {
    padding: Spacing.four,
    borderRadius: Spacing.four,
    alignItems: 'center',
  },
  temperature: {
    fontSize: 42,
    fontWeight: 'bold',
  },
  condition: {
    fontSize: 18,
    opacity: 0.9,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    padding: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
    gap: Spacing.two,
  },
  stormRiskCard: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.two,
  },
  stormRiskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stormRiskTitle: {
    fontSize: 18,
  },
  stormRiskBadge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Spacing.one,
  },

  stormRiskText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  stormRiskDescription: {
    opacity: 0.8,
  },
  locationCard: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.two,
  },
  locationText: {
    fontSize: 16,
    opacity: 0.9,
  },
  summaryCard: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.two,
  },
});
