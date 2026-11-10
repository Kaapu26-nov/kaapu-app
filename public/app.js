// KAAPU Safety App - Core Logic & State Management

const state = {
  theme: 'dark', // 'dark' or 'light'
  currentScreen: 'home', // 'splash', 'onboarding', 'login', 'signup', 'verification', 'home', 'map', 'report', 'account'
  viewMode: 'mobile', // 'mobile' or 'desktop'
  user: {
    name: 'Priya Sharma',
    phone: '+91 98765 43210',
    email: 'priya.sharma@example.com',
    blood_group: 'O+ Positive',
    medical_notes: 'Asthma inhaler in bag'
  },
  contacts: [],
  reports: [],
  onboardingStep: 0,
  sos: {
    active: false,
    timer: null,
    countdown: 3,
    holdTimeout: null,
    audioContext: null,
    oscillator: null
  },
  fakeCall: {
    active: false,
    timer: null,
    audio: null
  },
  safeWalk: {
    active: false,
    duration: 15, // minutes
    remaining: 15 * 60,
    interval: null
  },
  map: null,
  mapMarkers: [],
  routeLine: null,
  navSimInterval: null
};

// API Helper
const api = {
  async get(url) {
    try {
      const res = await fetch(url);
      return await res.json();
    } catch (e) {
      console.error('API GET Error:', e);
      return null;
    }
  },
  async post(url, data) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('API POST Error:', e);
      return null;
    }
  },
  async delete(url) {
    try {
      const res = await fetch(url, { method: 'DELETE' });
      return await res.json();
    } catch (e) {
      console.error('API DELETE Error:', e);
      return null;
    }
  }
};

// --- Screen Router ---
function navigateTo(screenId) {
  state.currentScreen = screenId;
  
  // Hide all screens
  document.querySelectorAll('.screen-container').forEach(el => {
    el.classList.remove('active');
  });
  
  // Show target screen
  const target = document.getElementById(`screen-${screenId}`);
  if (target) {
    target.classList.add('active');
  }
  
  // Update Bottom Nav active state
  document.querySelectorAll('.bottom-nav-item').forEach(btn => {
    const navScreen = btn.getAttribute('data-screen');
    if (navScreen === screenId) {
      btn.classList.add('text-purple-500', 'font-bold');
      btn.classList.remove('text-gray-400');
    } else {
      btn.classList.remove('text-purple-500', 'font-bold');
      btn.classList.add('text-gray-400');
    }
  });

  // Toggle bottom nav visibility (only on app screens)
  const bottomNav = document.getElementById('bottom-nav');
  const authScreens = ['splash', 'onboarding', 'login', 'signup', 'verification'];
  if (authScreens.includes(screenId)) {
    bottomNav.classList.add('hidden');
  } else {
    bottomNav.classList.remove('hidden');
  }

  // Update top flow switcher highlight
  document.querySelectorAll('.flow-pill').forEach(pill => {
    if (pill.getAttribute('data-screen') === screenId) {
      pill.classList.add('bg-purple-600', 'text-white');
      pill.classList.remove('bg-gray-800', 'text-gray-300', 'bg-gray-200', 'text-gray-700');
    } else {
      pill.classList.remove('bg-purple-600', 'text-white');
      if (state.theme === 'dark') {
        pill.classList.add('bg-gray-800', 'text-gray-300');
      } else {
        pill.classList.add('bg-gray-200', 'text-gray-700');
      }
    }
  });

  // Init map when entering map screen
  if (screenId === 'map') {
    setTimeout(initMap, 200);
  }
}

// --- Theme Management ---
function setTheme(newTheme) {
  state.theme = newTheme;
  const root = document.documentElement;
  const phone = document.getElementById('phone-frame');
  const themeToggleIcons = document.querySelectorAll('.theme-icon');

  if (newTheme === 'dark') {
    root.classList.add('dark');
    phone.classList.add('bg-slate-950', 'text-slate-100');
    phone.classList.remove('bg-slate-50', 'text-slate-900');
    themeToggleIcons.forEach(i => i.textContent = '☀️');
  } else {
    root.classList.remove('dark');
    phone.classList.remove('bg-slate-950', 'text-slate-100');
    phone.classList.add('bg-slate-50', 'text-slate-900');
    themeToggleIcons.forEach(i => i.textContent = '🌙');
  }

  if (state.map) {
    updateMapTiles();
  }
}

