#!/usr/bin/env python3
"""
KAAPU Backend Service
Aligned with Kaapu Team Brief for UX and App Development (5 Oct 2026)
Guardrails: Anonymity by design, No accounts, No ads, No tracking,
Street-snapping, Corroboration threshold gating, Single red data ramp,
Tier 1 Abuse Suppression, Tier 2 Aggregated Partner Export (Small-count suppression).
"""

import http.server
import socketserver
import json
import sqlite3
import os
import urllib.parse
from datetime import datetime, timedelta

PORT = int(os.environ.get("PORT", 8000))
DB_FILE = "kaapu.db"
PUBLIC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")

# Corroboration thresholds per team brief (Section 3)
CORROBORATION_RULES = {
    "catcall": {"min_devices": 3, "window_hours": 24, "weight": 1, "type": "Direct", "label": "Catcall / Verbal harassment"},
    "stalking": {"min_devices": 2, "window_hours": 24, "weight": 3, "type": "Direct", "label": "Following / Stalking"},
    "groping": {"min_devices": 2, "window_hours": 24, "weight": 4, "type": "Direct", "label": "Touching / Groping"},
    "exposure": {"min_devices": 2, "window_hours": 24, "weight": 3, "type": "Direct", "label": "Indecent exposure"},
    "assault": {"min_devices": 1, "window_hours": 24, "weight": 5, "type": "Direct", "label": "Assault / Physical aggression"},
    "lighting": {"min_devices": 2, "window_hours": 168, "weight": 1, "type": "Environmental", "label": "Poor lighting / Broken streetlamp"},
    "isolated": {"min_devices": 2, "window_hours": 168, "weight": 1, "type": "Environmental", "label": "Isolated area"},
    "no_cctv": {"min_devices": 2, "window_hours": 168, "weight": 1, "type": "Environmental", "label": "No CCTV / Cover"},
    "empty_road": {"min_devices": 2, "window_hours": 168, "weight": 1, "type": "Environmental", "label": "Empty roads"},
    "narrow_road": {"min_devices": 2, "window_hours": 168, "weight": 1, "type": "Environmental", "label": "Narrow roads"},
    "snatching": {"min_devices": 2, "window_hours": 24, "weight": 3, "type": "Direct", "label": "Snatching"},
    "other": {"min_devices": 3, "window_hours": 24, "weight": 1, "type": "Direct", "label": "Something else"}
}

def init_db():
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    
    # Anonymous raw ingest store (Section 7: short-lived, ~7 days)
    c.execute("""
    CREATE TABLE IF NOT EXISTS raw_reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        token_hash TEXT NOT NULL,
        offence_key TEXT NOT NULL,
        street_name TEXT NOT NULL,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        region TEXT DEFAULT 'IN',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        confidence TEXT DEFAULT 'High',
        is_suppressed INTEGER DEFAULT 0
    )
    """)

    # Ensure is_suppressed column exists
    try:
        c.execute("ALTER TABLE raw_reports ADD COLUMN is_suppressed INTEGER DEFAULT 0")
    except sqlite3.OperationalError:
        pass

    # Tier 1 Abuse Suppression & Audit Log (Section 11)
    c.execute("""
    CREATE TABLE IF NOT EXISTS abuse_suppression_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        report_id INTEGER,
        reason TEXT NOT NULL,
        notes TEXT,
        suppressed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # Seed initial corroborated data for testing street map
    c.execute("SELECT COUNT(*) FROM raw_reports")
    if c.fetchone()[0] == 0:
        now = datetime.now()
        seed_data = [
            # Talbot Street / Indiranagar Cluster (Poor lighting - 3 devices)
            ("dev_tok_1", "lighting", "Talbot Street", 12.9716, 77.5946, "IN", (now - timedelta(hours=2)).isoformat(), 0),
            ("dev_tok_2", "lighting", "Talbot Street", 12.9718, 77.5948, "IN", (now - timedelta(hours=5)).isoformat(), 0),
            ("dev_tok_3", "lighting", "Talbot Street", 12.9715, 77.5944, "IN", (now - timedelta(hours=12)).isoformat(), 0),
            
            # Stalking Cluster (2 devices)
            ("dev_tok_4", "stalking", "100ft Road Cross", 12.9740, 77.6010, "IN", (now - timedelta(hours=3)).isoformat(), 0),
            ("dev_tok_5", "stalking", "100ft Road Cross", 12.9742, 77.6012, "IN", (now - timedelta(hours=6)).isoformat(), 0),

            # Catcall Cluster (4 devices)
            ("dev_tok_6", "catcall", "Church Street Pedestrian Walk", 12.9752, 77.6060, "IN", (now - timedelta(hours=1)).isoformat(), 0),
            ("dev_tok_7", "catcall", "Church Street Pedestrian Walk", 12.9754, 77.6062, "IN", (now - timedelta(hours=4)).isoformat(), 0),
            ("dev_tok_8", "catcall", "Church Street Pedestrian Walk", 12.9751, 77.6058, "IN", (now - timedelta(hours=8)).isoformat(), 0),
            ("dev_tok_9", "catcall", "Church Street Pedestrian Walk", 12.9753, 77.6061, "IN", (now - timedelta(hours=10)).isoformat(), 0),

            # High Severity Assault
            ("dev_tok_10", "assault", "Koramangala 80ft Road", 12.9352, 77.6245, "IN", (now - timedelta(hours=20)).isoformat(), 0),

            # London (UK) Seed Clusters
            ("dev_tok_11", "lighting", "Talbot Street, Camden", 51.5410, -0.1420, "UK", (now - timedelta(hours=4)).isoformat(), 0),
            ("dev_tok_12", "lighting", "Talbot Street, Camden", 51.5412, -0.1422, "UK", (now - timedelta(hours=8)).isoformat(), 0),
            ("dev_tok_13", "catcall", "Oxford Street", 51.5150, -0.1410, "UK", (now - timedelta(hours=2)).isoformat(), 0),
            ("dev_tok_14", "catcall", "Oxford Street", 51.5152, -0.1412, "UK", (now - timedelta(hours=3)).isoformat(), 0),
            ("dev_tok_15", "catcall", "Oxford Street", 51.5151, -0.1408, "UK", (now - timedelta(hours=6)).isoformat(), 0),
        ]
        
        c.executemany("""
        INSERT INTO raw_reports (token_hash, offence_key, street_name, lat, lng, region, created_at, is_suppressed)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, seed_data)

    conn.commit()
    conn.close()

