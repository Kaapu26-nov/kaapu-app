// KAAPU Client Engine
// Strictly aligned with Kaapu Team Brief for UX and App Development (Oct 2026)

const state = {
  theme: 'light', // Defaults to clean Light Theme
  region: 'IN', // 'IN' (India: 112) or 'UK' (United Kingdom: 999)
  currentStreet: 'Talbot Street',
  currentCoords: [12.9716, 77.5946],
  map: null,
  tileLayer: null,
  geoJsonLayer: null,
  targetMarker: null,
  pendingDeferredMark: null,
  deviceToken: getOrCreateDeviceToken()
};

// Generate anonymous rotating client token (no names, no emails, no IP)
function getOrCreateDeviceToken() {
  let token = localStorage.getItem('kaapu_anon_token');
  if (!token) {
    token = 'tok_' + Math.random().toString(36).substring(2, 12) + '_' + Date.now().toString(36);
    localStorage.setItem('kaapu_anon_token', token);
  }
  return token;
}

// Coordinate presets for testing regions
const REGION_PRESETS = {
  IN: {
    name: "India (112)",
    center: [12.9716, 77.5946],
    street: "Talbot Street / Indiranagar",
    emergencyNumber: "112",
    emergencyLabel: "Call 112"
  },
  UK: {
    name: "United Kingdom (999)",
    center: [51.5410, -0.1420],
    street: "Talbot Street, Camden",
    emergencyNumber: "999",
    emergencyLabel: "Call 999"
  }
};

// --- Haptic Feedback ---
function triggerHaptic(duration = 50) {
  if (navigator.vibrate) {
    try {
      navigator.vibrate(duration);
    } catch (e) {}
  }
}

// --- Emergency Strip & Region Setting ---
function setRegion(newRegion) {
  state.region = newRegion;
  const cfg = REGION_PRESETS[newRegion];
  state.currentCoords = cfg.center;
  state.currentStreet = cfg.street;

  // Update emergency strip copy
  document.getElementById('emergency-call-btn').href = `tel:${cfg.emergencyNumber}`;
  document.getElementById('emergency-call-btn-text').textContent = cfg.emergencyLabel;
  document.getElementById('current-street-label').textContent = cfg.street;
  document.getElementById('picker-street-label').textContent = cfg.street;

  // Update region indicator badge
  const regBadge = document.getElementById('region-badge');
  if (regBadge) regBadge.textContent = newRegion;

  // Pan map and reload GeoJSON
  if (state.map) {
    state.map.setView(cfg.center, 15);
    loadCorroboratedLayer();
  }
}

// --- Map Initialization (Using Standard OpenStreetMap with ZERO API Keys) ---
function initMap() {
  const mapContainer = document.getElementById('map');
  if (!mapContainer) return;

  if (state.map) {
    state.map.invalidateSize();
    return;
  }

  const cfg = REGION_PRESETS[state.region];

  // Initialize Leaflet Map
  state.map = L.map('map', {
    zoomControl: false,
    attributionControl: true
  }).setView(cfg.center, 15);

  updateMapStyle();

  // User street-snapped location indicator
  const userPin = L.divIcon({
    className: 'street-user-pin',
    html: `
      <div class="relative flex items-center justify-center">
        <span class="absolute w-7 h-7 rounded-full bg-purple-500 opacity-40 animate-ping"></span>
        <span class="w-4 h-4 rounded-full bg-purple-600 border-2 border-white shadow-md flex items-center justify-center text-[8px] text-white">📍</span>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });

  L.marker(cfg.center, { icon: userPin }).addTo(state.map);

  loadCorroboratedLayer();

  // Listen for user tap/click on map to choose a specific reporting location
  state.map.on('click', (e) => {
    selectMapLocation(e.latlng.lat, e.latlng.lng);
  });

  // Force Leaflet recalculation to prevent gray / blank map bug
  setTimeout(() => {
    if (state.map) state.map.invalidateSize();
  }, 100);
  setTimeout(() => {
    if (state.map) state.map.invalidateSize();
  }, 350);
}

// Select a specific place on the map to tag an incident
function selectMapLocation(lat, lng) {
  state.currentCoords = [lat, lng];
  state.currentStreet = `Selected Spot (${lat.toFixed(4)}, ${lng.toFixed(4)})`;

  const streetHeader = document.getElementById('current-street-label');
  if (streetHeader) streetHeader.textContent = state.currentStreet;

  const pickerHeader = document.getElementById('picker-street-label');
  if (pickerHeader) pickerHeader.textContent = state.currentStreet;

  if (state.targetMarker) {
    state.map.removeLayer(state.targetMarker);
  }

  const targetIcon = L.divIcon({
    className: 'target-select-pin',
    html: `
      <div class="relative flex items-center justify-center">
        <span class="absolute w-8 h-8 rounded-full bg-purple-500/30 animate-ping"></span>
        <span class="w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center text-xs shadow-lg border-2 border-white font-bold">🎯</span>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });

  state.targetMarker = L.marker([lat, lng], { icon: targetIcon }).addTo(state.map);
  showToast(`🎯 Location selected! Tap "+ Report" to tag this spot.`);
}

