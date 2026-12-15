
import { useEffect, useState } from "react";
import {
    MapPin,
    Navigation,
    LocateFixed,
    ArrowDownUp,
    Search,
    Accessibility,
} from "lucide-react";

import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    CircleMarker,
    GeoJSON,
    useMap,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./AccessiblePlaces.css";

import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Fix Leaflet marker icons in Vite
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
});

const DEFAULT_POSITION = [17.385, 78.4867];
const HYDERABAD_BBOX = "78.15,17.10,78.75,17.65";

// Automatically adjust map view
function MapController({
    pickupCoords,
    destinationCoords,
    currentLocation,
}) {
    const map = useMap();

    useEffect(() => {
        const locations = [
            pickupCoords,
            destinationCoords,
        ].filter(Boolean);

        if (locations.length === 2) {
            map.fitBounds(L.latLngBounds(locations), {
                padding: [60, 60],
                maxZoom: 15,
            });
        } else if (locations.length === 1) {
            map.flyTo(locations[0], 15);
        } else if (currentLocation) {
            map.flyTo(currentLocation, 15);
        }
    }, [pickupCoords, destinationCoords, currentLocation, map]);

    return null;
}

// Location autocomplete
function AutocompleteInput({
    placeholder,
    value,
    onChange,
    onSelect,
    icon,
    bias,
}) {
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchError, setSearchError] = useState("");

    useEffect(() => {
        if (value.trim().length < 3) {
            setSuggestions([]);
            setLoading(false);
            setSearchError("");
            return;
        }

        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                setLoading(true);
                setSearchError("");

                const params = new URLSearchParams({
                    q: value.trim(),
                    limit: "10",
                    lang: "en",
                    bbox: HYDERABAD_BBOX,
                    countrycode: "IN",
                });

                params.set(
                    "lat",
                    String(bias?.[0] ?? DEFAULT_POSITION[0])
                );

                params.set(
                    "lon",
                    String(bias?.[1] ?? DEFAULT_POSITION[1])
                );

                params.set("zoom", "13");

                const response = await fetch(
                    `https://photon.komoot.io/api/?${params.toString()}`,
                    { signal: controller.signal }
                );

                if (!response.ok) {
                    throw new Error("Location search failed");
                }

                const data = await response.json();

                setSuggestions(
                    (data.features || []).filter((feature) => {
                        const [longitude, latitude] =
                            feature.geometry.coordinates;

                        return (
                            longitude >= 78.15 &&
                            longitude <= 78.75 &&
                            latitude >= 17.10 &&
                            latitude <= 17.65
                        );
                    })
                );
            } catch (error) {
                if (error.name !== "AbortError") {
                    setSuggestions([]);
                    setSearchError(
                        "Unable to search locations. Try again."
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }, 500);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [value, bias]);

    const chooseSuggestion = (feature) => {
        const properties = feature.properties || {};
        const [longitude, latitude] = feature.geometry.coordinates;

        const address = [
            properties.name,
            properties.street,
            properties.locality,
            properties.suburb,
            properties.district,
            properties.city,
            properties.state,
            properties.country,
        ]
            .filter((item, index, array) =>
                item && array.indexOf(item) === index
            )
            .join(", ");

        onChange(address);
        onSelect([latitude, longitude]);
        setSuggestions([]);
        setSearchError("");
    };

    return (
        <div className="autocomplete-wrap">
            <div className="location-input-wrap">
                {icon}

                <input
                    value={value}
                    onChange={(event) => {
                        onChange(event.target.value);
                        onSelect(null);
                    }}
                    placeholder={placeholder}
                    autoComplete="off"
                />

                {loading && <span className="search-loader" />}
            </div>

            {suggestions.length > 0 && (
                <div className="suggestion-list">
                    {suggestions.map((feature, index) => {
                        const p = feature.properties || {};

                        const title =
                            p.name ||
                            p.street ||
                            p.locality ||
                            p.city ||
                            "Unnamed location";

                        const subtitle = [
                            p.locality,
                            p.suburb,
                            p.district,
                            p.city,
                            p.state,
                            p.country,
                        ]
                            .filter((item, i, array) =>
                                item && array.indexOf(item) === i
                            )
                            .filter((item) => item !== title)
                            .join(", ");

                        return (
                            <button
                                type="button"
                                className="suggestion-item"
                                key={`${title}-${index}`}
                                onClick={() => chooseSuggestion(feature)}
                            >
                                <MapPin size={17} />

                                <span>
                                    <strong>{title}</strong>
                                    <small>
                                        {subtitle || "Hyderabad, Telangana"}
                                    </small>
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}

            {searchError && (
                <p className="location-message">{searchError}</p>
            )}
        </div>
    );
}

export default function AccessiblePlaces() {
    const [pickup, setPickup] = useState("");
    const [destination, setDestination] = useState("");

    const [pickupCoords, setPickupCoords] = useState(null);
    const [destinationCoords, setDestinationCoords] = useState(null);
    const [currentLocation, setCurrentLocation] = useState(null);

    const [locationMessage, setLocationMessage] = useState("");

    // Barrier reports
    const [barriers, setBarriers] = useState([]);
    const [barrierError, setBarrierError] = useState("");

    // Route states
    const [originalRoute, setOriginalRoute] = useState(null);
    const [alternativeRoute, setAlternativeRoute] = useState(null);
    const [routeLoading, setRouteLoading] = useState(false);

    // Fetch reported barriers
    useEffect(() => {
        const fetchBarriers = async () => {
            try {
                const response = await fetch(
                    "http://localhost:5000/api/barriers",
                    { credentials: "include" }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || "Unable to load barriers");
                }

                const reports = Array.isArray(data)
                    ? data
                    : data.barriers || data.reports || [];

                setBarriers(reports);
                setBarrierError("");
            } catch (error) {
                console.error("Barrier loading error:", error);
                setBarrierError("Unable to load reported barriers.");
            }
        };

        fetchBarriers();
    }, []);

    // Track current location
    useEffect(() => {
        if (!navigator.geolocation) {
            setLocationMessage("GPS is not supported by your browser.");
            return;
        }

        const watchId = navigator.geolocation.watchPosition(
            (position) => {
                const coords = [
                    position.coords.latitude,
                    position.coords.longitude,
                ];

                setCurrentLocation(coords);
                setLocationMessage("Current location updated.");
            },
            (error) => {
                if (error.code === error.PERMISSION_DENIED) {
                    setLocationMessage(
                        "Please allow location permission to use GPS."
                    );
                } else {
                    setLocationMessage(
                        "Unable to detect location. Try the location button."
                    );
                }
            },
            {
                enableHighAccuracy: true,
                maximumAge: 5000,
                timeout: 20000,
            }
        );

        return () => navigator.geolocation.clearWatch(watchId);
    }, []);

    // Use current location as pickup
    const detectLocation = () => {
        if (!navigator.geolocation) {
            setLocationMessage("Your browser does not support GPS location.");
            return;
        }

        setLocationMessage("Detecting your current location...");

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const coords = [
                    position.coords.latitude,
                    position.coords.longitude,
                ];

                setCurrentLocation(coords);
                setPickupCoords(coords);
                setPickup("My current location");

                setOriginalRoute(null);
                setAlternativeRoute(null);

                setLocationMessage(
                    "Your current location has been selected!"
                );
            },
            () => {
                setLocationMessage(
                    "Unable to access your location. Please check GPS permission."
                );
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 5000,
            }
        );
    };

    // Swap locations
    const swapLocations = () => {
        setPickup(destination);
        setDestination(pickup);

        setPickupCoords(destinationCoords);
        setDestinationCoords(pickupCoords);

        setOriginalRoute(null);
        setAlternativeRoute(null);
        setLocationMessage("");
    };

    // Calculate accessible route using Flask backend
    const handleRouteSearch = async () => {
        if (!pickupCoords || !destinationCoords) {
            setLocationMessage(
                "Please select both pickup and destination from the suggestions."
            );
            return;
        }

        setRouteLoading(true);
        setLocationMessage("Finding an accessible route...");

        setOriginalRoute(null);
        setAlternativeRoute(null);

        try {
            const response = await fetch(
                "http://localhost:5000/api/routes",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    credentials: "include",
                    body: JSON.stringify({
                        start_lat: pickupCoords[0],
                        start_lon: pickupCoords[1],
                        end_lat: destinationCoords[0],
                        end_lon: destinationCoords[1],
                        profile: "foot-walking",
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Unable to calculate route."
                );
            }

            setOriginalRoute(
                data.original_route || null
            );

            setAlternativeRoute(
                data.alternative_route || null
            );

            if (data.alternative_route) {
                setLocationMessage(
                    `Routes found! ${data.barrier_count ?? barriers.length} reported barriers considered. Red shows the original route; green shows the alternative route.`
                );
            } else {
                setLocationMessage(
                    "Original route found. No alternative route was returned."
                );
            }
        } catch (error) {
            console.error("Route calculation error:", error);
            setLocationMessage(error.message);
        } finally {
            setRouteLoading(false);
        }
    };

    return (
        <div className="accessible-places">

            {/* Page heading */}
            <div className="places-heading">
                <div>
                    <span className="places-eyebrow">
                        EXPLORE YOUR CITY
                    </span>

                    <h1>Accessible Places</h1>

                    <p>
                        Find places and plan journeys with accessibility in mind.
                    </p>
                </div>

                <button
                    className="current-location-btn"
                    onClick={detectLocation}
                >
                    <LocateFixed size={18} />
                    Use my location
                </button>
            </div>

            <div className="places-workspace">

                {/* Journey planning panel */}
                <section className="places-panel">

                    <div className="panel-title">
                        <div className="panel-icon">
                            <Navigation size={20} />
                        </div>

                        <div>
                            <h2>Plan your journey</h2>
                            <p>Start typing to find a location.</p>
                        </div>
                    </div>

                    <div className="location-fields">

                        <AutocompleteInput
                            placeholder="Search pickup location..."
                            value={pickup}
                            onChange={setPickup}
                            onSelect={setPickupCoords}
                            bias={currentLocation}
                            icon={
                                <span className="location-dot pickup-dot" />
                            }
                        />

                        <button
                            className="swap-locations"
                            onClick={swapLocations}
                            title="Swap locations"
                        >
                            <ArrowDownUp size={17} />
                        </button>

                        <AutocompleteInput
                            placeholder="Search destination..."
                            value={destination}
                            onChange={setDestination}
                            onSelect={setDestinationCoords}
                            bias={currentLocation}
                            icon={
                                <MapPin
                                    size={18}
                                    className="destination-icon"
                                />
                            }
                        />

                    </div>

                    <button
                        className="find-route-btn"
                        onClick={handleRouteSearch}
                        disabled={routeLoading}
                    >
                        <Search size={18} />
                        {routeLoading
                            ? "Calculating route..."
                            : "Check accessible route"}
                    </button>

                    {locationMessage && (
                        <p className="location-message">
                            {locationMessage}
                        </p>
                    )}

                    <div className="accessibility-note">
                        <Accessibility size={22} />

                        <div>
                            <h3>Accessibility matters</h3>

                            <p>
                                Our goal is to help you identify accessible
                                places and understand possible barriers
                                along your journey.
                            </p>
                        </div>
                    </div>

                </section>

                {/* Map panel */}
                <section className="map-panel">

                    <div className="map-heading">
                        <div>
                            <h2>City map</h2>

                            <p>
                                Explore your surroundings · {barriers.length} reported barriers
                            </p>
                        </div>

                        <span className="map-status">
                            <span />
                            Interactive map
                        </span>
                    </div>

                    {barrierError && (
                        <p className="location-message">
                            {barrierError}
                        </p>
                    )}

                    <div className="map-container">

                        <MapContainer
                            center={DEFAULT_POSITION}
                            zoom={13}
                            scrollWheelZoom={true}
                            className="access-map"
                        >

                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />

                            <MapController
                                pickupCoords={pickupCoords}
                                destinationCoords={destinationCoords}
                                currentLocation={currentLocation}
                            />

                            {/* Original route in red */}
                            {originalRoute && (
                                <GeoJSON
                                    key="original-route"
                                    data={originalRoute}
                                    style={{
                                        color: "#ef4444",
                                        weight: 6,
                                        opacity: 0.9,
                                    }}
                                />
                            )}

                            {/* Alternative route in green */}
                            {alternativeRoute && (
                                <GeoJSON
                                    key="alternative-route"
                                    data={alternativeRoute}
                                    style={{
                                        color: "#16a34a",
                                        weight: 7,
                                        opacity: 1,
                                    }}
                                />
                            )}

                            {/* Current location */}
                            {currentLocation && (
                                <Marker position={currentLocation}>
                                    <Popup>Your current location</Popup>
                                </Marker>
                            )}

                            {/* Pickup marker */}
                            {pickupCoords && (
                                <Marker position={pickupCoords}>
                                    <Popup>Pickup location: {pickup}</Popup>
                                </Marker>
                            )}

                            {/* Destination marker */}
                            {destinationCoords && (
                                <Marker position={destinationCoords}>
                                    <Popup>Destination: {destination}</Popup>
                                </Marker>
                            )}

                            {/* Reported barriers */}
                            {barriers.map((barrier) => {
                                const latitude = Number(barrier.latitude);
                                const longitude = Number(barrier.longitude);

                                if (
                                    !Number.isFinite(latitude) ||
                                    !Number.isFinite(longitude)
                                ) {
                                    return null;
                                }

                                return (
                                    <CircleMarker
                                        key={barrier.id}
                                        center={[latitude, longitude]}
                                        radius={10}
                                        pathOptions={{
                                            color: "#ffffff",
                                            fillColor: "#ef4444",
                                            fillOpacity: 0.95,
                                            weight: 3,
                                        }}
                                    >
                                        <Popup>
                                            <div>
                                                <strong>Reported Barrier</strong>
                                                <p>{barrier.category}</p>
                                                <p>{barrier.description}</p>
                                                <p>Severity: {barrier.severity}</p>
                                                <p>Location: {barrier.location_name}</p>
                                            </div>
                                        </Popup>
                                    </CircleMarker>
                                );
                            })}

                        </MapContainer>

                    </div>

                    <div className="barrier-map-legend">
                        <span>
                            <span className="legend-dot legend-red" />
                            Original route / reported barrier
                        </span>

                        <span>
                            <span className="legend-dot legend-green" />
                            Alternative accessible route
                        </span>
                    </div>

                </section>

            </div>
        </div>
    );
}
