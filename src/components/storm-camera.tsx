import { Spacing } from '@/constants/theme';
import { CameraType, CameraView, useCameraPermissions } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

interface StormCameraProps {
  onPhotoTaken: (photoUri: string) => void;
  onClose: () => void;
}

export default function StormCamera({
  onPhotoTaken,
  onClose,
}: StormCameraProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraType, setCameraType] = useState<CameraType>('back');
  const [isTakingPhoto, setIsTakingPhoto] = useState(false);
  const cameraRef = useRef<CameraView>(null);

  // Check authentication of camera
  useEffect(() => {
    if (permission && !permission.granted) {
      Alert.alert(
        'Camera Permission Required',
        'This app needs camera access to take storm photos.',
        [
          { text: 'Cancel', style: 'cancel', onPress: onClose },
          { text: 'Grant Permission', onPress: requestPermission },
        ],
      );
    }
  }, [permission]);

  // Record
  const takePhoto = async () => {
    if (!cameraRef.current || isTakingPhoto) return;

    try {
      setIsTakingPhoto(true);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: false,
        exif: true,
      });

      if (photo?.uri) {
        onPhotoTaken(photo.uri);
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    } finally {
      setIsTakingPhoto(false);
    }
  };

  // Turn on/off camera
  const toggleCameraType = () => {
    setCameraType((current) => (current === 'back' ? 'front' : 'back'));
  };

  // Without permission
  if (!permission) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" />
          <ThemedText type="default" style={styles.loadingText}>
            Checking camera permissions...
          </ThemedText>
        </View>
      </ThemedView>
    );
  }

  if (!permission.granted) {
    return (
      <ThemedView style={styles.container}>
        <View style={styles.centerContent}>
          <ThemedText type="title" style={styles.permissionText}>
            📸 Camera Access Needed
          </ThemedText>
          <ThemedText type="default" style={styles.permissionDescription}>
            Grant camera permission to take storm photos
          </ThemedText>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={requestPermission}
          >
            <ThemedText type="default" style={styles.permissionButtonText}>
              Grant Permission
            </ThemedText>
          </TouchableOpacity>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <ThemedText type="default" style={styles.closeButtonText}>
              Close
            </ThemedText>
          </TouchableOpacity>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={cameraType}
        mode="picture"
      >
        <View style={styles.controls}>
          <View style={styles.topControls}>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <ThemedText type="default" style={styles.closeButtonText}>
                ✕
              </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.flipButton}
              onPress={toggleCameraType}
            >
              <ThemedText type="default" style={styles.flipButtonText}>
                🔄
              </ThemedText>
            </TouchableOpacity>
          </View>

          <View style={styles.bottomControls}>
            <ThemedText type="subtitle" style={styles.cameraInstruction}>
              Point camera at the storm
            </ThemedText>

            <TouchableOpacity
              style={[
                styles.captureButton,
                isTakingPhoto && styles.captureButtonDisabled,
              ]}
              onPress={takePhoto}
              disabled={isTakingPhoto}
            >
              <View style={styles.captureButtonInner}>
                {isTakingPhoto ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <View style={styles.captureButtonIcon} />
                )}
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </CameraView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  controls: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'space-between',
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: Spacing.three,
    paddingTop: Spacing.four,
  },
  closeButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  flipButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  flipButtonText: {
    color: '#ffffff',
    fontSize: 20,
  },
  bottomControls: {
    alignItems: 'center',
    paddingBottom: Spacing.five,
  },
  cameraInstruction: {
    color: '#ffffff',
    marginBottom: Spacing.three,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#ffffff',
  },
  captureButtonDisabled: {
    opacity: 0.7,
  },
  captureButtonInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ff4757',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  loadingText: {
    marginTop: Spacing.two,
    opacity: 0.7,
  },
  permissionText: {
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
  permissionDescription: {
    textAlign: 'center',
    opacity: 0.8,
    marginBottom: Spacing.three,
  },
  permissionButton: {
    backgroundColor: '#208AEF',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
    marginBottom: Spacing.two,
  },
  permissionButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
});
