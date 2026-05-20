import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import * as SecureStore from '../utils/secureStore';

interface LoginRegisterScreenProps {
  trpc: any;
  onLoginSuccess: (token: string) => void;
}

export default function LoginRegisterScreen({
  trpc,
  onLoginSuccess,
}: LoginRegisterScreenProps) {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loginMutation = trpc.user.login.useMutation();
  const registerMutation = trpc.user.register.useMutation();

  const handleSubmit = async () => {
    if (!email || !password) {
      setErrorMsg('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      if (isLoginMode) {
        // Run login
        const res = await loginMutation.mutateAsync({
          email: email.trim().toLowerCase(),
          password,
        });

        if (res && res.token) {
          await SecureStore.setItemAsync('jwt_token', res.token);
          onLoginSuccess(res.token);
        } else {
          setErrorMsg('Authentication succeeded but token was not returned.');
        }
      } else {
        // Run registration
        const res = await registerMutation.mutateAsync({
          email: email.trim().toLowerCase(),
          password,
        });

        if (res && res.email) {
          setSuccessMsg('Account created! You can now sign in.');
          setIsLoginMode(true);
          setPassword('');
        }
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      setErrorMsg(err.message || 'An error occurred during authentication.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.card}>
          {/* Brand */}
          <View style={styles.brandRow}>
            <View style={styles.brandDot} />
            <Text style={styles.brandName}>MicroVest</Text>
          </View>

          <Text style={styles.title}>
            {isLoginMode ? 'Welcome back' : 'Create your account'}
          </Text>
          <Text style={styles.subtitle}>
            {isLoginMode
              ? 'Sign in to access your portfolio'
              : 'Start tracking your micro-investments'}
          </Text>

          {successMsg && (
            <View style={styles.successBanner}>
              <Text style={styles.successText}>{successMsg}</Text>
            </View>
          )}
          {errorMsg && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#4a4f63"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor="#4a4f63"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <TouchableOpacity
            style={[styles.submitButton, loading && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#141821" />
            ) : (
              <Text style={styles.submitText}>
                {isLoginMode ? 'Sign In' : 'Create Account'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.toggleButton}
            onPress={() => {
              setIsLoginMode(!isLoginMode);
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            disabled={loading}
          >
            <Text style={styles.toggleText}>
              {isLoginMode
                ? "Don't have an account? "
                : 'Already have an account? '}
              <Text style={styles.toggleHighlight}>
                {isLoginMode ? 'Sign Up' : 'Sign In'}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#141821',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#1e2230',
    borderRadius: 20,
    padding: 36,
    borderWidth: 1,
    borderColor: '#2d3348',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#c9a54e',
    marginRight: 8,
  },
  brandName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#c9a54e',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#f0ece2',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7186',
    marginBottom: 28,
    lineHeight: 20,
  },
  successBanner: {
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.25)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 18,
  },
  successText: {
    color: '#66bb6a',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  errorBanner: {
    backgroundColor: 'rgba(224, 108, 117, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(224, 108, 117, 0.25)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 18,
  },
  errorText: {
    color: '#e06c75',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  inputContainer: {
    width: '100%',
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8a8f9e',
    marginBottom: 8,
  },
  input: {
    width: '100%',
    backgroundColor: '#141821',
    borderWidth: 1,
    borderColor: '#2d3348',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#f0ece2',
    fontSize: 15,
  },
  submitButton: {
    backgroundColor: '#c9a54e',
    width: '100%',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  submitText: {
    color: '#141821',
    fontSize: 15,
    fontWeight: '700',
  },
  toggleButton: {
    marginTop: 22,
    alignItems: 'center',
  },
  toggleText: {
    color: '#6b7186',
    fontSize: 13,
    fontWeight: '500',
  },
  toggleHighlight: {
    color: '#c9a54e',
    fontWeight: '700',
  },
});
