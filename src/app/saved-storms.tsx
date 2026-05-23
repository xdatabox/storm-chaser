import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { STORM_TYPES, StormReport } from '@/types/storm';
import {
  deleteStormReport,
  getAllStormReports,
  getStormStats,
  StormStats,
} from '@/utils/stormStorage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SavedStormsScreen() {
  const [reports, setReports] = useState<StormReport[]>([]);
  const [stats, setStats] = useState<StormStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const router = useRouter();

  // Load Report
  const loadReports = async () => {
    try {
      const allReports = await getAllStormReports();
      const stormStats = await getStormStats();

      // Filter Report
      let filteredReports = allReports;
      if (selectedType) {
        filteredReports = allReports.filter(
          (report) => report.stormType === selectedType,
        );
      }

      setReports(filteredReports);
      setStats(stormStats);
    } catch (error) {
      console.error('Error loading reports:', error);
      Alert.alert('Error', 'Failed to load storm reports');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [selectedType]);

  // Refresh
  const onRefresh = () => {
    setRefreshing(true);
    loadReports();
  };

  // Delete Report
  const handleDeleteReport = (id: string) => {
    Alert.alert(
      'Delete Report',
      'Are you sure you want to delete this storm report?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteStormReport(id);
            if (success) {
              loadReports();
            } else {
              Alert.alert('Error', 'Failed to delete report');
            }
          },
        },
      ],
    );
  };

  // Clear All
  const handleClearAll = () => {
    Alert.alert(
      'Clear All Reports',
      'Are you sure you want to delete all storm reports? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            // Delete Report
            const reports = await getAllStormReports();
            for (const report of reports) {
              await deleteStormReport(report.id);
            }
            loadReports();
          },
        },
      ],
    );
  };

  // View Report
  const handleViewReport = (report: StormReport) => {
    router.push({
      pathname: '/storm-detail',
      params: { id: report.id },
    });
  };

  // Stats Card
  const renderStatsCard = () => {
    if (!stats) return null;

    return (
      <ThemedView type="backgroundElement" style={styles.statsCard}>
        <ThemedText type="title" style={styles.statsTitle}>
          📊 Storm Statistics
        </ThemedText>

        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <ThemedText type="title" style={styles.statNumber}>
              {stats.totalReports}
            </ThemedText>
            <ThemedText type="small">Total Reports</ThemedText>
          </View>

          {stats.latestReport && (
            <View style={styles.statItem}>
              <ThemedText type="default" style={styles.statText}>
                Latest:{' '}
                {new Date(stats.latestReport.dateTime).toLocaleDateString()}
              </ThemedText>
              <ThemedText type="small">Most Recent</ThemedText>
            </View>
          )}
        </View>

        {/* by Storm Type */}
        {Object.keys(stats.byStormType).length > 0 && (
          <View style={styles.typeStats}>
            <ThemedText type="subtitle" style={styles.typeStatsTitle}>
              By Storm Type
            </ThemedText>
            <View style={styles.typeStatsGrid}>
              {Object.entries(stats.byStormType).map(([type, count]) => {
                const typeInfo = STORM_TYPES.find((t) => t.value === type);
                return (
                  <View key={type} style={styles.typeStatItem}>
                    <ThemedText type="default" style={styles.typeStatIcon}>
                      {typeInfo?.icon || '🌤️'}
                    </ThemedText>
                    <ThemedText type="default" style={styles.typeStatCount}>
                      {count}
                    </ThemedText>
                    <ThemedText type="small" style={styles.typeStatLabel}>
                      {typeInfo?.label || type}
                    </ThemedText>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ThemedView>
    );
  };

  // Filter Button
  const renderFilterButtons = () => {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
      >
        <TouchableOpacity
          style={[
            styles.filterButton,
            !selectedType && styles.filterButtonSelected,
          ]}
          onPress={() => setSelectedType(null)}
        >
          <ThemedText
            type="default"
            style={[
              styles.filterButtonText,
              !selectedType && styles.filterButtonTextSelected,
            ]}
          >
            All
          </ThemedText>
        </TouchableOpacity>

        {STORM_TYPES.map((type) => (
          <TouchableOpacity
            key={type.value}
            style={[
              styles.filterButton,
              selectedType === type.value && styles.filterButtonSelected,
            ]}
            onPress={() => setSelectedType(type.value)}
          >
            <ThemedText
              type="default"
              style={[
                styles.filterButtonText,
                selectedType === type.value && styles.filterButtonTextSelected,
              ]}
            >
              {type.icon} {type.label}
            </ThemedText>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  };

  // Report List
  const renderReportList = () => {
    if (loading && !refreshing) {
      return (
        <View style={styles.centerContent}>
          <ThemedText type="default">Loading storm reports...</ThemedText>
        </View>
      );
    }

    if (reports.length === 0) {
      return (
        <View style={styles.centerContent}>
          <ThemedText type="title" style={styles.emptyTitle}>
            📝 No Storm Reports
          </ThemedText>
          <ThemedText type="default" style={styles.emptyText}>
            {selectedType
              ? `No ${STORM_TYPES.find((t) => t.value === selectedType)?.label || selectedType} reports yet`
              : 'Create your first storm report using the camera!'}
          </ThemedText>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => router.push('/storm-report')}
          >
            <ThemedText type="default" style={styles.createButtonText}>
              Create Report
            </ThemedText>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.reportsList}>
        {reports.map((report) => {
          const typeInfo = STORM_TYPES.find(
            (t) => t.value === report.stormType,
          );
          const date = new Date(report.dateTime);

          return (
            <TouchableOpacity
              key={report.id}
              style={styles.reportCard}
              onPress={() => handleViewReport(report)}
              onLongPress={() => handleDeleteReport(report.id)}
            >
              {/* Preview Image */}
              <Image
                source={{ uri: report.photoUri }}
                style={styles.reportImage}
              />

              {/* Report Info */}
              <View style={styles.reportInfo}>
                <View style={styles.reportHeader}>
                  <View style={styles.reportType}>
                    <ThemedText type="default" style={styles.reportTypeIcon}>
                      {typeInfo?.icon || '🌤️'}
                    </ThemedText>
                    <ThemedText type="subtitle" style={styles.reportTypeText}>
                      {typeInfo?.label || report.stormType}
                    </ThemedText>
                  </View>
                  <ThemedText type="small" style={styles.reportDate}>
                    {date.toLocaleDateString()}{' '}
                    {date.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </ThemedText>
                </View>

                <ThemedText
                  type="default"
                  style={styles.reportLocation}
                  numberOfLines={1}
                >
                  📍{' '}
                  {report.location.address ||
                    `${report.location.latitude.toFixed(2)}, ${report.location.longitude.toFixed(2)}`}
                </ThemedText>

                <ThemedText type="default" style={styles.reportWeather}>
                  🌤️ {report.weatherConditions}
                  {report.temperature &&
                    ` • ${report.temperature.toFixed(1)}°C`}
                </ThemedText>

                {report.notes && (
                  <ThemedText
                    type="small"
                    style={styles.reportNotes}
                    numberOfLines={2}
                  >
                    {report.notes}
                  </ThemedText>
                )}

                <View style={styles.reportActions}>
                  <TouchableOpacity
                    style={styles.viewButton}
                    onPress={() => handleViewReport(report)}
                  >
                    <ThemedText type="small" style={styles.viewButtonText}>
                      View Details
                    </ThemedText>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={styles.scrollContent}
        >
          {/* header */}
          <View style={styles.header}>
            <ThemedText type="title" style={styles.title}>
              📋 Saved Storm Reports
            </ThemedText>
            <ThemedText type="default" style={styles.subtitle}>
              Your documented storm observations
            </ThemedText>
          </View>

          {/* Stats Card */}
          {renderStatsCard()}

          {/* Filter Button */}
          {renderFilterButtons()}

          {/* Report List */}
          {renderReportList()}

          {/* Action Button */}
          {reports.length > 0 && (
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.newReportButton}
                onPress={() => router.push('/storm-report')}
              >
                <ThemedText type="default" style={styles.newReportButtonText}>
                  📸 New Storm Report
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.clearButton}
                onPress={handleClearAll}
              >
                <ThemedText type="default" style={styles.clearButtonText}>
                  Clear All
                </ThemedText>
              </TouchableOpacity>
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
  statsCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  statsTitle: {
    fontSize: 20,
    marginBottom: Spacing.two,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.two,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  statText: {
    fontSize: 16,
    fontWeight: '600',
  },
  typeStats: {
    marginTop: Spacing.two,
  },
  typeStatsTitle: {
    marginBottom: Spacing.two,
  },
  typeStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  typeStatItem: {
    alignItems: 'center',
    padding: Spacing.two,
    borderRadius: Spacing.two,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    minWidth: 70,
  },
  typeStatIcon: {
    fontSize: 20,
    marginBottom: Spacing.one,
  },
  typeStatCount: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  typeStatLabel: {
    fontSize: 10,
    textAlign: 'center',
  },
  filterScroll: {
    flexGrow: 0,
    marginBottom: Spacing.two,
  },
  filterButton: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    marginRight: Spacing.two,
  },
  filterButtonSelected: {
    backgroundColor: '#208AEF',
  },
  filterButtonText: {
    fontWeight: '600',
  },
  filterButtonTextSelected: {
    color: '#ffffff',
  },
  centerContent: {
    alignItems: 'center',
    padding: Spacing.six,
    gap: Spacing.three,
  },
  emptyTitle: {
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.7,
    marginBottom: Spacing.three,
  },
  createButton: {
    backgroundColor: '#208AEF',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
  },
  createButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  reportsList: {
    gap: Spacing.three,
  },
  reportCard: {
    borderRadius: Spacing.three,
    overflow: 'hidden',
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  reportImage: {
    width: '100%',
    height: 150,
  },
  reportInfo: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reportType: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  reportTypeIcon: {
    fontSize: 20,
  },
  reportTypeText: {
    fontWeight: '600',
  },
  reportDate: {
    opacity: 0.6,
  },
  reportLocation: {
    opacity: 0.8,
  },
  reportWeather: {
    opacity: 0.8,
  },
  reportNotes: {
    opacity: 0.7,
    fontStyle: 'italic',
    marginTop: Spacing.one,
  },
  reportActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: Spacing.two,
  },
  viewButton: {
    backgroundColor: '#208AEF',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Spacing.one,
  },
  viewButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.three,
  },
  newReportButton: {
    flex: 1,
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
  clearButton: {
    padding: Spacing.three,
    borderRadius: Spacing.two,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ff4757',
  },
  clearButtonText: {
    color: '#ff4757',
    fontWeight: '600',
  },
});
