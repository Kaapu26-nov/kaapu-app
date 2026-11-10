# KAAPU — Personal Safety & Safe Navigation Prototype
## Technical & Code Documentation

KAAPU is a personal safety and AI-guided safe navigation web application prototype built from Figma mobile wireframes. It includes a frontend Single-Page Application (SPA) running in a responsive mobile device frame and a zero-dependency Python backend with persistent SQLite storage.

---

## 1. System Architecture

```mermaid
flowchart TD
    subgraph Client ["Frontend Client (public/)"]
        UI["Mobile Shell & Screen Router (index.html)"]
        State["State Manager & API Client (app.js)"]
        Leaflet["Leaflet.js Map Engine"]
        Audio["Web Audio & Speech Synthesizers"]
        Styles["Tailwind CSS & Animations (styles.css)"]
    end

    subgraph Backend ["Backend Server (server.py)"]
        Router["HTTP Request Handler & Dispatcher"]
        Static["Static File Provider"]
        API["REST API Controller"]
    end

    subgraph Database ["Persistence Layer"]
        SQLite[("kaapu.db (SQLite)")]
    end

    UI --> State
    State --> Leaflet
    State --> Audio
    State -->|Fetch / JSON REST| Router
    Router --> Static
    Router --> API
    API -->|SQL Queries| SQLite
```

---

## 2. Directory & File Structure

```text
New project/
├── server.py              # Python HTTP server, REST API endpoints & SQLite database
├── kaapu.db               # SQLite database file (auto-generated & auto-seeded)
├── README.md              # Project documentation
└── public/
    ├── index.html         # Main SPA structure, Figma screen sections & modals
    ├── app.js             # Reactive state, screen navigation, map & audio logic
    └── styles.css         # Custom animations, device mockup frame, glassmorphism
```

---

## 3. Figma Wireframe to Code Mapping

| Figma Wireframe Section | DOM Element ID | Implementation Details |
| :--- | :--- | :--- |
| **1. Logo and Splash Screen** | `#screen-splash`, `#screen-onboarding` | Brand identity with shield logo, 3-step carousel, progress dots, and "Get Started" call to action. |
| **2. Sign Up/Login** | `#screen-login` | Phone number formatting (`+91`), terms consent, social login buttons, and a 1-click **Quick Demo Bypass**. |
| **3. Verification** | `#screen-verification` | 4-box OTP input with auto-advance, backspace handling, 45s countdown timer, and success badge modal. |
| **4. Home** | `#screen-home` | Live safety status index (94%), emergency contacts avatar strip, recent community alerts, and 4 quick tools. |
| **5. Emergency SOS** | `#sos-main-button`, `#sos-active-modal` | 2-second circular SVG progress hold, synthetic siren audio generator via Web Audio API, and live dispatch logger. |
| **6. Map & Safe Routing** | `#screen-map`, `#map` | Interactive Leaflet map with Carto dark/light tiles, verified havens, hazard markers, and animated walking simulation. |
| **7. Report** | `#screen-report`, `#report-form` | Multi-category picker (Broken light, harassment, road hazard), severity tags, photo preview, and anonymous toggle. |
| **8. Account** | `#screen-account` | User profile card, emergency contacts CRUD (Add / Delete / Test SMS), and hardware SOS trigger settings. |

---

## 4. Database Schema (`kaapu.db`)

### `users`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `INTEGER PRIMARY KEY` | Auto-incrementing user ID |
| `name` | `TEXT` | User's full name (e.g. `Priya Sharma`) |
| `phone` | `TEXT` | Primary mobile number |
| `email` | `TEXT` | Email address |
| `blood_group` | `TEXT` | Blood group for emergency responders (`O+`) |
| `medical_notes` | `TEXT` | Critical medical notes (`Asthma inhaler in purse`) |
| `verified` | `INTEGER` | Verification status flag (`1` = verified) |

### `contacts`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `INTEGER PRIMARY KEY` | Unique contact ID |
| `name` | `TEXT` | Contact name |
| `phone` | `TEXT` | Contact phone number |
| `relation` | `TEXT` | Relationship (`Mother`, `Partner`, `Friend`, etc.) |
| `is_primary` | `INTEGER` | Primary contact flag (`1` or `0`) |

