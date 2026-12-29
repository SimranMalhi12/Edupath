import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Backend port (matches backend/.env PORT=5001)
const BACKEND_PORT = 5001;

const getExpoHostIp = (): string | null => {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as any).manifest?.debuggerHost;

  if (typeof hostUri !== 'string' || !hostUri) {
    return null;
  }

  const host = hostUri.split(':')[0];
  if (!host || host === 'localhost' || host === '127.0.0.1') {
    return null;
  }

  return host;
};

export const getApiBaseUrl = (): string => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.trim().replace(/\/+$/, '');
  }

  if (Platform.OS === 'web') {
    return `http://localhost:${BACKEND_PORT}/api`;
  }

  // Physical Android / iOS device via Expo Go (auto-detects laptop LAN IP from Metro)
  const detectedHost = getExpoHostIp();
  if (detectedHost) {
    return `http://${detectedHost}:${BACKEND_PORT}/api`;
  }

  // Android emulator uses 10.0.2.2; iOS simulator uses localhost
  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${BACKEND_PORT}/api`;
  }

  return `http://localhost:${BACKEND_PORT}/api`;
};

export const API_URL = getApiBaseUrl();

export const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});

// Attach JWT token from AsyncStorage to every request
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let unauthorizedHandler: (() => void) | null = null;

export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  unauthorizedHandler = handler;
};

// Clear stale/expired tokens on 401 and log clear network errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const url: string = error?.config?.url || '';

    if (status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
      await AsyncStorage.removeItem('userToken');
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }

    if (!error?.response) {
      console.warn(`[API] Network error connecting to ${API_URL}${url}:`, error?.message);
    }

    return Promise.reject(error);
  }
);

export default api;
