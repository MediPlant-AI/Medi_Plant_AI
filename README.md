# MediPlant AI

MediPlant AI is an intelligent ecosystem designed to help users identify medicinal plants, learn about their uses, and manage their plant collections. The project leverages artificial intelligence, computer vision, and voice assistant capabilities to provide a seamless and interactive experience across platforms.

## Project Structure

The project currently contains the following major components:

- **Web Frontend (Described in `frontend_analysis.md`)**: A modern web application built using Vite, React 18, React Router DOM 6, and Tailwind CSS.
- **Mobile Application (`mediplant-mobile`)**: A React Native application providing on-the-go plant identification and management.

## 📱 Mobile Application (`mediplant-mobile`)

The mobile application is built with React Native and provides native capabilities for camera access, on-device machine learning, and voice interaction.

### Key Features
- **Plant Identification**: Uses `react-native-vision-camera` and `react-native-fast-tflite` to scan and identify plants in real-time.
- **Voice Assistant**: Integrated voice assistance using `react-native-tts` for hands-free interactions and learning about plants.
- **User Authentication**: Secure login and registration powered by `@react-native-firebase/auth`.
- **Plant Library & Dashboard**: Manage saved plants, view search history, and explore plant details.
- **Cloud Sync**: Uses `@react-native-firebase/firestore` to sync user data and saved plants across devices.

### Tech Stack (Mobile)
- **Framework**: React Native (`0.72.6`)
- **Navigation**: React Navigation (Stack & Drawer)
- **Backend Services**: Firebase (Auth, Firestore, Storage)
- **AI / ML**: TensorFlow Lite (`react-native-fast-tflite`)
- **UI/Styling**: React Native Reanimated, Linear Gradients, Vector Icons

---

## 💻 Web Application (Architecture Overview)

*Note: The web application structure is detailed in `frontend_analysis.md`.*

The web frontend is designed to be a scalable and responsive platform for managing and exploring the MediPlant AI database.

### Key Architectural Decisions
- **Decoupled Service Layer**: Context providers (`AuthContext`, `AppContext`) manage state while service files (`authService`, `plantService`, `aiService`) handle raw data and API calls. This allows for an easy transition from mock data to real backend APIs (like Firebase or FastAPI).
- **Flexible Layout System**: Uses nested routing with a main `DashboardLayout`. The sidebar transitions dynamically from a fixed view on desktop to a drawer on mobile.
- **Premium UI/UX**: Custom styling using Tailwind CSS, featuring a brand-specific color palette (forest green & slate-gray) and modern typography (Plus Jakarta Sans & Inter).

### State Management
- **AuthContext**: Manages user authentication state (login, register, logout, profile updates).
- **AppContext**: Handles global application data such as saved plants, search history, and non-blocking toast notifications.

---

## Getting Started

### Mobile Application Setup

1. **Navigate to the mobile directory**:
   ```bash
   cd mediplant-mobile
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the application**:
   - For Android:
     ```bash
     npm run android
     ```
   - For iOS:
     ```bash
     npm run ios
     ```
   - Start the Metro bundler:
     ```bash
     npm start
     ```

## Future Integrations
- **Backend API**: Transitioning from simulated frontend services to a dedicated backend (FastAPI / Firebase).
- **AI Models**: Integration with advanced AI models via TensorFlow.js, Hugging Face, or OpenAI for improved classification and voice transcription.
