import { Platform } from 'react-native';
import * as ExpoSecureStore from 'expo-secure-store';

/**
 * Platform-aware storage wrapper that uses expo-secure-store on native devices
 * and falls back to localStorage in standard web browsers.
 */

export async function setItemAsync(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      localStorage.setItem(key, value);
    } catch (err) {
      console.error('Failed to set item in localStorage:', err);
    }
  } else {
    await ExpoSecureStore.setItemAsync(key, value);
  }
}

export async function getItemAsync(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return localStorage.getItem(key);
    } catch (err) {
      console.error('Failed to get item from localStorage:', err);
      return null;
    }
  } else {
    return await ExpoSecureStore.getItemAsync(key);
  }
}

export async function deleteItemAsync(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      localStorage.removeItem(key);
    } catch (err) {
      console.error('Failed to delete item from localStorage:', err);
    }
  } else {
    await ExpoSecureStore.deleteItemAsync(key);
  }
}
