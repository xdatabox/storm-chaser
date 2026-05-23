import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import {
  STORM_TYPES,
  STORM_TYPE_DESCRIPTIONS,
  StormReport,
} from '@/types/storm';
import { deleteStormReport, getStormReport } from '@/utils/stormStorage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  Share,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function StormDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [report, setReport] = useState<StormReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [mapUrl, setMapUrl] = useState<string>('');

  // Load Report
  useEffect(() => {
    loadReport();
  }, [id]);

  const loadReport = async () => {
    if (!id) return;

    try {
      const reportData = await getStormReport(id);
      if (reportData) {
        setReport(reportData);

        // Generate Map URL
        const url = `https://www.google.com/maps?q=${reportData.location.latitude},${reportData.location.longitude}`;
        setMapUrl(url);
      } else {
        Alert.alert('Error', 'Storm report not found');
        router.back();
      }
    } catch (error) {
      console.error('Error loading report:', error);
      Alert.alert('Error', 'Failed to load storm report');
    } finally {
      setLoading(false);
    }
  };

  // Delete Report
  const handleDelete = () => {
    if (!report) return;

    Alert.alert(
      'Delete Report',
      'Are you sure you want to delete this storm report?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteStormReport(report.id);
            if (success) {
              Alert.alert('Success', 'Report deleted successfully', [
                { text: 'OK', onPress: () => router.back() },
              ]);
            } else {
              Alert.alert('Error', 'Failed to delete report');
            }
          },
        },
      ],
    );
  };

  // Share
  const handleShare = async () => {
    if (!report) return;

    try {
      const stormType =
        STORM_TYPES.find((t) => t.value === report.stormType)?.label ||
        report.stormType;
      const date = new Date(report.dateTime).toLocaleString();

      const message =
        `🌪️ Storm Report\n\n` +
        `Type: ${stormType}\n` +
        `Location: ${report.location.address || `${report.location.latitude.toFixed(4)}, ${report.location.longitude.toFixed(4)}`}\n` +
        `Date: ${date}\n` +
        `Weather: ${report.weatherConditions}\n` +
        `Notes: ${report.notes}\n\n` +
        `Recorded with StormChaser App`;

      await Share.share({
        message,
        title: 'Storm Report',
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  //  Open Map
  const handleOpenMap = () => {
    if (mapUrl) {
      Linking.openURL(mapUrl).catch((err) => {
        console.error('Error opening map:', err);
        Alert.alert('Error', 'Could not open map application');
      });
    }
  };

  //  Weather Card
  const renderWeatherCard = () => {
    if (!report) return null;

    return (
      <ThemedView type="backgroundElement" style={styles.infoCard}>
        <ThemedText type="subtitle">🌤️ Weather Conditions</ThemedText>
        <View style={styles.weatherGrid}>
          <View style={styles.weatherItem}>
            <ThemedText type="small">Condition</ThemedText>
            <ThemedText type="default">{report.weatherConditions}</ThemedText>
          </View>

          {report.temperature !== undefined && (
            <View style={styles.weatherItem}>
              <ThemedText type="small">Temperature</ThemedText>
              <ThemedText type="default">
                {report.temperature.toFixed(1)}°C
              </ThemedText>
            </View>
          )}

          {report.windSpeed !== undefined && (
            <View style={styles.weatherItem}>
              <ThemedText type="small">Wind Speed</ThemedText>
              <ThemedText type="default">
                {report.windSpeed.toFixed(1)} km/h
              </ThemedText>
            </View>
          )}

          {report.humidity !== undefined && (
            <View style={styles.weatherItem}>
              <ThemedText type="small">Humidity</ThemedText>
              <ThemedText type="default">{report.humidity}%</ThemedText>
            </View>
          )}

          {report.rain !== undefined && (
            <View style={styles.weatherItem}>
              <ThemedText type="small">Rain</ThemedText>
              <ThemedText type="default">
                {report.rain.toFixed(1)} mm
              </ThemedText>
            </View>
          )}
        </View>
      </ThemedView>
    );
  };

  // Location Card
  const renderLocationCard = () => {
    if (!report) return null;

    return (
      <ThemedView type="backgroundElement" style={styles.infoCard}>
        <ThemedText type="subtitle">📍 Location</ThemedText>
        <ThemedText type="default">
          {report.location.address || 'No address available'}
        </ThemedText>
        <ThemedText type="small" style={styles.coordinates}>
          {report.location.latitude.toFixed(6)},{' '}
          {report.location.longitude.toFixed(6)}
        </ThemedText>

        <TouchableOpacity style={styles.mapButton} onPress={handleOpenMap}>
          <ThemedText type="default" style={styles.mapButtonText}>
            🗺️ Open in Maps
          </ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  };

  // Storm Type Card
  const renderStormTypeCard = () => {
    if (!report) return null;

    const typeInfo = STORM_TYPES.find((t) => t.value === report.stormType);

    return (
      <ThemedView type="backgroundElement" style={styles.infoCard}>
        <ThemedText type="subtitle">🌪️ Storm Type</ThemedText>
        <View style={styles.stormTypeHeader}>
          <ThemedText type="title" style={styles.stormTypeIcon}>
            {typeInfo?.icon || '🌤️'}
          </ThemedText>
          <View style={styles.stormTypeText}>
            <ThemedText type="title">
              {typeInfo?.label || report.stormType}
            </ThemedText>
            <ThemedText type="small" style={styles.stormTypeDescription}>
              {STORM_TYPE_DESCRIPTIONS[report.stormType]}
            </ThemedText>
          </View>
        </View>
      </ThemedView>
    );
  };

  // Note Card
  const renderNotesCard = () => {
    if (!report) return null;

    return (
      <ThemedView type="backgroundElement" style={styles.infoCard}>
        <ThemedText type="subtitle">📝 Observations & Notes</ThemedText>
        <ThemedText type="default" style={styles.notesText}>
          {report.notes}
        </ThemedText>
      </ThemedView>
    );
  };

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.centerContent}>
            <ThemedText type="default">Loading storm report...</ThemedText>
          </View>
        </SafeAreaView>
      </ThemedView>
    );
  }

  if (!report) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.centerContent}>
            <ThemedText type="title">Report Not Found</ThemedText>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <ThemedText type="default" style={styles.backButtonText}>
                Go Back
              </ThemedText>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </ThemedView>
    );
  }

  const date = new Date(report.dateTime);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => router.back()}
              >
                <ThemedText type="default" style={styles.backButtonText}>
                  ← Back
                </ThemedText>
              </TouchableOpacity>

              <View style={styles.headerActions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={handleShare}
                >
                  <ThemedText type="default" style={styles.actionButtonText}>
                    Share
                  </ThemedText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionButton, styles.deleteButton]}
                  onPress={handleDelete}
                >
                  <ThemedText type="default" style={styles.deleteButtonText}>
                    Delete
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>

            <ThemedText type="title" style={styles.title}>
              Storm Report
            </ThemedText>
            <ThemedText type="default" style={styles.date}>
              {date.toLocaleDateString()} •{' '}
              {date.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </ThemedText>
          </View>

          {/* Image */}
          <Image source={{ uri: report.photoUri }} style={styles.photo} />

          {/* Storm Type */}
          {renderStormTypeCard()}

          {/* Weather */}
          {renderWeatherCard()}

          {/* Location */}
          {renderLocationCard()}

          {/* Note */}
          {renderNotesCard()}

          {/* Action Button */}
          <View style={styles.bottomActions}>
            <TouchableOpacity
              style={styles.newReportButton}
              onPress={() => router.push('/storm-report')}
            >
              <ThemedText type="default" style={styles.newReportButtonText}>
                📸 Create New Report
              </ThemedText>
            </TouchableOpacity>
          </View>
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
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.six,
    gap: Spacing.three,
  },
  header: {
    gap: Spacing.two,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  backButton: {
    padding: Spacing.two,
  },
  backButtonText: {
    color: '#208AEF',
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  actionButton: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Spacing.one,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  actionButtonText: {
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: 'rgba(255, 71, 87, 0.1)',
  },
  deleteButtonText: {
    color: '#ff4757',
    fontWeight: '600',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  date: {
    opacity: 0.7,
  },
  photo: {
    width: '100%',
    height: 250,
    borderRadius: Spacing.three,
  },
  infoCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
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
  coordinates: {
    opacity: 0.6,
    fontFamily: 'monospace',
    marginTop: Spacing.one,
  },
  mapButton: {
    backgroundColor: '#208AEF',
    padding: Spacing.two,
    borderRadius: Spacing.two,
    alignItems: 'center',
    marginTop: Spacing.two,
  },
  mapButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  stormTypeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  stormTypeIcon: {
    fontSize: 40,
  },
  stormTypeText: {
    flex: 1,
  },
  stormTypeDescription: {
    opacity: 0.7,
    marginTop: Spacing.one,
  },
  notesText: {
    lineHeight: 22,
  },
  bottomActions: {
    marginTop: Spacing.two,
  },
  newReportButton: {
    backgroundColor: '#208AEF',
    padding: Spacing.three,
    borderRadius: Spacing.two,
    alignItems: 'center',
  },
  newReportButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
});
