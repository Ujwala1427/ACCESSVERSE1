
import os
import math
import uuid
import sqlite3
import requests

from dotenv import load_dotenv

from flask import (
    Flask,
    request,
    jsonify,
    session,
    send_from_directory
)

from flask_cors import CORS

from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)

from werkzeug.utils import secure_filename


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

load_dotenv(os.path.join(BASE_DIR, ".env"))

app = Flask(__name__)

ORS_API_KEY = os.getenv("ORS_API_KEY")

app.secret_key = os.environ.get(
    "SECRET_KEY",
    "accessverse-development-secret-change-before-deployment"
)

CORS(
    app,
    origins=["http://localhost:5173"],
    supports_credentials=True
)

DATABASE = os.path.join(BASE_DIR, "accessverse.db")

UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}


# --------------------------------------------------
# DATABASE CONNECTION
# --------------------------------------------------

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def allowed_file(filename):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )


# --------------------------------------------------
# INITIALIZE DATABASE
# --------------------------------------------------

def initialize_database():

    conn = get_db()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    conn.execute("""
        CREATE TABLE IF NOT EXISTS barrier_reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            category TEXT NOT NULL,
            severity TEXT NOT NULL,
            description TEXT NOT NULL,
            location_name TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            photo_filename TEXT,
            status TEXT DEFAULT 'Pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)

    conn.commit()
    conn.close()

    print("Database initialized successfully!")


# --------------------------------------------------
# HOME
# --------------------------------------------------

@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "message": "ACCESSVERSE backend is running!",
        "status": "success"
    })


# --------------------------------------------------
# USER REGISTRATION
# --------------------------------------------------

@app.route("/api/register", methods=["POST"])
def register():

    data = request.get_json(silent=True) or {}

    full_name = data.get("full_name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not full_name or not email or not password:
        return jsonify({
            "error": "All fields are required"
        }), 400

    if "@" not in email:
        return jsonify({
            "error": "Enter a valid email address"
        }), 400

    if len(password) < 8:
        return jsonify({
            "error": "Password must contain at least 8 characters"
        }), 400

    hashed_password = generate_password_hash(password)

    conn = get_db()

    try:

        cursor = conn.execute(
            """
            INSERT INTO users (full_name, email, password)
            VALUES (?, ?, ?)
            """,
            (full_name, email, hashed_password)
        )

        conn.commit()

        session["user_id"] = cursor.lastrowid

        return jsonify({
            "message": "Account created successfully",
            "user": {
                "id": cursor.lastrowid,
                "full_name": full_name,
                "email": email
            }
        }), 201

    except sqlite3.IntegrityError:

        return jsonify({
            "error": "An account with this email already exists"
        }), 409

    finally:
        conn.close()


# --------------------------------------------------
# USER LOGIN
# --------------------------------------------------

@app.route("/api/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "error": "Email and password are required"
        }), 400

    conn = get_db()

    user = conn.execute(
        "SELECT * FROM users WHERE email = ?",
        (email,)
    ).fetchone()

    conn.close()

    if user is None or not check_password_hash(
        user["password"], password
    ):

        return jsonify({
            "error": "Invalid email or password"
        }), 401

    session["user_id"] = user["id"]

    return jsonify({
        "message": "Login successful",
        "user": {
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"]
        }
    }), 200


# --------------------------------------------------
# CURRENT LOGGED-IN USER
# --------------------------------------------------

@app.route("/api/me", methods=["GET"])
def current_user():

    user_id = session.get("user_id")

    if not user_id:
        return jsonify({
            "error": "Not logged in"
        }), 401

    conn = get_db()

    user = conn.execute(
        """
        SELECT id, full_name, email
        FROM users
        WHERE id = ?
        """,
        (user_id,)
    ).fetchone()

    conn.close()

    if user is None:

        session.clear()

        return jsonify({
            "error": "User not found"
        }), 404

    return jsonify({
        "user": dict(user)
    })


# --------------------------------------------------
# LOGOUT
# --------------------------------------------------

@app.route("/api/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "message": "Logged out successfully"
    })


# --------------------------------------------------
# SUBMIT BARRIER REPORT
# --------------------------------------------------

@app.route("/api/barriers", methods=["POST"])
def create_barrier_report():

    user_id = session.get("user_id")

    if not user_id:
        return jsonify({
            "error": "Please log in to submit a report"
        }), 401

    category = request.form.get("category", "").strip()
    severity = request.form.get("severity", "").strip()
    description = request.form.get("description", "").strip()
    location_name = request.form.get("location_name", "").strip()

    try:

        latitude = float(request.form.get("latitude", ""))
        longitude = float(request.form.get("longitude", ""))

    except (ValueError, TypeError):

        return jsonify({
            "error": "Valid map coordinates are required"
        }), 400

    if not category or not description or not location_name:

        return jsonify({
            "error": "Please complete all required fields"
        }), 400

    if severity not in ["Low", "Medium", "High"]:

        return jsonify({
            "error": "Invalid severity"
        }), 400

    if not (
        -90 <= latitude <= 90
        and -180 <= longitude <= 180
    ):

        return jsonify({
            "error": "Invalid coordinates"
        }), 400

    photo_filename = None

    photo = request.files.get("photo")

    if photo and photo.filename:

        if not allowed_file(photo.filename):

            return jsonify({
                "error": "Only PNG, JPG, JPEG and WEBP photos are allowed"
            }), 400

        extension = secure_filename(
            photo.filename
        ).rsplit(".", 1)[1].lower()

        photo_filename = f"{uuid.uuid4().hex}.{extension}"

        photo.save(
            os.path.join(UPLOAD_FOLDER, photo_filename)
        )

    conn = get_db()

    try:

        cursor = conn.execute(
            """
            INSERT INTO barrier_reports (
                user_id,
                category,
                severity,
                description,
                location_name,
                latitude,
                longitude,
                photo_filename
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                category,
                severity,
                description,
                location_name,
                latitude,
                longitude,
                photo_filename
            )
        )

        conn.commit()

        return jsonify({
            "message": "Barrier report submitted successfully",
            "report_id": cursor.lastrowid
        }), 201

    finally:
        conn.close()


