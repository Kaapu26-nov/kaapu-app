# KAAPU — Interactive Prototype User Manual
### How to Navigate & Test Your Application on `http://localhost:8000`

Welcome to the **KAAPU** prototype test guide. This manual reflects the current code aligned with the **Kaapu Team Brief for UX and App Development** (Phase 1) and the zero-API-key **OpenStreetMap** engine.

---

## 1. Quick Access & Overview

1. Open your browser and navigate to: **[http://localhost:8000](http://localhost:8000)**
2. The app boots directly into the **fullscreen street map** inside an iPhone 16 mockup shell.
3. **Core Philosophy:**
   * **Map-First:** The map is the home screen.
   * **Zero Accounts:** No login, no passwords, no profiles, and no personal tracking.
   * **Zero Clutter:** Not a navigation app, not a social network, and not an SOS service.

---

## 2. Top Prototype Control Bar

At the very top of the window, you have a prototype toolbar for fast testing:

```
[🔴 KAAPU] [IN (112) | UK (999)] [📍 Mark Now] [🌓 Theme] [📱 View]
```

* **Region Selector (`IN (112)` / `UK (999)`):** Toggles between India (Bangalore / Talbot Street, emergency number 112) and the United Kingdom (London Camden / Talbot Street, emergency number 999). Pan-centers the map and updates emergency phone links automatically.
* **📍 Mark Now (Discreet Mark):** Simulates an iOS Action Button, Back Tap, or lock-screen widget. Records location/time discreetly without displaying anything on screen.
* **🌓 Theme:** Toggles between Dark Mode and Light Mode with custom high-contrast street map tile filters.
* **📱 View:** Toggles between the centered iPhone 16 shell and an expanded tablet/desktop view.

---

## 3. Step-by-Step Feature Walkthroughs

### 🟢 Flow 1: Picking a Place & Tagging an Incident (Core Feature)
Reporting an issue and immediately tagging a location:

1. **Step 1 (Select a Place on the Map):**
   * **Click or tap anywhere on the map** to choose the location of the incident.
   * A pulsing target indicator (`🎯`) appears on that spot, and the street header updates with the selected coordinates.
   * *(Note: If you don't click the map, it automatically tags your current street location).*

2. **Step 2 (Open Picker & Choose Issue):**
   * Tap the floating purple **`+ Report`** button at the bottom-right corner of the map.
   * The flat bottom sheet slides up displaying the **12 offence categories**.

3. **Step 3 (Tap Offence Icon to Tag Place):**
   * Tap any offence icon (e.g. **Catcall**, **Followed**, **No lights**, or **Groping**).

4. **What Happens Immediately:**
   * **Instant Map Tagging:** The exact place you selected is **immediately tagged on the map** with a red marker and the chosen incident's icon!
   * **Copper Halo & Haptic:** The glowing copper wristband ring animates on the icon, and a haptic buzz vibrates.
   * **Visual Confirmation:** A notification banner confirms `✅ Tagged "[Incident]" at this place!`, and the map pans directly to your new pin.
   * **Inspect Your Report:** Click your newly created pin anytime to open the details drawer (`Level 1/5 • Just reported`). Multiple reports on the same street cluster into higher corroborated levels (Levels 2 to 5).

---

### 🗺️ Flow 2: Exploring the OpenStreetMap & Red Data Ramp
* **Map Engine:** Powered by standard **OpenStreetMap** with zero API keys required.
* **Street Pins (Corroborated Reports):**
  * Red circular markers appear on streets where multiple distinct devices have corroborated an offence.
  * **Single Red Ramp (5 Levels):**
    * Level 1: Lightest soft red (`#FCA5A5`)
    * Level 2: Soft crimson (`#F87171`)
    * Level 3: Medium red (`#EF4444`)
    * Level 4: Deep crimson (`#DC2626`)
    * Level 5: Darkest red (`#991B1B`)
  * **Non-Colour Cue:** Each marker features a small signal-bar badge (1 to 5 white bars) so that shade is never the only indicator (colour-blind accessible).
* **Inspecting a Pin:**
  * Click any red pin on the map.
  * A discreet drawer slides up showing the **Offence Name**, **Street Name**, **Corroboration Level**, and **Coarse Time** (*"Recently corroborated"*).
  * *Note:* Pins represent streets, never businesses, shops, or residential premises.

---

### 🚨 Flow 3: Non-Blocking Emergency Strip
* Located at the bottom of the map:
  > *"Are you safe right now? If not, call for emergency help first."*
* Includes a direct **Call 112** (India) or **Call 999** (UK) button.
* Does not block or delay reporting in any way.

---

### 📍 Flow 4: Discreet "Mark Now, Report Later"
1. In the top bar or side menu, click **📍 Mark Now**.
2. A haptic vibration fires and saves an encrypted pending marker (current street and GPS timestamp) in local memory.
3. Nothing changes on screen to protect the user's discretion.
4. On the next app launch, the offence picker automatically pops open for that mark so the user can classify the incident when in a safe environment.

---

### 🚪 Flow 5: Discreet Quick Exit Button
1. In the top-right corner of the mobile screen, tap the **Exit** button.
2. The entire application instantly blanks out and switches to a harmless, neutral **Weather widget** screen (`26°C • Partly Cloudy`).
3. Tap **Re-open** to return to Kaapu.

---

### 📖 Flow 6: Side Menu & Learn Section
1. Tap the menu hamburger icon (**☰**) in the top-left of the phone screen.
2. Click **📖 Learn: How Kaapu Works**.
3. A calm modal presents the 4 core community guardrails:
   * **1. Speed under stress:** 2 taps, no forms, no typing.
   * **2. Anonymity by design:** No local records kept.
   * **3. Corroborated reports only:** Lone unverified reports never trigger panic.
   * **4. Streets, not premises:** Focuses on public thoroughfares, never private addresses.

---

## 4. Offence Grid Reference (12 Fixed Icons)

| Icon | Offence | Type | Corroboration Threshold |
| :--- | :--- | :--- | :--- |
| 🗣️ | **Catcall** | Direct | Min 3 distinct devices |
| 👁️ | **Followed** | Direct | Min 2 distinct devices |
| ✋ | **Groping** | Direct | Min 2 distinct devices |
| ⚠️ | **Exposure** | Direct | Min 2 distinct devices |
| 🛑 | **Assault** | Direct | 1 (high confidence) or 2 |
| 💡 | **No lights** | Environmental | Min 2 distinct devices (7-day window) |
| 🏚️ | **Isolated** | Environmental | Min 2 distinct devices (7-day window) |
| 📹 | **No CCTV** | Environmental | Min 2 distinct devices (7-day window) |
| 🛣️ | **Empty roads** | Environmental | Min 2 distinct devices |
| ⛩️ | **Narrow road** | Environmental | Min 2 distinct devices |
| 👜 | **Snatching** | Direct | Min 2 distinct devices |
| ❓ | **Other** | Direct | Min 3 distinct devices |

---

## 5. Working Demo Video & Automated Tour

The project includes pre-rendered demo video files captured directly from the live localhost application:

* **MP4 Video File:** [`kaapu_working_demo.mp4`](file:///Users/ramaswamy.s/Downloads/New%20project/kaapu_working_demo.mp4) (Plays in QuickTime Player, VLC, Safari, or Chrome).
* **Animated GIF:** [`kaapu_working_demo.gif`](file:///Users/ramaswamy.s/Downloads/New%20project/kaapu_working_demo.gif) (Instant preview file).

### What the Video Shows:
1. **OpenStreetMap Home:** Clean street view with corroborated red incident markers (Levels 1 to 5).
2. **Pin Inspection:** Tapping a pin to open the street details drawer.
3. **2-Tap Reporting (Tap 1):** Clicking the `+ Report` button to open the 12-offence picker sheet.
4. **Copper Halo Animation (Tap 2):** Tapping an offence icon, showing the glowing protective copper wristband ring.
5. **Immediate Dismissal:** The picker closes in under 0.5s with zero trace left on the device.
6. **Region Toggle:** Switching between India (112) and UK (999).
7. **Learn Section:** Reviewing the 4 core community guidelines.
8. **Discreet Exit:** Tapping Exit to instantly mask the app as a harmless weather widget.

### How to Re-generate the Video Anytime:
Run the recording script in your terminal:
```bash
python3 record_video.py
```

---

## 6. Mobile Testing & Android APK Generation

You can test Kaapu directly on your mobile device in two ways:

### Method 1: Instant Mobile PWA Testing (Android & iOS)
1. **Local Wi-Fi:** Open Google Chrome (Android) or Safari (iOS) and navigate to `http://192.168.1.2:8000` (when on the same Wi-Fi).
2. **Worldwide Public Link:** Expose port 8000 using Cloudflare tunnel (`./bin/cloudflared tunnel --url http://127.0.0.1:8000`) for a live `https://<subdomain>.trycloudflare.com` URL accessible anywhere.
3. On Android: Tap Chrome menu (`⋮`) and select **"Install app"**.  
   On iOS: Tap Safari Share button (`⎋`) and select **"Add to Home Screen"**.
4. The app installs as a native, full-screen icon with complete vibration haptics and no browser address bar!

---

### Method 2: Standalone Android APK Build
A complete, standalone Android Studio project has been scaffolded in `android/`:
* **Path:** `android/app/src/main/`
* **Features:** Bundled offline web assets (`file:///android_asset/`), geolocation permissions, vibration support, and hardware-accelerated full-screen WebView.

#### Option A: Build with Android Studio
1. Open the [`android/`](file:///Users/ramaswamy.s/Downloads/New%20project/android/) folder in Android Studio.
2. Select **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**.
3. Transfer the generated `.apk` to your phone and install!

#### Option B: Automated Cloud Build via GitHub Actions
Pushing this repository to GitHub will trigger `.github/workflows/build-apk.yml`, which automatically builds `app-debug.apk` and provides a 1-click download link under the Actions tab.

---

## 7. Troubleshooting & FAQ

* **Why is there no login or signup?**  
  Kaapu collect zero personal data by design. There are no user accounts, passwords, or phone number databases.
* **Why did the picker close immediately after I tapped an icon?**  
  This is the intended 2-tap flow. The report is submitted with one tap, confirmed with a haptic buzz and copper halo, and dismissed to prevent lingering under stress.
* **How does incident reporting work in prototype testing?**  
  Click or tap anywhere on the OpenStreetMap to set your target incident spot (marked with a 🎯 target pin). Tap the `+ Report` button and tap any of the 12 offence categories. It immediately submits and places an active soft-red badge right on the map!
* **How do I reset test data?**  
  Delete `kaapu.db` in your project folder and run `python3 server.py`. Clean default seed clusters will automatically regenerate.

### Method 3: 24/7 Cloud Deployment on Render.com
For permanent 24/7 availability without keeping a laptop powered on:
* **Live Production URL:** `https://kaapu-women-safety.onrender.com`
* Anyone on iOS or Android can visit this URL to test and install the PWA immediately.
* Deployment configuration:
  - Runtime: Python 3
  - Build Command: `pip install -r requirements.txt`
  - Start Command: `python3 server.py`
  - Environment port dynamic binding via `os.environ.get("PORT", 8000)`.