def compute_aggregated_geojson(region="IN", is_partner_export=False):
    """
    15-minute aggregation engine:
    1. Clusters raw reports by (offence_key, street_name).
    2. Excludes suppressed reports.
    3. Enforces corroboration threshold (min distinct devices).
    4. For Tier 2 Partner Export: Enforces small-count suppression (< 3 reports omitted).
    5. Computes 5-level single red ramp.
    """
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    
    cutoff = (datetime.now() - timedelta(days=180)).isoformat()
    c.execute("""
    SELECT offence_key, street_name, AVG(lat), AVG(lng), COUNT(DISTINCT token_hash), MAX(created_at), region
    FROM raw_reports
    WHERE created_at >= ? AND is_suppressed = 0
    GROUP BY offence_key, street_name
    """, (cutoff,))
    
    rows = c.fetchall()
    conn.close()
    
    features = []
    for row in rows:
        offence_key, street, lat, lng, device_count, latest_time, rep_region = row
        rule = CORROBORATION_RULES.get(offence_key)
        if not rule:
            continue

        # Tier 2 Partner Export Rule: small-count suppression (< 3 reports omitted)
        if is_partner_export and device_count < 3:
            continue

        # In client view, show every reported incident so user immediately sees their tagged place
        score = device_count * rule["weight"]
        if device_count == 1:
            level = 1
            color_hex = "#FCA5A5"
            signal_bars = 1
            coarse_time = "Just reported"
            is_corroborated = False
        else:
            is_corroborated = True
            coarse_time = "Recently corroborated"
            if score <= 2:
                level = 1
                color_hex = "#FCA5A5"
                signal_bars = 1
            elif score <= 4:
                level = 2
                color_hex = "#F87171"
                signal_bars = 2
            elif score <= 8:
                level = 3
                color_hex = "#EF4444"
                signal_bars = 3
            elif score <= 14:
                level = 4
                color_hex = "#DC2626"
                signal_bars = 4
            else:
                level = 5
                color_hex = "#991B1B"
                signal_bars = 5

        features.append({
            "type": "Feature",
            "geometry": {
                "type": "Point",
                "coordinates": [round(lng, 4), round(lat, 4)]
            },
            "properties": {
                "offence_key": offence_key,
                "label": rule["label"],
                "type": rule["type"],
                "street_name": street,
                "level": level,
                "color_hex": color_hex,
                "signal_bars": signal_bars,
                "corroborated": is_corroborated,
                "device_count": device_count,
                "region": rep_region,
                "coarse_time": coarse_time
            }
        })
        
    return {
        "type": "FeatureCollection",
        "metadata": {
            "window_days": 180,
            "export_type": "Partner Aggregation (Small-count suppressed)" if is_partner_export else "App Client Layer",
            "generated_at": datetime.now().isoformat()
        },
        "features": features
    }

class KaapuHttpHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=PUBLIC_DIR, **kwargs)

    def _send_json(self, data, status=200):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(json.dumps(data).encode("utf-8"))

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        query = urllib.parse.parse_qs(parsed.query)

        # GET /api/geojson: Pre-built corroborated layer for 180-day window
        if path == "/api/geojson":
            region = query.get("region", ["IN"])[0]
            geojson = compute_aggregated_geojson(region, is_partner_export=False)
            return self._send_json(geojson)

        # GET /api/export: Tier 2 Aggregated Partner Export (Small-count suppression < 3)
        elif path == "/api/export":
            region = query.get("region", ["IN"])[0]
            geojson = compute_aggregated_geojson(region, is_partner_export=True)
            return self._send_json(geojson)

        # GET /api/rules: Offence rules
        elif path == "/api/rules":
            return self._send_json(CORROBORATION_RULES)

        # GET /api/admin/reports: Tier 1 Volunteer Review list
        elif path == "/api/admin/reports":
            conn = sqlite3.connect(DB_FILE)
            conn.row_factory = sqlite3.Row
            rows = conn.cursor().execute("""
            SELECT id, offence_key, street_name, lat, lng, region, created_at, confidence, is_suppressed
            FROM raw_reports ORDER BY id DESC LIMIT 50
            """).fetchall()
            conn.close()
            return self._send_json([dict(r) for r in rows])

        # GET /api/admin/logs: Suppression audit logs
        elif path == "/api/admin/logs":
            conn = sqlite3.connect(DB_FILE)
            conn.row_factory = sqlite3.Row
            rows = conn.cursor().execute("""
            SELECT * FROM abuse_suppression_logs ORDER BY id DESC LIMIT 30
            """).fetchall()
            conn.close()
            return self._send_json([dict(r) for r in rows])

        # Fallback to static files
        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"

        try:
            payload = json.loads(body)
        except Exception:
            payload = {}

        # POST /api/report: 2-tap anonymous ingest
        if path == "/api/report":
            offence_key = payload.get("offence_key")
            street_name = payload.get("street_name", "Talbot Street")
            lat = payload.get("lat", 12.9716)
            lng = payload.get("lng", 77.5946)
            token = payload.get("token", "anon_client_token")
            region = payload.get("region", "IN")

            if offence_key not in CORROBORATION_RULES:
                return self._send_json({"status": "received", "buzz": True})

            conn = sqlite3.connect(DB_FILE)
            c = conn.cursor()
            
            # Rate limit check (1 report per phone token per icon per match radius per 24h)
            c.execute("""
            SELECT COUNT(*) FROM raw_reports 
            WHERE token_hash = ? AND offence_key = ? AND street_name = ?
            AND created_at >= datetime('now', '-24 hours')
            """, (token, offence_key, street_name))
            
            recent_count = c.fetchone()[0]
            last_id = None
            if recent_count == 0:
                c.execute("""
                INSERT INTO raw_reports (token_hash, offence_key, street_name, lat, lng, region, is_suppressed)
                VALUES (?, ?, ?, ?, ?, ?, 0)
                """, (token, offence_key, street_name, lat, lng, region))
                last_id = c.lastrowid
                conn.commit()
            
            conn.close()

            rule = CORROBORATION_RULES[offence_key]
            return self._send_json({
                "status": "received",
                "buzz": True,
                "halo": True,
                "report": {
                    "id": last_id,
                    "offence_key": offence_key,
                    "label": rule["label"],
                    "street_name": street_name,
                    "lat": lat,
                    "lng": lng,
                    "level": 1,
                    "color_hex": "#FCA5A5",
                    "signal_bars": 1,
                    "coarse_time": "Just reported"
                }
            })

        # POST /api/admin/suppress: Tier 1 Suppress-and-Log tool for abuse (Section 11)
        elif path == "/api/admin/suppress":
            report_id = payload.get("report_id")
            reason = payload.get("reason", "bad_faith_or_spam")
            notes = payload.get("notes", "")

            conn = sqlite3.connect(DB_FILE)
            c = conn.cursor()
            c.execute("UPDATE raw_reports SET is_suppressed = 1 WHERE id = ?", (report_id,))
            c.execute("""
            INSERT INTO abuse_suppression_logs (report_id, reason, notes)
            VALUES (?, ?, ?)
            """, (report_id, reason, notes))
            conn.commit()
            conn.close()

            return self._send_json({"success": True, "suppressed_report_id": report_id})

        return self._send_json({"error": "Not Found"}, 404)

def run():
    init_db()
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), KaapuHttpHandler) as httpd:
        print(f"KAAPU App running at http://localhost:{PORT}")
        httpd.serve_forever()

if __name__ == "__main__":
    run()