function toggleTheme() {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
}

// --- Device View Toggle ---
function toggleViewMode() {
  const wrapper = document.getElementById('app-wrapper');
  const btn = document.getElementById('view-mode-btn');
  if (state.viewMode === 'mobile') {
    state.viewMode = 'desktop';
    wrapper.classList.add('desktop-view');
    btn.innerHTML = `<svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg> Mobile Phone View`;
  } else {
    state.viewMode = 'mobile';
    wrapper.classList.remove('desktop-view');
    btn.innerHTML = `<svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg> Expand / Full View`;
  }
  if (state.map) {
    setTimeout(() => state.map.invalidateSize(), 300);
  }
}

// --- Onboarding Flow ---
const onboardingData = [
  {
    title: "Instant Emergency SOS",
    subtitle: "Triple-click power button or tap SOS to notify family & emergency dispatch with live GPS in 3 seconds.",
    badge: "24/7 Response",
    icon: `🚨`
  },
  {
    title: "AI Safe-Route Navigation",
    subtitle: "Navigate with live safety scoring, avoiding dark alleys and unlit areas based on community reports.",
    badge: "Smart Lighting",
    icon: `🗺️`
  },
  {
    title: "Community Safety Shield",
    subtitle: "Share real-time incident warnings, report hazards anonymously, and protect your neighborhood.",
    badge: "Verified Network",
    icon: `🛡️`
  }
];

function updateOnboardingSlide() {
  const data = onboardingData[state.onboardingStep];
  document.getElementById('onboard-badge').textContent = data.badge;
  document.getElementById('onboard-title').textContent = data.title;
  document.getElementById('onboard-desc').textContent = data.subtitle;
  document.getElementById('onboard-icon').textContent = data.icon;

  // Dots
  const dotsContainer = document.getElementById('onboard-dots');
  dotsContainer.innerHTML = '';
  onboardingData.forEach((_, idx) => {
    const dot = document.createElement('div');
    dot.className = `h-2 rounded-full transition-all duration-300 ${idx === state.onboardingStep ? 'w-8 bg-purple-600' : 'w-2 bg-gray-400 opacity-40'}`;
    dotsContainer.appendChild(dot);
  });

  const nextBtn = document.getElementById('onboard-next-btn');
  if (state.onboardingStep === onboardingData.length - 1) {
    nextBtn.textContent = 'Get Started';
  } else {
    nextBtn.textContent = 'Next';
  }
}

function nextOnboarding() {
  if (state.onboardingStep < onboardingData.length - 1) {
    state.onboardingStep++;
    updateOnboardingSlide();
  } else {
    navigateTo('login');
  }
}

// --- OTP Verification Logic ---
function initOtpInputs() {
  const inputs = document.querySelectorAll('.otp-box');
  inputs.forEach((input, index) => {
    input.addEventListener('input', (e) => {
      if (e.target.value.length === 1 && index < inputs.length - 1) {
        inputs[index + 1].focus();
      }
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !e.target.value && index > 0) {
        inputs[index - 1].focus();
      }
    });
  });
}

function autoFillOtp() {
  const code = '4321';
  document.querySelectorAll('.otp-box').forEach((input, idx) => {
    input.value = code[idx] || '';
  });
  verifyOtp();
}

async function verifyOtp() {
  const inputs = document.querySelectorAll('.otp-box');
  let code = '';
  inputs.forEach(i => code += i.value);

  const res = await api.post('/api/auth/verify-otp', { otp: code });
  if (res && res.verified) {
    // Show Success Modal / Screen
    document.getElementById('verification-success-modal').classList.remove('hidden');
    if (window.confetti) {
      window.confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
    }
    setTimeout(() => {
      document.getElementById('verification-success-modal').classList.add('hidden');
      navigateTo('home');
    }, 1800);
  } else {
    alert(res ? res.message : 'Invalid code! Use demo code: 4321');
  }
}

// --- Emergency SOS Siren & Trigger System ---
function playSiren() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(600, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1000, ctx.currentTime + 0.5);

    gain.gain.setValueAtTime(0.15, ctx.currentTime);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    // Modulate pitch like a police/safety siren
    let high = false;
    const interval = setInterval(() => {
      if (!state.sos.active) {
        clearInterval(interval);
        try { osc.stop(); ctx.close(); } catch(e){}
        return;
      }
      high = !high;
      osc.frequency.setTargetAtTime(high ? 950 : 650, ctx.currentTime, 0.1);
    }, 400);

    state.sos.audioContext = ctx;
  } catch (e) {
    console.log('AudioContext not allowed without gesture', e);
  }
}

