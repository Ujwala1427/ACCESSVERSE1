
import { useEffect, useState } from "react";
import {
    Camera, MapPin, Navigation, AlertTriangle, Send,
    Accessibility, Search, LocateFixed
} from "lucide-react";
import {
    MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./BarrierReports.css";

import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow
});

const HYDERABAD_CENTER = [17.385, 78.4867];
const HYDERABAD_BBOX = "78.15,17.10,78.75,17.65";

function MapClickHandler({ onSelect }) {
    useMapEvents({
        click(event) {
            onSelect(event.latlng.lat, event.latlng.lng);
        }
    });
    return null;
}

function MapRecenter({ position }) {
    const map = useMap();

    useEffect(() => {
        if (position) {
            map.flyTo(position, 17, { duration: 1.2 });
        }
    }, [position, map]);

    return null;
}

function BarrierReports() {
    const [category, setCategory] = useState("");
    const [severity, setSeverity] = useState("Medium");
    const [description, setDescription] = useState("");
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [locationName, setLocationName] = useState("");
    const [mapPosition, setMapPosition] = useState(HYDERABAD_CENTER);
    const [search, setSearch] = useState("");
    const [suggestions, setSuggestions] = useState([]);
    const [searching, setSearching] = useState(false);
    const [photo, setPhoto] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitMessage, setSubmitMessage] = useState("");
    // Search for places within Hyderabad
    useEffect(() => {
        if (search.trim().length < 3) {
            setSuggestions([]);
            return;
        }

        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                setSearching(true);

                const params = new URLSearchParams({
                    q: search,
                    limit: "8",
                    lang: "en",
                    countrycode: "IN",
                    bbox: HYDERABAD_BBOX
                });

                const response = await fetch(
                    `https://photon.komoot.io/api/?${params}`,
                    { signal: controller.signal }
                );

                const data = await response.json();

                const results = (data.features || []).filter((place) => {
                    const [lng, lat] = place.geometry.coordinates;
                    return lng >= 78.15 && lng <= 78.75 &&
                        lat >= 17.10 && lat <= 17.65;
                });

                setSuggestions(results);
            } catch (error) {
                if (error.name !== "AbortError") {
                    setSuggestions([]);
                }
            } finally {
                setSearching(false);
            }
        }, 450);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [search]);

    const formatPlaceName = (properties) => {
        return [
            properties.name,
            properties.street,
            properties.suburb || properties.locality,
            properties.city || properties.district
        ].filter(Boolean).filter((value, index, array) =>
            array.indexOf(value) === index
        ).join(", ");
    };

    const selectLocation = (lat, lng, name = "Selected map location") => {
        setSelectedLocation({ lat, lng });
        setMapPosition([lat, lng]);
        setLocationName(name);
        setSearch("");
        setSuggestions([]);
    };

    const handleMapClick = async (lat, lng) => {
        selectLocation(lat, lng, "Finding location...");

        try {
            const response = await fetch(
                `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&lang=en`
            );
            const data = await response.json();
            const properties = data.features?.[0]?.properties;

            if (properties) {
                setLocationName(formatPlaceName(properties) || "Selected map location");
            } else {
                setLocationName("Selected map location");
            }
        } catch {
            setLocationName("Selected map location");
        }
    };

    const handleCurrentLocation = () => {
        if (!navigator.geolocation) {
            alert("Location is not supported by your browser.");
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                selectLocation(lat, lng, "My current location");

                try {
                    const response = await fetch(
                        `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&lang=en`
                    );
                    const data = await response.json();
                    const properties = data.features?.[0]?.properties;

                    if (properties) {
                        setLocationName(formatPlaceName(properties) || "My current location");
                    }
                } catch {
                    // Keep the GPS coordinates even if reverse lookup fails.
                }
            },
            () => alert("Unable to detect location. Please allow location access."),
            { enableHighAccuracy: true, timeout: 15000 }
        );
    };


    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!category || !selectedLocation || !description.trim()) {
            alert("Please select a barrier location on the map and fill in the required details.");
            return;
        }

        const formData = new FormData();

        formData.append("category", category);
        formData.append("severity", severity);
        formData.append("description", description);
        formData.append("location_name", locationName);
        formData.append("latitude", selectedLocation.lat);
        formData.append("longitude", selectedLocation.lng);

        if (photo) {
            formData.append("photo", photo);
        }

        try {
            setSubmitting(true);
            setSubmitMessage("");

            const response = await fetch("http://localhost:5000/api/barriers", {
                method: "POST",
                credentials: "include",
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to submit report");
            }

            setSubmitMessage("Barrier report submitted successfully!");

            setCategory("");
            setSeverity("Medium");
            setDescription("");
            setSelectedLocation(null);
            setLocationName("");
            setPhoto(null);

        } catch (error) {
            setSubmitMessage(error.message);
        } finally {
            setSubmitting(false);
        }
    };


    return (
        <div className="barrier-page">
            <div className="barrier-heading">
                <div>
                    <span className="barrier-eyebrow">
                        <Accessibility size={16} /> COMMUNITY ACCESSIBILITY
                    </span>
                    <h1>Report a Barrier</h1>
                    <p>
                        Mark the exact location of an obstacle and help others travel safely.
                    </p>
                </div>
            </div>

            <div className="barrier-layout">
                <form className="barrier-form" onSubmit={handleSubmit}>
                    <div className="form-section-title">
                        <AlertTriangle size={19} />
                        <h2>Barrier Information</h2>
                    </div>

                    <label>What type of barrier did you notice?</label>
                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        required
                    >
                        <option value="">Select barrier category</option>
                        <option value="Blocked Footpath">Blocked Footpath</option>
                        <option value="Missing Wheelchair Ramp">Missing Wheelchair Ramp</option>
                        <option value="Broken Wheelchair Ramp">Broken Wheelchair Ramp</option>
                        <option value="Stairs Without Lift">Stairs Without Lift</option>
                        <option value="Uneven Road or Pothole">Uneven Road or Pothole</option>
                        <option value="Unsafe Pedestrian Crossing">Unsafe Pedestrian Crossing</option>
                        <option value="Other">Other</option>
                    </select>

                    <label>Barrier severity</label>
                    <div className="severity-options">
                        {["Low", "Medium", "High"].map((item) => (
                            <button
                                key={item}
                                type="button"
                                className={`severity-option ${severity === item ? "selected" : ""} ${item.toLowerCase()}`}
                                onClick={() => setSeverity(item)}
                            >
                                {item}
                            </button>
                        ))}
                    </div>

                    <label>Describe the barrier</label>
                    <textarea
                        placeholder="Describe what is blocking or affecting the path..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={4}
                        required
                    />

                    <label>
                        <MapPin size={15} style={{ display: "inline", marginRight: 6 }} />
                        Select exact barrier location on the map
                    </label>

                    <div className="barrier-map-search">
                        <Search size={18} />
                        <input
                            type="text"
                            placeholder="Search Hyderabad places, roads, colonies..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        {searching && <span className="barrier-search-loading">Searching...</span>}

                        {suggestions.length > 0 && (
                            <div className="barrier-suggestions">
                                {suggestions.map((place, index) => {
                                    const [lng, lat] = place.geometry.coordinates;
                                    return (
                                        <button
                                            type="button"
                                            key={`${place.properties.osm_id || index}-${index}`}
                                            onClick={() =>
                                                selectLocation(lat, lng, formatPlaceName(place.properties))
                                            }
                                        >
                                            <MapPin size={16} />
                                            <span>
                                                <strong>{place.properties.name || "Unnamed place"}</strong>
                                                <small>{formatPlaceName(place.properties)}</small>
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="barrier-map-toolbar">
                        <span><MapPin size={15} /> Click anywhere on the map to place a pin</span>
                        <button type="button" onClick={handleCurrentLocation}>
                            <LocateFixed size={16} /> My location
                        </button>
                    </div>

                    <div className="barrier-map-container">
                        <MapContainer
                            center={HYDERABAD_CENTER}
                            zoom={13}
                            minZoom={11}
                            maxZoom={19}
                            maxBounds={[[17.10, 78.15], [17.65, 78.75]]}
                            maxBoundsViscosity={0.8}
                            scrollWheelZoom={true}
                            className="barrier-map"
                        >
                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />

                            <MapClickHandler onSelect={handleMapClick} />
                            {selectedLocation && (
                                <>
                                    <MapRecenter position={mapPosition} />
                                    <Marker position={[selectedLocation.lat, selectedLocation.lng]}>
                                        <Popup>
                                            <strong>Reported barrier location</strong>
                                            <br />
                                            {locationName}
                                        </Popup>
                                    </Marker>
                                </>
                            )}
                        </MapContainer>
                    </div>

                    <div className={`selected-location ${selectedLocation ? "has-location" : ""}`}>
                        <MapPin size={18} />
                        <div>
                            <strong>
                                {selectedLocation ? locationName : "No location selected yet"}
                            </strong>
                            {selectedLocation && (
                                <small>
                                    {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
                                </small>
                            )}
                            {!selectedLocation && (
                                <small>Search for a place or click directly on the map.</small>
                            )}
                        </div>
                    </div>

                    <label>Upload a photograph (optional)</label>
                    <label className="photo-upload">
                        <Camera size={24} />
                        <span>{photo ? photo.name : "Click to upload a barrier photo"}</span>
                        <input
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={(e) => setPhoto(e.target.files[0] || null)}
                        />
                    </label>

                    <button
                        type="submit"
                        className="submit-barrier-btn"
                        disabled={submitting}
                    >
                        <Send size={17} />
                        {submitting ? "Submitting..." : "Submit Barrier Report"}
                    </button>

                    {submitMessage && (
                        <p className="location-success">
                            {submitMessage}
                        </p>
                    )}
                </form>

                <div className="barrier-info-panel">
                    <div className="info-icon">
                        <Accessibility size={30} />
                    </div>
                    <h2>Your report can make someone's journey safer.</h2>
                    <p>
                        A reported barrier can help wheelchair users, senior citizens
                        and people with limited mobility avoid inaccessible roads.
                    </p>
                    <div className="info-divider" />
                    <div className="info-point">
                        <MapPin size={19} /><span>Exact barrier location on map</span>
                    </div>
                    <div className="info-point">
                        <Camera size={19} /><span>Photographic evidence</span>
                    </div>
                    <div className="info-point">
                        <AlertTriangle size={19} /><span>Barrier severity information</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default BarrierReports;
