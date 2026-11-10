# Kaapu — Phase 1 Team Brief Implementation
## Anonymous Street-Level Reporting for Women

This application has been rebuilt and strictly aligned with the **Kaapu Team Brief for UX and App Development** (DRAFT, 5 Oct 2026).

---

## 1. What Kaapu Is (and What It Is NOT)

> **"Kaapu shows a map of street-level incidents of harassment and unsafe conditions reported anonymously by women. Reporting is a '+' button then one tap on an offence icon, and nothing more.**  
> The map shows one icon per offence type, and the shade of red shows how many recent, corroborated reports are near that spot.  
> **The app is used to view as much as to report, so the map is the home screen.**  
> **There are NO accounts, NO advertising, and NO tracking.**  
> **It is NOT a navigation app, a social network, an SOS or alerting app, or an emergency service."**

---

## 2. Reconciliations Implemented (From the Team Brief)

| Area | Early HALO Prototype | Master Brief Rule Implemented |
| :--- | :--- | :--- |
| **Home Screen** | Splash & Multi-tab Navigation | **Map-first home screen** with large, always-visible floating `+ Report` button. |
| **Reporting Flow** | Pick icon, confirm, add details, voice note | **Strict 2-Tap Flow:** Tap 1 opens picker, Tap 2 on offence icon sends immediately. No typing, no follow-up, no voice input. |
| **Post-Submission** | "Report sent. Thank you" panel with Undo | **Haptic buzz within 1s + Copper Halo.** Picker closes immediately. **NO panel to dismiss**, and **NOTHING** on screen or phone afterwards. |
| **Data Shading** | Yellow, orange, red ramp; purple count glow | **Single Red Ramp only (Levels 1 to 5).** Never orange, yellow, or green. Non-colour cue (signal-bar badges). |
| **Corroboration Gate** | Single reports plotted with exact time | **Icons appear ONLY after corroboration threshold** (e.g. 2-3 distinct devices). 180-day window. Coarse time only. |
| **Offence Picker** | Two category headings + "Something else" row | **One flat grid of 12 icons**, fixed order, no category headings, no scrolling required. |
| **Location & Privacy** | Changeable pin, premise names | **Automatic street-snapped pin.** Reports are about streets, never premises, businesses, or homes. Raw GPS is not archived. |
| **Discreet Exit** | Native phone switch | **Discreet "Exit" button** in top right to immediately leave/hide the app. |
| **Discreet Mark** | N/A | **"Mark now, report later"**: Buzzes phone, saves encrypted mark locally, opens picker on next app launch. |
| **Emergency Strip** | UK 999 only | Region-aware: **UK (999)** and **India (112)**. Non-blocking. |

---

## 3. Offence Icons & Corroboration Thresholds

| Offence Key | Icon & Label | Type | Corroboration Min Devices | Window |
| :--- | :--- | :--- | :--- | :--- |
| `catcall` | 🗣️ Catcall / verbal harassment | Direct | 3 distinct devices | 24 h |
| `stalking` | 👁️ Following / stalking | Direct | 2 distinct devices | 24 h |
| `groping` | ✋ Touching / groping | Direct | 2 distinct devices | 24 h |
| `exposure` | ⚠️ Indecent exposure | Direct | 2 distinct devices | 24 h |
| `assault` | 🛑 Assault / physical aggression | Direct | 1 (high confidence) or 2 | 24 h |
| `lighting` | 💡 Poor lighting / broken streetlamp | Environmental | 2 distinct devices | 7 days |
| `isolated` | 🏚️ Isolated area | Environmental | 2 distinct devices | 7 days |
| `no_cctv` | 📹 No CCTV / cover | Environmental | 2 distinct devices | 7 days |
| `empty_road` | 🛣️ Empty roads | Environmental | 2 distinct devices | 7 days |
| `narrow_road` | ⛩️ Narrow roads | Environmental | 2 distinct devices | 7 days |
| `snatching` | 👜 Snatching | Direct | 2 distinct devices | 24 h |
| `other` | ❓ Something else | Direct | 3 distinct devices | 24 h |

---

## 4. How to Test on `http://localhost:8000`

1. Open **[http://localhost:8000](http://localhost:8000)** in your browser.
2. **Test 2-Tap Reporting:**
   * **Tap 1:** Click the floating **+ Report** button at the bottom right.
   * **Tap 2:** Click any offence icon (e.g. `Catcall` or `No lights`).
   * Notice: The **Copper Halo** closes around the icon, a haptic buzz fires, and the picker closes in under 0.5s.
   * **No records are stored on your device.**
3. **Switch Regions:** Use the top bar buttons to toggle between **IN (112)** and **UK (999)**.
4. **Test Discreet Mark:** Click **📍 Mark Now** in the top bar to test the *"mark now, report later"* feature.
5. **Inspect Corroborated Points:** Click on any red pin on the map to view the non-alarmist street-level corroboration badge (Levels 1 to 5).
