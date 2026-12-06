import { AndroidHaptics, NotificationFeedbackType, notificationAsync, performAndroidHapticsAsync, selectionAsync } from 'expo-haptics';
import { Platform } from 'react-native';

export function tickSelection() {
  if (Platform.OS === 'android') {
    void performAndroidHapticsAsync(AndroidHaptics.Segment_Tick).catch(() => {});
  } else if (Platform.OS === 'ios') {
    void selectionAsync().catch(() => {});
  }
}

export function confirmSuccess() {
  if (Platform.OS === 'android') {
    void performAndroidHapticsAsync(AndroidHaptics.Confirm).catch(() => {});
  } else if (Platform.OS === 'ios') {
    void notificationAsync(NotificationFeedbackType.Success).catch(() => {});
  }
}
