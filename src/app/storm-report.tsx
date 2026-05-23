import StormCamera from '@/components/storm-camera';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import {
  CameraPhoto,
  STORM_TYPES,
  STORM_TYPE_DESCRIPTIONS,
  StormType,
} from '@/types/storm';
import { saveStormReport } from '@/utils/stormStorage';
import { getStormRisk, getWeatherCondition } from '@/utils/weatherUtils';
import * as Location from 'expo-location';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function StormReportScreen() {
  // State
  const [step, setStep] = useState<'camera' | 'form'>('camera');
  const [photo, setPhoto] = useState<CameraPhoto | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Storm Data
  const [stormType, setStormType] = useState<StormType>('thunderstorm');
  const [notes, setNotes] = useState('');

  // Location and Weather Data
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
    address?: string;
  } | null>(null);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // Take Photo
  const handlePhotoTaken = (photoUri: string) => {
    setPhoto({
      uri: photoUri,
      width: 800,
      height: 600,
    });
    setStep('form');
    fetchLocationAndWeather();
  };

  //  Fetch Location and Weather
  const fetchLocationAndWeather = async () => {
    setLoading(true);
    setLocationError(null);
    setWeatherError(null);

    try {
      // 1. Location Permission
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError('Location permission required');
        setLoading(false);
        return;
      }

      // 2. Current Position
      const locationResult = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = locationResult.coords;

      // 3. Reverse Geo
      let address = '';
      try {
        const reverseGeocode = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });
        if (reverseGeocode[0]) {
          const { city, region, country } = reverseGeocode[0];
          const parts = [];
          if (city) parts.push(city);
          if (region) parts.push(region);
          if (country) parts.push(country);
          address = parts.join(', ');
        }
      } catch (geocodeError) {
        console.log('Reverse geocoding failed');
      }

      setLocation({
        latitude,
        longitude,
        address:
          address ||
          `Lat: ${latitude.toFixed(4)}, Lon: ${longitude.toFixed(4)}`,
      });

      // 4. Fetch Weather Data
      try {
        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&timezone=auto`,
        );

        if (response.ok) {
          const data = await response.json();
          setWeatherData(data.current);
        } else {
          setWeatherError('Weather data unavailable');
        }
      } catch (weatherError) {
        console.error('Weather fetch error:', weatherError);
        setWeatherError('Failed to fetch weather data');
      }
    } catch (error: any) {
      console.error('Location/weather fetch error:', error);
      setLocationError('Failed to get location data');
    } finally {
      setLoading(false);
    }
  };

  // Save Report
  const handleSaveReport = async () => {
    if (!photo || !location) {
      Alert.alert('Error', 'Please take a photo first');
      return;
    }

    if (notes.trim().length < 10) {
      Alert.alert('Error', 'Please write notes (at least 10 characters)');
      return;
    }

    setSaving(true);

    try {
      const reportData = {
        photoUri: photo.uri,
        weatherConditions: weatherData
          ? getWeatherCondition(weatherData.weather_code).text
          : 'Unknown',
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
          address: location.address,
        },
        dateTime: new Date().toISOString(),
        notes: notes.trim(),
        stormType,
        temperature: weatherData?.temperature_2m,
        windSpeed: weatherData?.wind_speed_10m,
        humidity: weatherData?.relative_humidity_2m,
        rain: weatherData?.precipitation,
      };

      const savedReport = await saveStormReport(reportData);

      if (savedReport) {
        Alert.alert('Success', 'Storm report saved successfully!', [
          {
            text: 'OK',
            onPress: () => {
              // Format
              setPhoto(null);
              setNotes('');
              setStormType('thunderstorm');
              setLocation(null);
              setWeatherData(null);
              setStep('camera');
            },
          },
        ]);
      } else {
        Alert.alert('Error', 'Failed to save storm report');
      }
    } catch (error) {
      console.error('Save error:', error);
      Alert.alert('Error', 'Failed to save storm report');
    } finally {
      setSaving(false);
    }
  };

  // Retakek Photo
  const handleRetakePhoto = () => {
    setPhoto(null);
    setStep('camera');
  };

  // Close Camera
  const handleCloseCamera = () => {
    setStep('form');
  };

  // Weather Info Component
  const renderWeatherInfo = () => {
    if (loading) {
      return (
        <View style={styles.weatherLoading}>
          <ActivityIndicator size="small" />
          <ThemedText type="default" style={styles.weatherLoadingText}>
            Fetching weather data...
          </ThemedText>
        </View>
      );
    }

    if (weatherError || !weatherData) {
      return (
        <ThemedView type="backgroundElement" style={styles.weatherCard}>
          <ThemedText type="subtitle">🌤️ Weather Data</ThemedText>
          <ThemedText type="default" style={styles.errorText}>
            {weatherError || 'Weather data not available'}
          </ThemedText>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={fetchLocationAndWeather}
          >
            <ThemedText type="default" style={styles.retryButtonText}>
              Retry
            </ThemedText>
          </TouchableOpacity>
        </ThemedView>
      );
    }

    const conditionInfo = getWeatherCondition(weatherData.weather_code);
    const stormRisk = getStormRisk(
      weatherData.wind_speed_10m || 0,
      weatherData.precipitation || 0,
      weatherData.weather_code || 0,
    );

    return (
      <ThemedView type="backgroundElement" style={styles.weatherCard}>
        <ThemedText type="subtitle">🌤️ Current Weather</ThemedText>
        <View style={styles.weatherGrid}>
          <View style={styles.weatherItem}>
            <ThemedText type="small">Condition</ThemedText>
            <ThemedText type="default">
              {conditionInfo.icon} {conditionInfo.text}
            </ThemedText>
          </View>
          <View style={styles.weatherItem}>
            <ThemedText type="small">Temperature</ThemedText>
            <ThemedText type="default">
              {weatherData.temperature_2m?.toFixed(1) || 'N/A'}°C
            </ThemedText>
          </View>
          <View style={styles.weatherItem}>
            <ThemedText type="small">Wind Speed</ThemedText>
            <ThemedText type="default">
              {weatherData.wind_speed_10m?.toFixed(1) || 'N/A'} km/h
            </ThemedText>
          </View>
          <View style={styles.weatherItem}>
            <ThemedText type="small">Storm Risk</ThemedText>
            <ThemedText type="default">{stormRisk}</ThemedText>
          </View>
        </View>
      </ThemedView>
    );
  };

  // Location Info Component
  const renderLocationInfo = () => {
    if (locationError) {
      return (
        <ThemedView type="backgroundElement" style={styles.locationCard}>
          <ThemedText type="subtitle">📍 Location</ThemedText>
          <ThemedText type="default" style={styles.errorText}>
            {locationError}
          </ThemedText>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={fetchLocationAndWeather}
          >
            <ThemedText type="default" style={styles.retryButtonText}>
              Retry
            </ThemedText>
          </TouchableOpacity>
        </ThemedView>
      );
    }

    if (!location) {
      return (
        <ThemedView type="backgroundElement" style={styles.locationCard}>
          <ThemedText type="subtitle">📍 Location</ThemedText>
          <ThemedText type="default">Waiting for location...</ThemedText>
        </ThemedView>
      );
    }

    return (
      <ThemedView type="backgroundElement" style={styles.locationCard}>
        <ThemedText type="subtitle">📍 Location</ThemedText>
        <ThemedText type="default">{location.address}</ThemedText>
        <ThemedText type="small" style={styles.coordinates}>
          {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
        </ThemedText>
      </ThemedView>
    );
  };

  // Camera
  if (step === 'camera') {
    return (
      <StormCamera
        onPhotoTaken={handlePhotoTaken}
        onClose={handleCloseCamera}
      />
    );
  }

  // Screen
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <ThemedText type="title" style={styles.title}>
              🌪️ Storm Report
            </ThemedText>
            <ThemedText type="default" style={styles.subtitle}>
              Document storm observations with photos and data
            </ThemedText>
          </View>

          {/* Preview Photo */}
          {photo && (
            <ThemedView type="backgroundElement" style={styles.photoCard}>
              <View style={styles.photoHeader}>
                <ThemedText type="subtitle">📸 Storm Photo</ThemedText>
                <TouchableOpacity onPress={handleRetakePhoto}>
                  <ThemedText type="default" style={styles.retakeText}>
                    Retake
                  </ThemedText>
                </TouchableOpacity>
              </View>
              <Image source={{ uri: photo.uri }} style={styles.photoPreview} />
            </ThemedView>
          )}

          {/* Weather Info */}
          {renderWeatherInfo()}

          {/* Location Info */}
          {renderLocationInfo()}

          {/* Select Storm Type */}
          <ThemedView type="backgroundElement" style={styles.stormTypeCard}>
            <ThemedText type="subtitle">🌪️ Storm Type</ThemedText>
            <ThemedText type="small" style={styles.stormTypeDescription}>
              {STORM_TYPE_DESCRIPTIONS[stormType]}
            </ThemedText>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.stormTypeScroll}
            >
              {STORM_TYPES.map((type) => (
                <TouchableOpacity
                  key={type.value}
                  style={[
                    styles.stormTypeButton,
                    stormType === type.value && styles.stormTypeButtonSelected,
                  ]}
                  onPress={() => setStormType(type.value)}
                >
                  <ThemedText type="default" style={styles.stormTypeIcon}>
                    {type.icon}
                  </ThemedText>
                  <ThemedText
                    type="default"
                    style={[
                      styles.stormTypeLabel,
                      stormType === type.value && styles.stormTypeLabelSelected,
                    ]}
                  >
                    {type.label}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </ThemedView>

          {/* Input Notes */}
          <ThemedView type="backgroundElement" style={styles.notesCard}>
            <ThemedText type="subtitle">📝 Observations & Notes</ThemedText>
            <ThemedText type="small" style={styles.notesHint}>
              Describe what you see (minimum 10 characters)
            </ThemedText>
            <TextInput
              style={styles.notesInput}
              value={notes}
              onChangeText={setNotes}
              placeholder="Describe the storm conditions, intensity, duration, and any notable observations..."
              placeholderTextColor="#999"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <ThemedText type="small" style={styles.charCount}>
              {notes.length} characters
            </ThemedText>
          </ThemedView>

          {/* Save Button */}
          <TouchableOpacity
            style={[
              styles.saveButton,
              (!photo || notes.length < 10 || saving) &&
                styles.saveButtonDisabled,
            ]}
            onPress={handleSaveReport}
            disabled={!photo || notes.length < 10 || saving}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <ThemedText type="default" style={styles.saveButtonText}>
                💾 Save Storm Report
              </ThemedText>
            )}
          </TouchableOpacity>

          {/* Cancel Button */}
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={handleRetakePhoto}
          >
            <ThemedText type="default" style={styles.cancelButtonText}>
              Cancel
            </ThemedText>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.three,
    maxWidth: MaxContentWidth,
  },
  scrollContent: {
    paddingVertical: Spacing.three,
    gap: Spacing.three,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  title: {
    textAlign: 'center',
    fontSize: 28,
    fontWeight: 'bold',
  },
  subtitle: {
    textAlign: 'center',
    opacity: 0.7,
  },
  photoCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  photoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  retakeText: {
    color: '#208AEF',
    fontWeight: '600',
  },
  photoPreview: {
    width: '100%',
    height: 200,
    borderRadius: Spacing.two,
  },
  weatherCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  weatherLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
  },
  weatherLoadingText: {
    opacity: 0.7,
  },
  weatherGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  weatherItem: {
    flex: 1,
    minWidth: '45%',
    gap: Spacing.one,
  },
  locationCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  coordinates: {
    opacity: 0.6,
    fontFamily: 'monospace',
  },
  errorText: {
    color: '#ff4757',
    opacity: 0.8,
  },
  retryButton: {
    backgroundColor: '#208AEF',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Spacing.one,
    alignSelf: 'flex-start',
    marginTop: Spacing.one,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  stormTypeCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  stormTypeDescription: {
    opacity: 0.7,
    marginBottom: Spacing.two,
  },
  stormTypeScroll: {
    flexGrow: 0,
  },
  stormTypeButton: {
    alignItems: 'center',
    padding: Spacing.two,
    borderRadius: Spacing.two,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    marginRight: Spacing.two,
    minWidth: 80,
  },
  stormTypeButtonSelected: {
    backgroundColor: '#208AEF',
  },
  stormTypeIcon: {
    fontSize: 24,
    marginBottom: Spacing.one,
  },
  stormTypeLabel: {
    fontSize: 12,
    textAlign: 'center',
  },
  stormTypeLabelSelected: {
    color: '#ffffff',
    fontWeight: '600',
  },
  notesCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  notesHint: {
    opacity: 0.7,
  },
  notesInput: {
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: Spacing.two,
    padding: Spacing.two,
    minHeight: 100,
    fontSize: 14,
    lineHeight: 20,
  },
  charCount: {
    textAlign: 'right',
    opacity: 0.6,
  },
  saveButton: {
    backgroundColor: '#208AEF',
    padding: Spacing.three,
    borderRadius: Spacing.two,
    alignItems: 'center',
    marginTop: Spacing.two,
  },
  saveButtonDisabled: {
    backgroundColor: '#a0a0a0',
    opacity: 0.7,
  },
  saveButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
  cancelButton: {
    padding: Spacing.three,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: '600',
  },
});
