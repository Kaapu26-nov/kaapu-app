# KAAPU — Interactive Prototype User Manual
### How to Navigate & Test Your Application on `http://localhost:8000`

Welcome to the **KAAPU** prototype test guide. This document walks you through every screen, interactive tool, and testing shortcut available in your local running application.

---

## 1. Getting Started

1. Open your browser and navigate to: **[http://localhost:8000](http://localhost:8000)**
2. You will see an authentic **iPhone 16 mockup shell** centered on your screen, complete with a Dynamic Island, status bar, and bottom navigation bar.

---

## 2. Top Prototype Control Bar

At the very top of the window, you have a prototype toolbar designed for fast testing:

```
[🛡️ KAAPU] [● Live on localhost:8000] | Jump to Screen: [Splash] [Onboarding] [Sign In] [OTP] [Home] [Map & Routes] [Report] [Account] | [☀️/🌙 Theme] [📱 Expand View]
```

* **Jump to Screen (Pills):** Instantly switch to any screen from the Figma wireframe without having to manually click through previous screens.
* **☀️/🌙 Theme Toggle:** Toggles the entire app between **Dark Mode** (Figma bottom row) and **Light Mode** (Figma top row).
* **Expand View / Mobile View:** Toggles between the **iPhone 16 phone shell** and a responsive **Expanded Tablet/Desktop view**.

---

## 3. Step-by-Step Feature Walkthroughs

### 🟢 Flow 1: Onboarding & Authentication
1. Click the **Splash** or **Onboarding** pill in the top bar.
2. Click **Next** on each onboarding card to preview the 3 key value propositions.
3. On the final slide, click **Get Started** to enter the **Sign In** screen.
4. **Testing Login:**
   * Enter any name and phone number (or leave the pre-filled defaults).
   * Click **Send Verification Code**, OR click the purple dashed button: **⚡ Quick Demo Mode** to bypass directly to Home.
5. **Testing OTP Verification:**
   * On the verification screen, type `4`, `3`, `2`, `1` across the four boxes (the cursor automatically advances).
   * Or click **⚡ Auto-fill Demo Code (4321)**.
   * Click **Verify & Proceed** to see the celebratory verified badge with confetti.

---

### 🔴 Flow 2: Emergency SOS System
The red SOS button is the core safety feature of KAAPU.

1. Navigate to the **Home** screen.
2. **Activate SOS:**
   * **Click and HOLD** the big red circular **SOS** button for **2 seconds**.
   * Notice the circular red border smoothly filling up around the button.
   * *Tip:* If you release before 2 seconds, the progress ring cancels safely.
3. **During Active Emergency:**
   * The screen turns into an urgent red flashing emergency state.
   * An **audible emergency siren** begins playing directly from your browser speakers (using Web Audio API).
   * The top Dynamic Island expands and pulses: `EMERGENCY SOS ACTIVE`.
   * A simulated dispatch log displays confirmed coordinates sent to Police (112) and your emergency contacts.
4. **Deactivating SOS:**
   * Click the **Cancel Alert (I Am Safe)** button, or the top banner button **I'm Safe Now**.
   * The siren stops immediately and logs an emergency cancellation.

---

### 🛡️ Flow 3: Quick Safety Tools (Fake Call & Safe Walk)

On the **Home** dashboard under the SOS button, you will find 4 quick action cards:

#### 1. 📞 Fake Call Simulator
* Click the **Fake Call** card.
* An authentic incoming call screen will take over with caller name: `Dad (Emergency Backup)`.
* Click the green **Accept Call (📞)** button.
* **Listen to your speakers:** The app will use speech synthesis to speak:
  > *"Hey Priya, where are you right now? I'm waiting in the car outside, hurry up and get in."*
* Click the red **Decline (📵)** button at any time to end the call.

#### 2. 🛡️ Safe Walk Timer
* Click the **Safe Walk** card.
* Enter your expected walking duration (default `15` minutes) and press OK.
* A persistent purple monitoring banner appears at the top displaying the live countdown clock (`15:00`, `14:59`...).
* If the timer hits zero, an automatic SOS alert is triggered.
* When you reach your destination, click **Check In** on the banner to confirm you are safe.

---

### 🗺️ Flow 4: Interactive Map & Safe Navigation
1. Click the **Map** tab in the bottom bar (or the top **Map & Routes** pill).
2. **Exploring the Map:**
   * Click and drag the map to pan around the city.
   * Click on the **⚠️ yellow/red hazard pins** to read community incident reports (e.g., *Dark stretch near metro pillar*).
   * Click the **📍 pulsing blue pin** to view your simulated live location.
3. **Route Safety Comparison:**
   * Click the blue **Route** button next to the search input.
   * The recommended **Safe Route** (purple dashed polyline) is drawn on the map.
   * A bottom card slides up showing:
     * **Safety Score:** `96%`
     * **Key Indicators:** Well-lit streets, CCTV cameras active, and nearby 24/7 Police Kiosk.
4. **Live Navigation Simulation:**
   * Click **Start Safe Walk Navigation**.
   * Watch your location pin actively move along the safe path in real-time.
   * Localized guidance notifications appear as you pass safety checkpoints (*"Approaching 24/7 Police Kiosk & CCTV Zone"*).
   * Upon reaching the destination, a celebratory check-in alert triggers.

---

### 🚨 Flow 5: Submitting a Community Incident Report
1. Click the **Report** tab in the bottom bar.
2. Select an **Incident Category** from the dropdown:
   * *Broken Street Light*, *Harassment*, *Suspicious Activity*, *Road Hazard*, or *Verified Safe Haven*.
3. Choose a **Severity Level** (`Low`, `Medium`, `High`).
4. Enter a short title and description.
5. Click the photo attachment box to simulate taking/uploading a picture.
6. Leave **Post Anonymously** checked to protect your privacy.
7. Click **Submit Community Report**.
8. Confetti fires, a confirmation banner appears, and the report is **instantly saved into the SQLite database** and pinned to both the Home feed and the Map.

---

### 👤 Flow 6: Account & Emergency Contacts Management
1. Click the **Account** tab in the bottom bar.
2. **Review Profile:** Displays your name, phone number, Emergency Blood Group (`O+`), and medical notes.
3. **Adding a Contact:**
   * Click the purple **+ Add** button.
   * Enter a Name (e.g. `Ankit (Brother)`), Phone Number, and Relationship.
   * Click **Save Contact**. It will immediately appear in your trusted list and the Home screen shortcut bar.
4. **Testing an Alert:**
   * Click the **🔔 bell icon** next to any contact.
   * A popup simulates the exact SMS message dispatched to that contact.
5. **Deleting a Contact:**
   * Click the **🗑️ trash icon** next to any contact to remove them.

---

## 4. Testing Tips & Shortcuts

| Action | How to Trigger |
| :--- | :--- |
| **Instant Dark / Light Mode** | Click the **☀️/🌙 Theme** button in the top bar. |
| **Bypass Login in 1 Click** | Click **⚡ Quick Demo Mode** on the Sign In screen. |
| **Auto-Fill OTP** | Click **⚡ Auto-fill Demo Code (4321)** on the verification screen. |
| **Switch to Fullscreen** | Click **Expand View** in the top-right corner. |
| **Reset Database** | Delete `kaapu.db` in your project folder and restart `server.py`. |