### `reports`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `INTEGER PRIMARY KEY` | Report ID |
| `category` | `TEXT` | Incident category (`Broken Street Light`, `Harassment`, etc.) |
| `title` | `TEXT` | Short incident summary |
| `description` | `TEXT` | Detailed context |
| `severity` | `TEXT` | `Low`, `Medium`, or `High` |
| `location_name` | `TEXT` | Human-readable address / landmark |
| `lat`, `lng` | `REAL` | Geographic GPS coordinates |
| `created_at` | `TEXT` | Timestamp string |
| `is_anonymous` | `INTEGER` | Privacy toggle (`1` or `0`) |
| `upvotes` | `INTEGER` | Community verification count |

### `sos_logs`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `INTEGER PRIMARY KEY` | Event ID |
| `timestamp` | `TEXT` | Time SOS was initiated |
| `lat`, `lng` | `REAL` | Coordinates at trigger time |
| `status` | `TEXT` | Status string (`TRIGGERED`, `CANCELLED`) |

---

## 5. REST API Specification

### Authentication & User
* **`GET /api/user`**: Returns the active profile object.
* **`POST /api/auth/login`**: Sends OTP to supplied phone number.
  * *Request Body:* `{"phone": "+91 98765 43210"}`
  * *Response:* `{"success": true, "message": "OTP sent", "demo_otp": "4321"}`
* **`POST /api/auth/verify-otp`**: Validates the 4-digit code.
  * *Request Body:* `{"otp": "4321"}`
  * *Response:* `{"success": true, "verified": true, "user": {...}}`

### Emergency Contacts
* **`GET /api/contacts`**: Retrieves all trusted emergency contacts ordered by primary flag.
* **`POST /api/contacts`**: Adds a new emergency contact.
  * *Request Body:* `{"name": "Brother", "phone": "+91 98123 45678", "relation": "Sibling"}`
* **`DELETE /api/contacts/<id>`**: Deletes a contact by ID.

### Community Incident Reports
* **`GET /api/reports`**: Returns all community hazard and safety reports.
* **`POST /api/reports`**: Submits a new incident report.
  * *Request Body:*
    ```json
    {
      "category": "Broken Street Light",
      "severity": "Medium",
      "title": "Dark stretch near bus stop",
      "description": "Lights completely off for 200m.",
      "location_name": "Indiranagar 12th Main",
      "lat": 12.972,
      "lng": 77.595,
      "is_anonymous": true
    }
    ```

### Emergency SOS System
* **`POST /api/sos/trigger`**: Triggers emergency protocol, logs GPS, and initiates dispatch payload.
  * *Request Body:* `{"lat": 12.9716, "lng": 77.5946}`
* **`POST /api/sos/cancel`**: Safely terminates the active emergency alert.
* **`GET /api/stats`**: Returns overall safety index and aggregate counts.

---

## 6. Frontend Technical Implementations

### A. Hold-to-Activate SOS Button (`app.js`)
Uses an SVG circular stroke with dash-offset calculations:
$$\text{offset} = 283 - \left(\frac{\text{elapsed}}{2000}\right) \times 283$$
If held continuously for 2000ms, the emergency trigger fires. Releasing early immediately resets the stroke offset and cancels the timer.

### B. Synthetic Siren Audio (`Web Audio API`)
To eliminate external audio asset loading, an audio oscillator is instantiated in the browser:
```javascript
const osc = ctx.createOscillator();
osc.type = 'sawtooth';
// Modulates pitch between 650Hz and 950Hz to simulate an emergency siren
```

### C. Fake Rescue Call Simulator (`Web Speech API`)
Simulates an incoming phone call screen. Upon pressing "Accept", the browser uses `window.speechSynthesis` to speak:
> *"Hey Priya, where are you right now? I'm waiting in the car outside, hurry up and get in."*

### D. Leaflet Map & Safe Route Navigation
* Leaflet maps are layered with CartoDB Voyager tiles (Light Mode) or CartoDB Dark Matter tiles (Dark Mode).
* Coordinates are plotted along verified safety waypoints (CCTV coverage, police kiosks).
* The navigation simulation increments waypoints every 2 seconds, adjusting the camera and triggering localized safety notifications.

---

## 7. How to Run & Maintain

1. **Start the local server:**
   ```bash
   python3 server.py
   ```
2. **Access the application:**
   Open [http://localhost:8000](http://localhost:8000) in any web browser.
3. **Database Reset:**
   To reset the database back to clean seeded defaults, simply delete `kaapu.db` and restart `server.py`:
   ```bash
   rm kaapu.db && python3 server.py
   ```