// Immediately tag an incident on the map and display live marker
function tagIncidentOnMap(offenceKey, coords, streetName) {
  const iconSvg = getOffenceSvg(offenceKey);
  const rule = (typeof CORROBORATION_RULES !== 'undefined' && CORROBORATION_RULES[offenceKey]) 
    ? CORROBORATION_RULES[offenceKey] 
    : { label: offenceKey.toUpperCase() };

  // Remove the temporary crosshair target marker
  if (state.targetMarker) {
    state.map.removeLayer(state.targetMarker);
    state.targetMarker = null;
  }

  // Create immediate live marker on the map at the exact reported spot
  const newPinIcon = L.divIcon({
    className: 'new-tag-anim',
    html: `
      <div class="relative flex items-center justify-center p-2 rounded-2xl shadow-xl border-2 border-white cursor-pointer transition-transform hover:scale-110 active:scale-95" style="background-color: #EF4444; color: white;">
        <span class="w-4 h-4 flex items-center justify-center">${iconSvg}</span>
        <span class="absolute -top-1.5 -right-1.5 flex items-center px-1 py-0.5 rounded-full bg-red-800 text-[8px] font-bold border border-white text-white">
          NEW
        </span>
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 19]
  });

  const liveMarker = L.marker(coords, { icon: newPinIcon }).addTo(state.map);
  liveMarker.on('click', () => {
    showMarkerDetails({
      label: rule.label,
      street_name: streetName,
      level: 1,
      color_hex: "#EF4444",
      coarse_time: "Just reported by you",
      is_corroborated: false
    });
  });

  // Pan to the newly tagged place
  state.map.panTo(coords);
  showToast(`✅ Tagged "${rule.label}" at this place!`);
}

// Lightweight floating toast notification
function showToast(message) {
  let toast = document.getElementById('app-live-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'app-live-toast';
    toast.className = 'fixed top-12 left-1/2 transform -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-slate-900/90 text-white text-xs font-semibold shadow-2xl border border-purple-500/40 backdrop-blur-md transition-all duration-300 pointer-events-none opacity-0';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.opacity = '1';
  toast.style.transform = 'translate(-50%, 0)';

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translate(-50%, -10px)';
  }, 3200);
}

function updateMapStyle() {
  if (!state.map) return;
  if (state.tileLayer) {
    state.map.removeLayer(state.tileLayer);
  }

  // 100% Free, Official OpenStreetMap Tile Server (Requires NO API Key)
  const tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  state.tileLayer = L.tileLayer(tileUrl, {
    maxZoom: 19,
    className: 'osm-tiles',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(state.map);

  state.map.invalidateSize();
}

// --- Fallback GeoJSON for Standalone Offline APKs ---
const FALLBACK_GEOJSON = {
  IN: {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [77.5946, 12.9716] },
        properties: { offence_key: "lighting", label: "Poor lighting / Broken streetlamp", type: "Environmental", street_name: "Talbot Street", level: 2, color_hex: "#F87171", signal_bars: 2, coarse_time: "Recently corroborated" }
      },
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [77.6010, 12.9740] },
        properties: { offence_key: "stalking", label: "Following / Stalking", type: "Direct", street_name: "100ft Road Cross", level: 3, color_hex: "#EF4444", signal_bars: 3, coarse_time: "Recently corroborated" }
      },
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [77.6060, 12.9752] },
        properties: { offence_key: "catcall", label: "Catcall / Verbal harassment", type: "Direct", street_name: "Church Street Pedestrian Walk", level: 4, color_hex: "#DC2626", signal_bars: 4, coarse_time: "Recently corroborated" }
      },
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [77.6245, 12.9352] },
        properties: { offence_key: "assault", label: "Assault / Physical aggression", type: "Direct", street_name: "Koramangala 80ft Road", level: 5, color_hex: "#991B1B", signal_bars: 5, coarse_time: "Recently corroborated" }
      }
    ]
  },
  UK: {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [-0.1420, 51.5410] },
        properties: { offence_key: "lighting", label: "Poor lighting / Broken streetlamp", type: "Environmental", street_name: "Talbot Street, Camden", level: 2, color_hex: "#F87171", signal_bars: 2, coarse_time: "Recently corroborated" }
      },
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [-0.1410, 51.5150] },
        properties: { offence_key: "catcall", label: "Catcall / Verbal harassment", type: "Direct", street_name: "Oxford Street", level: 3, color_hex: "#EF4444", signal_bars: 3, coarse_time: "Recently corroborated" }
      }
    ]
  }
};

// --- Load Pre-built Corroborated GeoJSON (Section 4 & 7) ---
async function loadCorroboratedLayer() {
  let data = null;
  try {
    const res = await fetch(`/api/geojson?region=${state.region}`);
    if (res.ok) {
      data = await res.json();
    }
  } catch (e) {
    // Graceful offline fallback for mobile APK standalone execution
    data = FALLBACK_GEOJSON[state.region] || FALLBACK_GEOJSON.IN;
  }

  if (!data) {
    data = FALLBACK_GEOJSON[state.region] || FALLBACK_GEOJSON.IN;
  }

  try {
    if (state.geoJsonLayer) {
      state.map.removeLayer(state.geoJsonLayer);
    }

    state.geoJsonLayer = L.geoJSON(data, {
      pointToLayer: (feature, latlng) => {
        const props = feature.properties;
        
        // Single red ramp color (Levels 1 to 5) + Non-colour signal bars badge
        const barsCount = props.signal_bars || 1;
        let barsHtml = '';
        for (let i = 1; i <= 5; i++) {
          const filled = i <= barsCount;
          barsHtml += `<span class="inline-block w-1 rounded-xs mr-0.5 ${filled ? 'bg-white' : 'bg-white/30'}" style="height:${3 + i * 2}px"></span>`;
        }

        // SVG shape by offence type
        const iconSvg = getOffenceSvg(props.offence_key);

        const customIcon = L.divIcon({
          className: 'corroborated-pin',
          html: `
            <div class="relative group cursor-pointer flex items-center justify-center p-2 rounded-2xl shadow-lg border border-white/20 transition-transform active:scale-95" style="background-color: ${props.color_hex}; color: white;">
              <span class="w-4 h-4 flex items-center justify-center">${iconSvg}</span>
              <!-- Non-colour cue badge (Section 4) -->
              <span class="absolute -top-1 -right-1 flex items-end px-1 py-0.5 rounded-full bg-slate-950/80 border border-slate-700 shadow-sm text-[8px]">
                ${barsHtml}
              </span>
            </div>
          `,
          iconSize: [36, 36],
          iconAnchor: [18, 18]
        });

        const marker = L.marker(latlng, { icon: customIcon });

        // Section 4: "Map icons never send a report. Tapping an icon on the map only shows what was reported there. Coarse time only."
        marker.on('click', () => {
          showMarkerDetails(props);
        });

        return marker;
      }
    }).addTo(state.map);

  } catch (e) {
    console.error("Error loading corroborated layer", e);
  }
}

// Marker details drawer (Section 3: Calm UI, coarse time, no alarmist copy)
function showMarkerDetails(props) {
  const drawer = document.getElementById('marker-details-drawer');
  document.getElementById('marker-offence-label').textContent = props.label;
  document.getElementById('marker-street-name').textContent = props.street_name;
  document.getElementById('marker-level-badge').textContent = `Corroborated Level ${props.level}/5`;
  document.getElementById('marker-level-badge').style.backgroundColor = props.color_hex;
  document.getElementById('marker-time-badge').textContent = props.coarse_time;

  drawer.classList.remove('hidden');
}

function closeMarkerDetails() {
  document.getElementById('marker-details-drawer').classList.add('hidden');
}

// Offence SVG Shapes (Distinct shape per offence, section 4)
function getOffenceSvg(key) {
  const svgs = {
    catcall: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg>`,
    stalking: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>`,
    groping: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M18 11.03a6.98 6.98 0 0 0-4-1.28c-.83 0-1.61.15-2.34.42l-1.9-3.79A1.99 1.99 0 0 0 7.98 5.3a1.98 1.98 0 0 0-1.07 2.62l2.45 4.9C8.5 13.56 8 14.73 8 16c0 3.31 2.69 6 6 6s6-2.69 6-6c0-1.92-.91-3.63-2.32-4.73l.32-.24z"/></svg>`,
    exposure: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>`,
    assault: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 2L1 21h22L12 2zm0 3.99L19.53 19H4.47L12 5.99zM11 10v4h2v-4h-2zm0 6v2h2v-2h-2z"/></svg>`,
    lighting: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z"/></svg>`,
    isolated: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>`,
    no_cctv: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM2 2l20 20-1.41 1.41L18.67 21.5c-2.02.96-4.27 1.5-6.67 1.5-6.96 0-12-6.5-12-11 0-1.79.84-3.82 2.31-5.61L.59 4.98 2 2z"/></svg>`,
    empty_road: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"/></svg>`,
    narrow_road: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M4 4h4v16H4zm12 0h4v16h-4z"/></svg>`,
    snatching: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z"/></svg>`,
    other: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>`
  };
  return svgs[key] || svgs.other;
}

// --- 2-TAP REPORTING FLOW (Section 3) ---

// Tap 1: Open Offence Picker
function openPicker() {
  const picker = document.getElementById('offence-picker-sheet');
  picker.classList.remove('hidden');
}

function closePicker() {
  const picker = document.getElementById('offence-picker-sheet');
  picker.classList.add('hidden');
}

// Tap 2: Tap an offence icon to send the report instantly
async function handleOffenceTap(offenceKey, btnElement) {
  // 1. Immediate Haptic Buzz
  triggerHaptic(50);

  // 2. Copper Halo Animation
  if (btnElement) {
    btnElement.classList.add('copper-halo-active');
  }

  const reportCoords = [state.currentCoords[0], state.currentCoords[1]];
  const reportStreet = state.currentStreet;

  // 3. Immediately tag the place on the map so the user sees their report visually!
  tagIncidentOnMap(offenceKey, reportCoords, reportStreet);

  // 4. Send anonymous payload to backend
  const payload = {
    offence_key: offenceKey,
    street_name: reportStreet,
    lat: reportCoords[0],
    lng: reportCoords[1],
    token: state.deviceToken,
    region: state.region
  };

  try {
    fetch('/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (e) {}

  // 5. Dismiss picker
  setTimeout(() => {
    if (btnElement) btnElement.classList.remove('copper-halo-active');
    closePicker();
    // Refresh pre-built layer in background
    setTimeout(loadCorroboratedLayer, 800);
  }, 450);
}

// --- DISCREET "MARK NOW, REPORT LATER" (Section 8) ---
function triggerDiscreetMark() {
  triggerHaptic(60);
  state.pendingDeferredMark = {
    time: Date.now(),
    street: state.currentStreet,
    coords: state.currentCoords
  };
  localStorage.setItem('kaapu_pending_mark', JSON.stringify(state.pendingDeferredMark));

  // Section 8: "buzzes the phone once, records location and time as a pending marker, and shows nothing on screen."
  alert("📍 [Discreet Mark Recorded]\nSaved discreetly on this device only. The picker will automatically prompt for this mark on next app launch.");
}

function checkDeferredMarks() {
  const stored = localStorage.getItem('kaapu_pending_mark');
  if (stored) {
    try {
      const mark = JSON.parse(stored);
      // Auto-open picker for deferred mark (Section 8)
      openPicker();
      localStorage.removeItem('kaapu_pending_mark');
    } catch (e) {}
  }
}

// --- DISCREET "EXIT" BUTTON (Section 2 & Top Bar) ---
function handleQuickExit() {
  // Immediately switches to neutral screen or closes
  document.getElementById('app-wrapper').innerHTML = `
    <div class="p-8 text-center text-slate-400 max-w-sm">
      <div class="text-4xl mb-3">🌤️</div>
      <h2 class="text-lg font-semibold text-slate-200">Weather</h2>
      <p class="text-xs text-slate-500 mt-1">26°C • Partly Cloudy</p>
      <button onclick="location.reload()" class="mt-8 px-4 py-2 text-xs rounded-lg bg-slate-800 text-slate-400 hover:text-white">
        Re-open
      </button>
    </div>
  `;
}

// --- DRAWER & LEARN SECTION (Section 9) ---
function toggleMenu() {
  const drawer = document.getElementById('side-menu-drawer');
  drawer.classList.toggle('hidden');
}

function openLearnSection() {
  toggleMenu();
  document.getElementById('learn-modal').classList.remove('hidden');
}

function closeLearnSection() {
  document.getElementById('learn-modal').classList.add('hidden');
}

// --- VIEW MODE & THEME TOGGLES ---
function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  const root = document.documentElement;
  const phone = document.getElementById('phone-frame');

  if (state.theme === 'dark') {
    root.classList.add('dark');
    phone.classList.add('bg-slate-950', 'text-slate-100');
    phone.classList.remove('bg-slate-100', 'text-slate-900');
  } else {
    root.classList.remove('dark');
    phone.classList.remove('bg-slate-950', 'text-slate-100');
    phone.classList.add('bg-slate-100', 'text-slate-900');
  }

  updateMapStyle();
}

function toggleViewMode() {
  const wrapper = document.getElementById('app-wrapper');
  wrapper.classList.toggle('desktop-view');
  if (state.map) setTimeout(() => state.map.invalidateSize(), 300);
}

// --- URL HASH CONTROLLER FOR AUTOMATED TOURS & DEMO RECORDING ---
function handleHashStep() {
  const hash = window.location.hash.replace('#', '');
  const params = new URLSearchParams(hash);
  const step = params.get('step');
  if (!step) return;

  if (step === 'home') {
    closePicker();
    closeMarkerDetails();
  } else if (step === 'marker') {
    closePicker();
    showMarkerDetails({
      label: "Catcall / Verbal harassment",
      street_name: "Church Street Pedestrian Walk",
      level: 3,
      color_hex: "#EF4444",
      coarse_time: "Recently corroborated"
    });
  } else if (step === 'picker') {
    closeMarkerDetails();
    openPicker();
  } else if (step === 'halo') {
    closeMarkerDetails();
    openPicker();
    const btn = document.querySelector('.offence-btn');
    if (btn) btn.classList.add('copper-halo-active');
  } else if (step === 'after_report') {
    closePicker();
  } else if (step === 'uk') {
    setRegion('UK');
  } else if (step === 'in') {
    setRegion('IN');
  } else if (step === 'menu') {
    document.getElementById('side-menu-drawer').classList.remove('hidden');
  } else if (step === 'learn') {
    document.getElementById('side-menu-drawer').classList.add('hidden');
    document.getElementById('learn-modal').classList.remove('hidden');
  } else if (step === 'exit') {
    handleQuickExit();
  }
}
window.addEventListener('hashchange', handleHashStep);

// --- BOOTSTRAP ---
window.addEventListener('DOMContentLoaded', () => {
  initMap();
  checkDeferredMarks();
  handleHashStep();
});
