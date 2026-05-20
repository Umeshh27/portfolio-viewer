import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, AppState } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { httpBatchLink } from '@trpc/client';
import * as SecureStore from './src/utils/secureStore';
import { StatusBar } from 'expo-status-bar';

import { trpc } from './src/utils/trpc';
import BiometricGate from './src/components/BiometricGate';
import LoginRegisterScreen from './src/screens/LoginRegisterScreen';
import PortfolioDashboard from './src/screens/PortfolioDashboard';

export default function App() {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        retry: false,
      },
    },
  }));

  const [authToken, setAuthToken] = useState<string | null>(null);

  // Setup tRPC Client pointing to backend. Uses SecureStore for tokens.
  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: 'http://localhost:4000/trpc',
          async headers() {
            try {
              const token = await SecureStore.getItemAsync('jwt_token');
              return token ? { Authorization: `Bearer ${token}` } : {};
            } catch (err) {
              console.error('Failed to resolve JWT from SecureStore inside headers:', err);
              return {};
            }
          },
        }),
      ],
    })
  );

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        <AppContent trpc={trpc} />
      </QueryClientProvider>
    </trpc.Provider>
  );
}

interface AppContentProps {
  trpc: any;
}

function AppContent({ trpc }: AppContentProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAppLocked, setIsAppLocked] = useState(true);
  const [backgroundTime, setBackgroundTime] = useState<number | null>(null);

  // AppState references for background timeout tracking
  const appState = useRef(AppState.currentState);

  // 1. App Startup: check if a JWT exists in expo-secure-store.
  useEffect(() => {
    const checkUserSession = async () => {
      try {
        const token = await SecureStore.getItemAsync('jwt_token');
        if (token) {
          setIsLoggedIn(true);
          setIsAppLocked(true); // Lock the dashboard by default on boot
        } else {
          setIsLoggedIn(false);
          setIsAppLocked(false); // No biometric gate needed if not logged in
        }
      } catch (err) {
        console.error('SecureStore read error on boot:', err);
        setIsLoggedIn(false);
        setIsAppLocked(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkUserSession();
  }, []);

  // 2. App State Listener: Lock if backgrounded for more than 5 minutes (300 seconds)
  useEffect(() => {
    const handleAppStateChange = (nextAppState: string) => {
      console.log(`AppState transition: ${appState.current} -> ${nextAppState}`);

      if (appState.current === 'active' && nextAppState.match(/inactive|background/)) {
        // App is entering the background. Record the timestamp.
        console.log('App entered background. Recording timestamp.');
        setBackgroundTime(Date.now());
      }

      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        // App is returning to the foreground
        console.log('App returned to foreground. Assessing background duration.');

        if (backgroundTime && isLoggedIn) {
          const elapsedSeconds = (Date.now() - backgroundTime) / 1000;
          console.log(`Seconds spent in background: ${elapsedSeconds}`);

          // Enforce 300-second (5-minute) timeout rule
          if (elapsedSeconds >= 300) {
            console.log('RE_AUTH_TRIGGERED');
            setIsAppLocked(true);
          }
        }
      }

      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [backgroundTime, isLoggedIn]);

  const handleLoginSuccess = async (token: string) => {
    setIsLoggedIn(true);
    setIsAppLocked(false); // Access dashboard directly on first login
  };

  const handleLogout = async () => {
    try {
      await SecureStore.deleteItemAsync('jwt_token');
      setIsLoggedIn(false);
      setIsAppLocked(false);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleBiometricSuccess = () => {
    console.log('Biometric gate unlocked successfully.');
    setIsAppLocked(false);
  };

  // Render loading indicator during startup check
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#c9a54e" />
        <Text style={styles.loadingText}>Preparing your portfolio...</Text>
      </View>
    );
  }

  // Auth Flow Router
  if (!isLoggedIn) {
    return <LoginRegisterScreen trpc={trpc} onLoginSuccess={handleLoginSuccess} />;
  }

  // Biometric Gate Route (Dashboard is not mounted or accessible until unlocked)
  if (isAppLocked) {
    return <BiometricGate onSuccess={handleBiometricSuccess} />;
  }

  // Premium Portfolio Dashboard (Has testID="portfolio-dashboard")
  return <PortfolioDashboard trpc={trpc} onLogout={handleLogout} />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#141821',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: '#6b7186',
    fontSize: 14,
    fontWeight: '500',
  },
});
