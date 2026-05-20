# Security Analysis & Architecture (SECURITY.md)

This document provides a detailed security analysis of the Biometric-Gated Micro-Investment Portfolio Viewer application. It details our threat modeling, defensive engineering design choices, and implementation details for authentication, authorization, local device security, and backend data integrity.

---

## 1. Threat Modeling & Attack Surface

In a micro-investment mobile application, we must protect against several key threat vectors:
1. **Physical Device Compromise / Shoulder Surfing**: Unauthorized physical access to an unlocked or locked mobile device.
2. **Man-in-the-Middle (MitM) Attacks**: Eavesdropping or modifying network traffic between the mobile client and the tRPC server.
3. **Database Compromise**: Malicious actors gaining access to the persistent storage.
4. **Token Theft / Session Hijacking**: Theft of JWTs stored on the client or intercepted in transit.
5. **API Abuse / Privilege Escalation**: Direct API calls to the server bypass the UI to manipulate another user's holdings.

---

## 2. Authentication & Authorization Architecture

### A. Device-Level Biometric Protection (The Biometric Gate)
To counter physical device access, we implement a biometric gate immediately upon application startup.
- **Biometric Integration**: We utilize `expo-local-authentication` to leverage hardware-backed biometrics (FaceID/TouchID on iOS, Fingerprint/Face authentication on Android).
- **Authentication Lifecycle**:
  - The main dashboard is completely shielded. We enforce a global react state variable `isAppLocked`. If true, the dashboard component is not mounted, avoiding any leak of financial data in the UI tree.
  - When the app is opened, biometrics are triggered. A successful response from the OS biometric service flips `isAppLocked` to `false`.
- **Background Timeout Re-Authentication**:
  - If a user background-locks the device or switches away, a background timer initiates.
  - If the application remains in the background for **more than 5 minutes (300 seconds)**, returning to the foreground automatically triggers the biometric gate and prints `RE_AUTH_TRIGGERED` for automated auditing. This protects users who lose physical custody of their active device.

### B. Client-Side Secure Storage
Authentication credentials (JWTs) are never stored in plain text or standard unsecured persistence layers like `AsyncStorage` (which writes to unencrypted JSON files).
- **expo-secure-store**: We use `expo-secure-store`, which encrypts values on-disk:
  - **iOS**: Uses the native Keychain services, which store secure keys inside a hardware-encrypted sandbox.
  - **Android**: Uses the Keystore system, encrypting data with AES/GCM and storing secret keys in a secure container.
- **Auto-wipe on Logout**: Logging out or failing biometric validation under specific threshold parameters triggers a complete purge of `expo-secure-store` keys.

### C. Backend Session Management via JWT
To ensure type-safe and secure communication without server-side session bloat, we implement stateless JSON Web Tokens:
- **Signing Algorithm**: We sign JWTs using a robust `JWT_SECRET` key via `jsonwebtoken`.
- **Authorization Header**: The client sends the token in the standard format `Authorization: Bearer <JWT_TOKEN>` on all requests.
- **Context Injection & Middleware**:
  - The tRPC backend intercepts all requests, extracts the token, and decodes the `userId` in the context.
  - Public procedures (e.g., `user.login`, `user.register`) do not require this token.
  - Protected procedures (e.g., `holding.list`, `holding.add`, `holding.remove`) run through a strict verification middleware. If the token is invalid, expired, or missing, a tRPC `UNAUTHORIZED` error is immediately returned.
  - **Isolating User Space**: The backend derives the target user ID exclusively from the verified JWT payload rather than trusting client-provided route or body parameters. This completely eliminates Insecure Direct Object Reference (IDOR) attacks.

### D. Password Hashing (Cryptographic Defense)
Passwords are never stored in plain text.
- **Bcrypt Hashing**: We use `bcryptjs` with a cost factor of 10 salt rounds to hash passwords prior to persisting them to PostgreSQL. This makes the database resistant to offline brute-force attacks in the event of a database dump leak.

---

## 3. Network & Transport Security

- **HTTPS Enforcement**: In production, all tRPC requests will be made over HTTPS.
- **CORS Protection**: The Express/tRPC server restricts origins using the `cors` package to prevent cross-site scripting/request attacks.
- **Type Safety as a Security Boundary**: Using tRPC ensures that all data models are rigidly typed. Input arguments are validated at the server boundary using `zod` schemas. This sanitizes all input strings, protecting against injection attacks.