# --------------------------------------------------
# GET BARRIER REPORTS
# --------------------------------------------------

@app.route("/api/barriers", methods=["GET"])
def get_barrier_reports():

    conn = get_db()

    reports = conn.execute("""
        SELECT
            b.id,
            b.category,
            b.severity,
            b.description,
            b.location_name,
            b.latitude,
            b.longitude,
            b.photo_filename,
            b.status,
            b.created_at,
            u.full_name AS reporter_name
        FROM barrier_reports b
        JOIN users u ON b.user_id = u.id
        ORDER BY b.created_at DESC
    """).fetchall()

    conn.close()

    result = []

    for report in reports:

        item = dict(report)

        item["photo_url"] = (
            f"/api/barriers/photos/{item['photo_filename']}"
            if item["photo_filename"]
            else None
        )

        result.append(item)

    return jsonify({
        "count": len(result),
        "reports": result
    })


# --------------------------------------------------
# SERVE BARRIER PHOTOS
# --------------------------------------------------

@app.route(
    "/api/barriers/photos/<filename>",
    methods=["GET"]
)
def get_barrier_photo(filename):

    return send_from_directory(
        UPLOAD_FOLDER,
        filename
    )


# --------------------------------------------------
# FILE UPLOAD ERROR
# --------------------------------------------------

@app.errorhandler(413)
def file_too_large(error):

    return jsonify({
        "error": "Photo is too large. Maximum upload size is 8 MB."
    }), 413


# --------------------------------------------------
# CREATE BARRIER AVOIDANCE POLYGON
# --------------------------------------------------

def create_barrier_polygon(
    latitude,
    longitude,
    radius_meters=20
):

    coordinates = []

    for angle in range(0, 361, 10):

        radians = math.radians(angle)

        lat_offset = (
            radius_meters / 111320
        ) * math.cos(radians)

        cos_lat = math.cos(math.radians(latitude))

        if abs(cos_lat) < 0.000001:
            cos_lat = 0.000001

        lon_offset = (
            radius_meters / (111320 * cos_lat)
        ) * math.sin(radians)

        coordinates.append([
            longitude + lon_offset,
            latitude + lat_offset
        ])

    return coordinates


# --------------------------------------------------
# CALCULATE ACCESSIBLE ROUTES
# --------------------------------------------------