function stopSiren() {
  if (state.sos.audioContext) {
    try {
      state.sos.audioContext.close();
    } catch(e){}
    state.sos.audioContext = null;
  }
}

async function triggerEmergencySOS() {
  state.sos.active = true;
  document.getElementById('sos-active-modal').classList.remove('hidden');
  document.getElementById('sos-banner').classList.remove('hidden');
  document.getElementById('dynamic-island').classList.add('alert-active');
  document.getElementById('dynamic-island-content').innerHTML = `
    <div class="flex items-center space-x-2 text-xs text-red-500 font-bold animate-pulse">
      <span class="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping"></span>
      <span>EMERGENCY SOS ACTIVE</span>
    </div>
  `;

  // Play audio alarm
  playSiren();

  // Send SOS alert to backend
  const res = await api.post('/api/sos/trigger', {
    lat: 12.9716,
    lng: 77.5946
  });

  if (res) {
    const list = document.getElementById('sos-dispatched-list');
    list.innerHTML = res.dispatched_to.map(item => `
      <li class="flex items-center text-xs text-gray-300">
        <span class="text-green-400 mr-2">✓</span> Sent live GPS to <strong>${item}</strong>
      </li>
    `).join('');
  }
}

async function cancelEmergencySOS() {
  state.sos.active = false;
  stopSiren();
  document.getElementById('sos-active-modal').classList.add('hidden');
  document.getElementById('sos-banner').classList.add('hidden');
  document.getElementById('dynamic-island').classList.remove('alert-active');
  document.getElementById('dynamic-island-content').innerHTML = `
    <div class="flex items-center justify-between w-full px-3 text-[10px] text-gray-400">
      <span>KAAPU</span>
      <span class="text-emerald-400 font-semibold">● Safe</span>
    </div>
  `;
  await api.post('/api/sos/cancel', {});
}

// --- Fake Call Simulator ---
function startFakeCall() {
  const modal = document.getElementById('fake-call-modal');
  modal.classList.remove('hidden');
  state.fakeCall.active = true;

  // Synthesize ringing sound
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => { try { osc.stop(); ctx.close(); }catch(e){} }, 1800);
  } catch(e){}
}

function acceptFakeCall() {
  document.getElementById('fake-call-incoming').classList.add('hidden');
  document.getElementById('fake-call-connected').classList.remove('hidden');

  // Text-to-speech voice simulator for safety cover
  if ('speechSynthesis' in window) {
    const utterance = new SpeechSynthesisUtterance("Hey Priya, where are you right now? I'm waiting in the car outside, hurry up and get in.");
    utterance.rate = 1.0;
    utterance.pitch = 0.95;
    window.speechSynthesis.speak(utterance);
  }
}

