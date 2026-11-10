#!/usr/bin/env python3
import http.server
import socketserver
import json
import sqlite3
import os
import mimetypes
import urllib.parse
from datetime import datetime

PORT = 8000
DB_FILE = "kaapu.db"
PUBLIC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")

def init_db():
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    
    # User Profile table
    c.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        phone TEXT,
        email TEXT,
        blood_group TEXT,
        medical_notes TEXT,
        verified INTEGER DEFAULT 1
    )
    """)
    
    # Emergency Contacts table
    c.execute("""
    CREATE TABLE IF NOT EXISTS contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        relation TEXT NOT NULL,
        is_primary INTEGER DEFAULT 0
    )
    """)
    
    # Community Reports table
    c.execute("""
    CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        severity TEXT NOT NULL,
        location_name TEXT,
        lat REAL,
        lng REAL,
        created_at TEXT,
        is_anonymous INTEGER DEFAULT 0,
        upvotes INTEGER DEFAULT 1
    )
    """)
    
    # SOS Events log
    c.execute("""
    CREATE TABLE IF NOT EXISTS sos_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT,
        lat REAL,
        lng REAL,
        status TEXT
    )
    """)
    
    # Seed default user if empty
    c.execute("SELECT COUNT(*) FROM users")
    if c.fetchone()[0] == 0:
        c.execute("""
        INSERT INTO users (name, phone, email, blood_group, medical_notes, verified)
        VALUES ('Priya Sharma', '+91 98765 43210', 'priya.sharma@example.com', 'O+ Positive', 'Asthma inhaler in purse', 1)
        """)
        
    # Seed emergency contacts if empty
    c.execute("SELECT COUNT(*) FROM contacts")
    if c.fetchone()[0] == 0:
        contacts = [
            ("Mom (Sunita)", "+91 98111 22334", "Mother", 1),
            ("Rahul Verma", "+91 99222 33445", "Partner", 0),
            ("Women Safety Helpline", "1091", "Emergency Service", 0)
        ]
        c.executemany("INSERT INTO contacts (name, phone, relation, is_primary) VALUES (?, ?, ?, ?)", contacts)
        
    # Seed community safety reports if empty
    c.execute("SELECT COUNT(*) FROM reports")
    if c.fetchone()[0] == 0:
        initial_reports = [
            ("Broken Street Light", "Dark Stretch on 4th Cross", "Street lights completely off for 300 meters near metro pillar 42. Stay alert.", "Medium", "Indiranagar 4th Cross", 12.9716, 77.5946, datetime.now().strftime("%Y-%m-%d %H:%M"), 0, 14),
            ("Police Patrol Active", "Night Patrol Stationed", "Pink police patrol vehicle stationed outside metro station exit B.", "Low", "MG Road Metro", 12.9756, 77.6066, datetime.now().strftime("%Y-%m-%d %H:%M"), 0, 29),
            ("Suspicious Group", "Loitering near underpass", "Group of aggressive people loitering near pedestrian underpass.", "High", "Koramangala 80ft Road", 12.9352, 77.6245, datetime.now().strftime("%Y-%m-%d %H:%M"), 1, 8),
            ("Safe Haven Verified", "24/7 Pharmacy & Security Guard", "Apollo Pharmacy with bright lights, active security guards, and CCTV coverage.", "Low", "Brigade Road", 12.9734, 77.6080, datetime.now().strftime("%Y-%m-%d %H:%M"), 0, 42)
        ]
        c.executemany("INSERT INTO reports (category, title, description, severity, location_name, lat, lng, created_at, is_anonymous, upvotes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", initial_reports)
        
    conn.commit()
    conn.close()

class KaapuRequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=PUBLIC_DIR, **kwargs)

    def _send_json(self, data, status=200):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(json.dumps(data).encode("utf-8"))

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        
        if path == "/api/user":
            conn = sqlite3.connect(DB_FILE)
            conn.row_factory = sqlite3.Row
            row = conn.cursor().execute("SELECT * FROM users LIMIT 1").fetchone()
            conn.close()
            if row:
                return self._send_json(dict(row))
            return self._send_json({"error": "User not found"}, 404)
            
        elif path == "/api/contacts":
            conn = sqlite3.connect(DB_FILE)
            conn.row_factory = sqlite3.Row
            rows = conn.cursor().execute("SELECT * FROM contacts ORDER BY is_primary DESC, id ASC").fetchall()
            conn.close()
            return self._send_json([dict(r) for r in rows])
            
        elif path == "/api/reports":
            conn = sqlite3.connect(DB_FILE)
            conn.row_factory = sqlite3.Row
            rows = conn.cursor().execute("SELECT * FROM reports ORDER BY id DESC").fetchall()
            conn.close()
            return self._send_json([dict(r) for r in rows])
            
        elif path == "/api/stats":
            conn = sqlite3.connect(DB_FILE)
            c = conn.cursor()
            total_reports = c.execute("SELECT COUNT(*) FROM reports").fetchone()[0]
            total_contacts = c.execute("SELECT COUNT(*) FROM contacts").fetchone()[0]
            conn.close()
            return self._send_json({
                "safety_score": 94,
                "total_reports": total_reports,
                "emergency_contacts": total_contacts,
                "area_status": "Monitored & Safe"
            })
            
        elif path.startswith("/api/"):
            return self._send_json({"error": "Endpoint not found"}, 404)
            
        # Serve frontend static files
        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        content_len = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_len).decode("utf-8") if content_len > 0 else "{}"
        
        try:
            payload = json.loads(body) if body else {}
        except Exception:
            payload = {}

        if path == "/api/auth/login":
            phone = payload.get("phone", "+91 98765 43210")
            return self._send_json({
                "success": True,
                "message": f"OTP sent to {phone}",
                "demo_otp": "4321"
            })
            
        elif path == "/api/auth/verify-otp":
            otp = payload.get("otp", "")
            if otp in ["4321", "1234"] or len(otp) == 4:
                return self._send_json({
                    "success": True,
                    "verified": True,
                    "user": {
                        "name": "Priya Sharma",
                        "phone": "+91 98765 43210",
                        "email": "priya.sharma@example.com"
                    }
                })
            return self._send_json({"success": False, "message": "Invalid OTP. Use 4321"}, 400)
            
        elif path == "/api/contacts":
            name = payload.get("name", "").strip()
            phone = payload.get("phone", "").strip()
            relation = payload.get("relation", "Family").strip()
            if not name or not phone:
                return self._send_json({"error": "Name and phone are required"}, 400)
                
            conn = sqlite3.connect(DB_FILE)
            c = conn.cursor()
            c.execute("INSERT INTO contacts (name, phone, relation, is_primary) VALUES (?, ?, ?, 0)", (name, phone, relation))
            contact_id = c.lastrowid
            conn.commit()
            conn.close()
            return self._send_json({"id": contact_id, "name": name, "phone": phone, "relation": relation, "is_primary": 0}, 201)
            
        elif path == "/api/reports":
            category = payload.get("category", "General Hazard")
            title = payload.get("title", "Safety Hazard")
            description = payload.get("description", "")
            severity = payload.get("severity", "Medium")
            location_name = payload.get("location_name", "Current Location")
            lat = payload.get("lat", 12.9716)
            lng = payload.get("lng", 77.5946)
            is_anon = 1 if payload.get("is_anonymous") else 0
            created_at = datetime.now().strftime("%Y-%m-%d %H:%M")
            
            conn = sqlite3.connect(DB_FILE)
            c = conn.cursor()
            c.execute("""
            INSERT INTO reports (category, title, description, severity, location_name, lat, lng, created_at, is_anonymous, upvotes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
            """, (category, title, description, severity, location_name, lat, lng, created_at, is_anon))
            report_id = c.lastrowid
            conn.commit()
            conn.close()
            return self._send_json({
                "id": report_id,
                "category": category,
                "title": title,
                "description": description,
                "severity": severity,
                "location_name": location_name,
                "lat": lat,
                "lng": lng,
                "created_at": created_at,
                "is_anonymous": is_anon,
                "upvotes": 1
            }, 201)
            
        elif path == "/api/sos/trigger":
            lat = payload.get("lat", 12.9716)
            lng = payload.get("lng", 77.5946)
            ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            
            conn = sqlite3.connect(DB_FILE)
            c = conn.cursor()
            c.execute("INSERT INTO sos_logs (timestamp, lat, lng, status) VALUES (?, ?, ?, 'TRIGGERED')", (ts, lat, lng))
            conn.commit()
            conn.close()
            
            return self._send_json({
                "status": "SOS_ACTIVE",
                "timestamp": ts,
                "dispatched_to": ["Police Control Room (112)", "Mom (+91 98111 22334)", "Rahul (+91 99222 33445)"],
                "coordinates": {"lat": lat, "lng": lng},
                "tracking_url": f"https://kaapu.safety/live-track?id=sos-{datetime.now().strftime('%M%S')}"
            })
            
        elif path == "/api/sos/cancel":
            return self._send_json({"status": "SOS_CANCELLED", "message": "Emergency alert safely deactivated."})
            
        elif path == "/api/user/update":
            name = payload.get("name")
            blood_group = payload.get("blood_group")
            medical_notes = payload.get("medical_notes")
            
            conn = sqlite3.connect(DB_FILE)
            c = conn.cursor()
            c.execute("UPDATE users SET name = COALESCE(?, name), blood_group = COALESCE(?, blood_group), medical_notes = COALESCE(?, medical_notes) WHERE id = 1", 
                      (name, blood_group, medical_notes))
            conn.commit()
            conn.close()
            return self._send_json({"success": True})
            
        return self._send_json({"error": "Unknown POST route"}, 404)

    def do_DELETE(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        if path.startswith("/api/contacts/"):
            try:
                cid = int(path.split("/")[-1])
                conn = sqlite3.connect(DB_FILE)
                conn.cursor().execute("DELETE FROM contacts WHERE id = ?", (cid,))
                conn.commit()
                conn.close()
                return self._send_json({"success": True, "deleted_id": cid})
            except Exception as e:
                return self._send_json({"error": str(e)}, 400)
        return self._send_json({"error": "Unknown DELETE route"}, 404)

def run():
    init_db()
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), KaapuRequestHandler) as httpd:
        print(f"KAAPU Safety App server running at http://localhost:{PORT}")
        httpd.serve_forever()

if __name__ == "__main__":
    run()

