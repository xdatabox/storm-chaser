import { StormReport } from '@/types/storm';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@stormchaser_reports';

/**
 * Load all storm report
 */
export const getAllStormReports = async (): Promise<StormReport[]> => {
  try {
    const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : [];
  } catch (error) {
    console.error('Error getting storm reports:', error);
    return [];
  }
};

/**
 * Save storm data
 */
export const saveStormReport = async (
  report: Omit<StormReport, 'id'>,
): Promise<StormReport | null> => {
  try {
    const reports = await getAllStormReports();
    const newReport: StormReport = {
      ...report,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    };

    reports.unshift(newReport);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    return newReport;
  } catch (error) {
    console.error('Error saving storm report:', error);
    return null;
  }
};

/**
 * Load special storm data
 */
export const getStormReport = async (
  id: string,
): Promise<StormReport | null> => {
  try {
    const reports = await getAllStormReports();
    return reports.find((report) => report.id === id) || null;
  } catch (error) {
    console.error('Error getting storm report:', error);
    return null;
  }
};

/**
 * Remove one
 */
export const deleteStormReport = async (id: string): Promise<boolean> => {
  try {
    const reports = await getAllStormReports();
    const filteredReports = reports.filter((report) => report.id !== id);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filteredReports));
    return true;
  } catch (error) {
    console.error('Error deleting storm report:', error);
    return false;
  }
};

/**
 * Remove all
 */
export const clearAllStormReports = async (): Promise<boolean> => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.error('Error clearing storm reports:', error);
    return false;
  }
};

/**
 * Edit report
 */
export const updateStormReport = async (
  id: string,
  updates: Partial<StormReport>,
): Promise<StormReport | null> => {
  try {
    const reports = await getAllStormReports();
    const index = reports.findIndex((report) => report.id === id);

    if (index === -1) return null;

    const updatedReport = { ...reports[index], ...updates };
    reports[index] = updatedReport;

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    return updatedReport;
  } catch (error) {
    console.error('Error updating storm report:', error);
    return null;
  }
};

/**
 * Filter reports
 */
export const getStormReportsByType = async (
  stormType: string,
): Promise<StormReport[]> => {
  try {
    const reports = await getAllStormReports();
    return reports.filter((report) => report.stormType === stormType);
  } catch (error) {
    console.error('Error filtering storm reports:', error);
    return [];
  }
};

/**
 * Filter by date
 */
export const getStormReportsByDate = async (
  date: Date,
): Promise<StormReport[]> => {
  try {
    const reports = await getAllStormReports();
    const targetDate = date.toISOString().split('T')[0]; // YYYY-MM-DD

    return reports.filter((report) => {
      const reportDate = new Date(report.dateTime).toISOString().split('T')[0];
      return reportDate === targetDate;
    });
  } catch (error) {
    console.error('Error filtering storm reports by date:', error);
    return [];
  }
};

/**
 * Load reports
 */
export interface StormStats {
  totalReports: number;
  byStormType: Record<string, number>;
  byMonth: Record<string, number>;
  latestReport?: StormReport;
}

export const getStormStats = async (): Promise<StormStats> => {
  try {
    const reports = await getAllStormReports();

    // storm type stat
    const byStormType: Record<string, number> = {};
    reports.forEach((report) => {
      byStormType[report.stormType] = (byStormType[report.stormType] || 0) + 1;
    });

    // monthly stat
    const byMonth: Record<string, number> = {};
    reports.forEach((report) => {
      const date = new Date(report.dateTime);
      const monthKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
      byMonth[monthKey] = (byMonth[monthKey] || 0) + 1;
    });

    return {
      totalReports: reports.length,
      byStormType,
      byMonth,
      latestReport: reports[0], // up-to-date report
    };
  } catch (error) {
    console.error('Error getting storm stats:', error);
    return {
      totalReports: 0,
      byStormType: {},
      byMonth: {},
    };
  }
};