function endFakeCall() {
  state.fakeCall.active = false;
  document.getElementById('fake-call-modal').classList.add('hidden');
  document.getElementById('fake-call-incoming').classList.remove('hidden');
  document.getElementById('fake-call-connected').classList.add('hidden');
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

// --- Safe Walk Timer ---
function startSafeWalk() {
  const mins = prompt("How many minutes will your walk take? (e.g. 15)", "15");
  if (!mins) return;
  state.safeWalk.duration = parseInt(mins) || 15;
  state.safeWalk.remaining = state.safeWalk.duration * 60;
  state.safeWalk.active = true;

  const banner = document.getElementById('safewalk-active-banner');
  banner.classList.remove('hidden');

  if (state.safeWalk.interval) clearInterval(state.safeWalk.interval);
  state.safeWalk.interval = setInterval(() => {
    state.safeWalk.remaining--;
    const m = Math.floor(state.safeWalk.remaining / 60);
    const s = state.safeWalk.remaining % 60;
    document.getElementById('safewalk-timer-display').textContent = `${m}:${s < 10 ? '0' : ''}${s}`;

    if (state.safeWalk.remaining <= 0) {
      clearInterval(state.safeWalk.interval);
      alert("⚠️ Safe Walk timer expired! Checking in with your emergency contacts now.");
      triggerEmergencySOS();
    }
  }, 1000);
}

function checkInSafeWalk() {
  state.safeWalk.active = false;
  clearInterval(state.safeWalk.interval);
  document.getElementById('safewalk-active-banner').classList.add('hidden');
  alert("🎉 Check-in confirmed! You have marked yourself safe.");
}

// --- Leaflet Map & Safe Routes ---
function initMap() {
  if (state.map) {
    state.map.invalidateSize();
    return;
  }

  const mapContainer = document.getElementById('map');
  if (!mapContainer) return;

  // Center on Bangalore Indiranagar / MG Road coordinates
  const centerLat = 12.9716;
  const centerLng = 77.5946;

  state.map = L.map('map', {
    zoomControl: false,
    attributionControl: false
  }).setView([centerLat, centerLng], 14);

  updateMapTiles();

  // Custom User Location Pin
  const userIcon = L.divIcon({
    className: 'custom-user-marker',
    html: `
      <div class="relative flex items-center justify-center">
        <span class="absolute w-8 h-8 rounded-full bg-purple-500 opacity-40 animate-ping"></span>
        <span class="relative w-5 h-5 rounded-full bg-purple-600 border-2 border-white shadow-lg flex items-center justify-center text-[10px] text-white">📍</span>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });

  state.userMarker = L.marker([centerLat, centerLng], { icon: userIcon }).addTo(state.map);
  state.userMarker.bindPopup("<b>Your Live Location</b><br>Indiranagar 100ft Rd (Safe Zone: 94%)").openPopup();

  // Load and render hazard reports on the map
  renderMapReports();
}

function updateMapTiles() {
  if (!state.map) return;
  
  if (state.tileLayer) {
    state.map.removeLayer(state.tileLayer);
  }

  const isDark = state.theme === 'dark';
  const tileUrl = isDark
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

  state.tileLayer = L.tileLayer(tileUrl, {
    maxZoom: 19,
    subdomains: 'abcd'
  }).addTo(state.map);
}

function renderMapReports() {
  if (!state.map || !state.reports) return;

  state.mapMarkers.forEach(m => state.map.removeLayer(m));
  state.mapMarkers = [];

  state.reports.forEach(r => {
    let color = '#10B981';
    let iconSymbol = '🛡️';
    if (r.severity === 'High') {
      color = '#EF4444';
      iconSymbol = '⚠️';
    } else if (r.severity === 'Medium') {
      color = '#F59E0B';
      iconSymbol = '💡';
    }

    const reportIcon = L.divIcon({
      className: 'custom-hazard-marker',
      html: `
        <div class="px-2 py-1 rounded-full text-xs font-semibold shadow-md flex items-center space-x-1" style="background:${color}; color:white;">
          <span>${iconSymbol}</span>
          <span class="text-[10px] truncate max-w-[80px]">${r.category}</span>
        </div>
      `,
      iconSize: [90, 24],
      iconAnchor: [45, 12]
    });

    const marker = L.marker([r.lat, r.lng], { icon: reportIcon }).addTo(state.map);
    marker.bindPopup(`
      <div class="text-slate-900 p-1">
        <h4 class="font-bold text-sm">${r.title}</h4>
        <p class="text-xs text-gray-600 mt-1">${r.description || ''}</p>
        <div class="mt-2 text-[10px] text-gray-500 flex justify-between">
          <span>${r.location_name}</span>
          <span class="font-bold text-purple-600">${r.upvotes} verified</span>
        </div>
      </div>
    `);
    state.mapMarkers.push(marker);
  });
}

// Simulate Safe Route on Map
function showSafeRoute() {
  if (!state.map) return;

  // Clear previous route
  if (state.routeLine) {
    state.map.removeLayer(state.routeLine);
  }

  const safeWaypoints = [
    [12.9716, 77.5946], // Start
    [12.9730, 77.5980],
    [12.9750, 77.6030],
    [12.9756, 77.6066], // Police kiosk checkpoint
    [12.9780, 77.6100]  // Safe Destination
  ];

  state.routeLine = L.polyline(safeWaypoints, {
    color: '#8B5CF6',
    weight: 6,
    opacity: 0.85,
    dashArray: '1, 8',
    lineCap: 'round'
  }).addTo(state.map);

  state.map.fitBounds(state.routeLine.getBounds(), { padding: [40, 40] });

  document.getElementById('route-details-card').classList.remove('hidden');
}

function startNavigationSimulation() {
  const steps = [
    [12.9716, 77.5946],
    [12.9730, 77.5980],
    [12.9750, 77.6030],
    [12.9756, 77.6066],
    [12.9780, 77.6100]
  ];

  let currentStep = 0;
  const navBanner = document.getElementById('nav-guidance-banner');
  navBanner.classList.remove('hidden');

  if (state.navSimInterval) clearInterval(state.navSimInterval);
  state.navSimInterval = setInterval(() => {
    currentStep++;
    if (currentStep < steps.length) {
      state.userMarker.setLatLng(steps[currentStep]);
      state.map.panTo(steps[currentStep]);
      if (currentStep === 2) {
        document.getElementById('nav-instruction').textContent = "Approaching 24/7 Police Kiosk & CCTV Zone (High Safety)";
      } else if (currentStep === 3) {
        document.getElementById('nav-instruction').textContent = "Turn right onto well-lit Commercial Boulevard";
      }
    } else {
      clearInterval(state.navSimInterval);
      document.getElementById('nav-instruction').textContent = "You have arrived safely at your destination!";
      if (window.confetti) window.confetti({ particleCount: 70 });
      setTimeout(() => navBanner.classList.add('hidden'), 3500);
    }
  }, 2000);
}

// --- Incident Reporting ---
async function submitIncidentReport(e) {
  e.preventDefault();
  const category = document.getElementById('report-category').value;
  const severity = document.getElementById('report-severity').value;
  const title = document.getElementById('report-title').value;
  const description = document.getElementById('report-desc').value;
  const isAnonymous = document.getElementById('report-anon').checked;

  const payload = {
    category,
    severity,
    title,
    description,
    location_name: "Indiranagar 12th Main",
    lat: 12.9720 + (Math.random() - 0.5) * 0.01,
    lng: 77.5950 + (Math.random() - 0.5) * 0.01,
    is_anonymous: isAnonymous
  };

  const res = await api.post('/api/reports', payload);
  if (res && res.id) {
    document.getElementById('report-success-modal').classList.remove('hidden');
    if (window.confetti) window.confetti({ particleCount: 90, spread: 70 });
    
    // Refresh reports list & map
    loadReports();

    setTimeout(() => {
      document.getElementById('report-success-modal').classList.add('hidden');
      document.getElementById('report-form').reset();
      navigateTo('home');
    }, 2000);
  }
}

// --- Emergency Contacts Management ---
async function loadContacts() {
  const contacts = await api.get('/api/contacts');
  if (!contacts) return;
  state.contacts = contacts;

  const container = document.getElementById('contacts-list-container');
  if (!container) return;

  container.innerHTML = contacts.map(c => `
    <div class="flex items-center justify-between p-3 rounded-xl ${state.theme === 'dark' ? 'bg-slate-900 border border-slate-800' : 'bg-white border border-slate-200'} shadow-sm">
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-full bg-purple-600/20 text-purple-400 flex items-center justify-center font-bold">
          ${c.name.charAt(0)}
        </div>
        <div>
          <div class="text-sm font-semibold flex items-center space-x-1.5">
            <span>${c.name}</span>
            ${c.is_primary ? '<span class="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 border border-purple-500/30">Primary</span>' : ''}
          </div>
          <div class="text-xs text-gray-400">${c.relation} • ${c.phone}</div>
        </div>
      </div>
      <div class="flex items-center space-x-2">
        <button onclick="testContactAlert('${c.name}', '${c.phone}')" title="Test Alert" class="p-1.5 rounded-lg text-purple-400 hover:bg-purple-500/20 transition">
          🔔
        </button>
        <button onclick="deleteContact(${c.id})" title="Delete" class="p-1.5 rounded-lg text-red-400 hover:bg-red-500/20 transition">
          🗑️
        </button>
      </div>
    </div>
  `).join('');

  // Update Home Quick Contacts strip
  const homeContacts = document.getElementById('home-quick-contacts');
  if (homeContacts) {
    homeContacts.innerHTML = contacts.map(c => `
      <div class="flex-shrink-0 flex flex-col items-center space-y-1">
        <div class="w-12 h-12 rounded-full bg-gradient-to-tr from-purple-700 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow">
          ${c.name.charAt(0)}
        </div>
        <span class="text-[11px] font-medium text-gray-300 truncate w-14 text-center">${c.name.split(' ')[0]}</span>
      </div>
    `).join('') + `
      <button onclick="navigateTo('account')" class="flex-shrink-0 flex flex-col items-center space-y-1">
        <div class="w-12 h-12 rounded-full border-2 border-dashed border-gray-600 flex items-center justify-center text-gray-400 text-lg hover:border-purple-500 hover:text-purple-400 transition">
          +
        </div>
        <span class="text-[11px] text-gray-400">Add</span>
      </button>
    `;
  }
}

async function addContact() {
  const name = document.getElementById('new-contact-name').value.trim();
  const phone = document.getElementById('new-contact-phone').value.trim();
  const relation = document.getElementById('new-contact-relation').value;

  if (!name || !phone) {
    alert("Please provide both name and phone number.");
    return;
  }

  await api.post('/api/contacts', { name, phone, relation });
  document.getElementById('add-contact-modal').classList.add('hidden');
  document.getElementById('new-contact-name').value = '';
  document.getElementById('new-contact-phone').value = '';
  loadContacts();
}

async function deleteContact(id) {
  if (confirm("Remove this emergency contact?")) {
    await api.delete(`/api/contacts/${id}`);
    loadContacts();
  }
}

function testContactAlert(name, phone) {
  alert(`📲 Simulated SMS sent to ${name} (${phone}):\n"KAAPU Safety Test: I am testing my emergency contact alert system. All is well!"`);
}

// --- Load Community Reports ---
async function loadReports() {
  const reports = await api.get('/api/reports');
  if (!reports) return;
  state.reports = reports;

  const container = document.getElementById('home-reports-feed');
  if (container) {
    container.innerHTML = reports.slice(0, 4).map(r => {
      const badgeColor = r.severity === 'High' ? 'bg-red-500/20 text-red-400 border-red-500/30' :
                         r.severity === 'Medium' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' :
                         'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
      return `
        <div class="p-3 rounded-2xl ${state.theme === 'dark' ? 'bg-slate-900 border border-slate-800' : 'bg-white border border-slate-200'} shadow-sm space-y-1.5">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold ${state.theme === 'dark' ? 'text-white' : 'text-slate-900'}">${r.title}</span>
            <span class="text-[10px] px-2 py-0.5 rounded-full border font-medium ${badgeColor}">${r.severity}</span>
          </div>
          <p class="text-xs text-gray-400 line-clamp-2">${r.description || ''}</p>
          <div class="flex items-center justify-between text-[11px] text-gray-500 pt-1">
            <span>📍 ${r.location_name}</span>
            <span class="flex items-center space-x-1">
              <span>👍</span> <span>${r.upvotes}</span>
            </span>
          </div>
        </div>
      `;
    }).join('');
  }

  if (state.map) {
    renderMapReports();
  }
}

// --- SOS Press and Hold Interaction ---
function initSosButton() {
  const sosBtn = document.getElementById('sos-main-button');
  if (!sosBtn) return;

  let pressTimer = null;
  let elapsed = 0;
  const progressRing = document.getElementById('sos-progress-ring');

  function startHold(e) {
    e.preventDefault();
    elapsed = 0;
    progressRing.classList.remove('hidden');
    progressRing.style.strokeDashoffset = '283';

    pressTimer = setInterval(() => {
      elapsed += 50;
      const progress = elapsed / 2000; // 2 seconds hold
      progressRing.style.strokeDashoffset = `${283 - progress * 283}`;

      if (elapsed >= 2000) {
        clearInterval(pressTimer);
        progressRing.classList.add('hidden');
        triggerEmergencySOS();
      }
    }, 50);
  }

  function cancelHold() {
    if (pressTimer) {
      clearInterval(pressTimer);
      pressTimer = null;
    }
    progressRing.classList.add('hidden');
    progressRing.style.strokeDashoffset = '283';
  }

  sosBtn.addEventListener('mousedown', startHold);
  sosBtn.addEventListener('mouseup', cancelHold);
  sosBtn.addEventListener('mouseleave', cancelHold);

  sosBtn.addEventListener('touchstart', startHold, { passive: false });
  sosBtn.addEventListener('touchend', cancelHold);
  sosBtn.addEventListener('touchcancel', cancelHold);
}

// --- App Bootstrapping ---
window.addEventListener('DOMContentLoaded', () => {
  initOtpInputs();
  initSosButton();
  loadContacts();
  loadReports();
  updateOnboardingSlide();
  navigateTo('home');
});