@app.route("/api/routes", methods=["POST"])
def calculate_accessible_route():

    # Check API key
    if not ORS_API_KEY:

        return jsonify({
            "error": "OpenRouteService API key is missing. Check backend/.env"
        }), 500

    data = request.get_json(silent=True) or {}

    # Validate coordinates
    try:

        start_lat = float(data["start_lat"])
        start_lon = float(data["start_lon"])

        end_lat = float(data["end_lat"])
        end_lon = float(data["end_lon"])

    except (KeyError, TypeError, ValueError):

        return jsonify({
            "error": "Valid starting and destination coordinates are required"
        }), 400

    if not all([
        -90 <= start_lat <= 90,
        -90 <= end_lat <= 90,
        -180 <= start_lon <= 180,
        -180 <= end_lon <= 180
    ]):

        return jsonify({
            "error": "Invalid coordinates"
        }), 400

    # Routing profile
    profile = data.get("profile", "foot-walking")

    if profile not in ["foot-walking", "wheelchair"]:

        return jsonify({
            "error": "Unsupported route profile"
        }), 400

    # Retrieve unresolved barrier reports
    conn = get_db()

    reports = conn.execute("""
        SELECT latitude, longitude
        FROM barrier_reports
        WHERE status != 'Resolved'
    """).fetchall()

    conn.close()

    # Keep only reports reasonably close to the straight-line
    # journey corridor to avoid sending unrelated citywide barriers.
    lat_min = min(start_lat, end_lat) - 0.02
    lat_max = max(start_lat, end_lat) + 0.02

    lon_min = min(start_lon, end_lon) - 0.02
    lon_max = max(start_lon, end_lon) + 0.02

    nearby_reports = [
        report for report in reports
        if (
            lat_min <= float(report["latitude"]) <= lat_max
            and lon_min <= float(report["longitude"]) <= lon_max
        )
    ][:50]

    coordinates = [
        [start_lon, start_lat],
        [end_lon, end_lat]
    ]

    headers = {
        "Authorization": ORS_API_KEY,
        "Content-Type": "application/json"
    }

    base_url = (
        f"https://api.heigit.org/openrouteservice/v2/directions/{profile}/geojson"
    )

    provider_response = None

    try:

        # ------------------------------------------
        # 1. ORIGINAL ROUTE
        # ------------------------------------------

        original_payload = {
            "coordinates": coordinates
        }

        if profile == "wheelchair":

            original_payload["options"] = {
                "avoid_features": [
                    "steps",
                    "ferries"
                ]
            }

        provider_response = requests.post(
            base_url,
            json=original_payload,
            headers=headers,
            timeout=30
        )

        provider_response.raise_for_status()

        original_route = provider_response.json()

        # ------------------------------------------
        # 2. CREATE BARRIER POLYGONS
        # ------------------------------------------

        polygons = []

        for report in nearby_reports:

            latitude = float(report["latitude"])
            longitude = float(report["longitude"])

            if not (
                -90 <= latitude <= 90
                and -180 <= longitude <= 180
            ):
                continue

            polygons.append(
                create_barrier_polygon(
                    latitude,
                    longitude,
                    radius_meters=20
                )
            )

        # ------------------------------------------
        # 3. NO BARRIERS FOUND
        # ------------------------------------------

        if not polygons:

            return jsonify({
                "original_route": original_route,
                "alternative_route": None,
                "barrier_count": 0,
                "message": "No unresolved barriers near this journey."
            })

        # ------------------------------------------
        # 4. ALTERNATIVE ROUTE
        # ------------------------------------------

        avoidance_payload = {
            "coordinates": coordinates,
            "options": {
                "avoid_polygons": {
                    "type": "MultiPolygon",
                    "coordinates": [
                        [polygon] for polygon in polygons
                    ]
                }
            }
        }

        if profile == "wheelchair":

            avoidance_payload["options"]["avoid_features"] = [
                "steps",
                "ferries"
            ]

        provider_response = requests.post(
            base_url,
            json=avoidance_payload,
            headers=headers,
            timeout=30
        )

        provider_response.raise_for_status()

        alternative_route = provider_response.json()

        # ------------------------------------------
        # 5. RETURN BOTH ROUTES
        # ------------------------------------------

        return jsonify({
            "original_route": original_route,
            "alternative_route": alternative_route,
            "barrier_count": len(polygons),
            "message": "Routes calculated successfully."
        })

    # ----------------------------------------------
    # OPENROUTESERVICE HTTP ERRORS
    # ----------------------------------------------

    except requests.exceptions.HTTPError as error:

        print("\n========== ORS HTTP ERROR ==========")
        print(error)

        details = (
            provider_response.text
            if provider_response is not None
            else str(error)
        )

        print("ORS RESPONSE:", details)
        print("====================================\n")

        return jsonify({
            "error": "OpenRouteService rejected the route request.",
            "details": details
        }), 502

    # ----------------------------------------------
    # CONNECTION ERRORS
    # ----------------------------------------------

    except requests.exceptions.RequestException as error:

        print("\n========== ORS CONNECTION ERROR ==========")
        print(error)
        print("==========================================\n")

        return jsonify({
            "error": "Unable to connect to the routing service.",
            "details": str(error)
        }), 502

    # ----------------------------------------------
    # UNEXPECTED ERRORS
    # ----------------------------------------------

    except Exception as error:

        print("\n========== ROUTE SERVER ERROR ==========")
        print(error)
        print("========================================\n")

        return jsonify({
            "error": "An unexpected route calculation error occurred.",
            "details": str(error)
        }), 500


# --------------------------------------------------
# START SERVER
# --------------------------------------------------

if __name__ == "__main__":

    initialize_database()

    print("ACCESSVERSE backend starting...")
    print("ORS API key loaded:", bool(ORS_API_KEY))

    app.run(
        debug=True,
        port=5000
    )
