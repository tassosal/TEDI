import { useEffect, useMemo, useRef, useState } from "react";

const defaultCenter = { lat: 37.9838, lng: 23.7275 };
const tileSize = 256;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const latLngToPoint = (lat, lng, zoom) => {
  const scale = tileSize * (2 ** zoom);
  const sinLat = Math.sin((clamp(lat, -85.0511, 85.0511) * Math.PI) / 180);

  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale
  };
};

const pointToLatLng = (x, y, zoom) => {
  const scale = tileSize * (2 ** zoom);
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));

  return { lat, lng };
};

export default function MapPicker({ latitude, longitude, onChange }) {
  const mapRef = useRef(null);
  const dragRef = useRef(null);
  const [zoom, setZoom] = useState(13);
  const [mapSize, setMapSize] = useState({ width: 720, height: 330 });
  const [center, setCenter] = useState(() => ({
    lat: Number(latitude) || defaultCenter.lat,
    lng: Number(longitude) || defaultCenter.lng
  }));
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!mapRef.current) return undefined;

    const observer = new ResizeObserver(([entry]) => {
      setMapSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height
      });
    });

    observer.observe(mapRef.current);
    return () => observer.disconnect();
  }, []);

  const selectedPosition = useMemo(() => (
    Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude))
      ? { lat: Number(latitude), lng: Number(longitude) }
      : null
  ), [latitude, longitude]);

  const getLatLngFromClientPoint = (clientX, clientY) => {
    const rect = mapRef.current.getBoundingClientRect();
    const centerPoint = latLngToPoint(center.lat, center.lng, zoom);
    const topLeft = {
      x: centerPoint.x - mapSize.width / 2,
      y: centerPoint.y - mapSize.height / 2
    };

    return pointToLatLng(
      topLeft.x + clientX - rect.left,
      topLeft.y + clientY - rect.top,
      zoom
    );
  };

  const tiles = useMemo(() => {
    const centerPoint = latLngToPoint(center.lat, center.lng, zoom);
    const topLeft = {
      x: centerPoint.x - mapSize.width / 2,
      y: centerPoint.y - mapSize.height / 2
    };

    const startX = Math.floor(topLeft.x / tileSize);
    const endX = Math.floor((topLeft.x + mapSize.width) / tileSize);
    const startY = Math.floor(topLeft.y / tileSize);
    const endY = Math.floor((topLeft.y + mapSize.height) / tileSize);
    const maxTile = 2 ** zoom;
    const nextTiles = [];

    for (let x = startX; x <= endX; x += 1) {
      for (let y = startY; y <= endY; y += 1) {
        if (y < 0 || y >= maxTile) continue;

        const wrappedX = ((x % maxTile) + maxTile) % maxTile;
        nextTiles.push({
          key: `${zoom}-${x}-${y}`,
          src: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${y}.png`,
          left: x * tileSize - topLeft.x,
          top: y * tileSize - topLeft.y
        });
      }
    }

    return nextTiles;
  }, [center, mapSize, zoom]);

  const selectedMarker = useMemo(() => {
    if (!selectedPosition) return null;

    const centerPoint = latLngToPoint(center.lat, center.lng, zoom);
    const pinPoint = latLngToPoint(selectedPosition.lat, selectedPosition.lng, zoom);

    return {
      left: pinPoint.x - centerPoint.x + mapSize.width / 2,
      top: pinPoint.y - centerPoint.y + mapSize.height / 2
    };
  }, [center, mapSize, selectedPosition, zoom]);

  const selectLocation = (latLng) => {
    const cleanLatLng = {
      lat: Number(latLng.lat.toFixed(6)),
      lng: Number(latLng.lng.toFixed(6))
    };

    onChange(cleanLatLng);
    setCenter(cleanLatLng);
    setMessage("Event pin updated.");
  };

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      center,
      moved: false
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current) return;

    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;

    if (Math.abs(dx) + Math.abs(dy) > 4) {
      dragRef.current.moved = true;
    }

    const centerPoint = latLngToPoint(dragRef.current.center.lat, dragRef.current.center.lng, zoom);
    setCenter(pointToLatLng(centerPoint.x - dx, centerPoint.y - dy, zoom));
  };

  const handlePointerUp = (e) => {
    const wasDrag = dragRef.current?.moved;
    dragRef.current = null;

    if (!wasDrag) {
      selectLocation(getLatLngFromClientPoint(e.clientX, e.clientY));
    }
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setMessage("Geolocation is not available in this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        selectLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      },
      () => setMessage("Could not access your location.")
    );
  };

  const clearLocation = () => {
    onChange({ lat: "", lng: "" });
    setMessage("Event pin removed.");
  };

  return (
    <div className="map-picker">
      <div className="map-picker-toolbar">
        <div>
          <strong>{selectedPosition ? "Pinned location" : "No pin selected"}</strong>
          <span>
            {selectedPosition
              ? `${selectedPosition.lat.toFixed(6)}, ${selectedPosition.lng.toFixed(6)}`
              : "Click the map to place the event pin."}
          </span>
        </div>

        <div>
          <button className="button secondary" type="button" onClick={() => setZoom((value) => clamp(value + 1, 2, 18))}>+</button>
          <button className="button secondary" type="button" onClick={() => setZoom((value) => clamp(value - 1, 2, 18))}>-</button>
          <button className="button secondary" type="button" onClick={useCurrentLocation}>Use my location</button>
          {selectedPosition && (
            <button className="button secondary" type="button" onClick={clearLocation}>Clear pin</button>
          )}
        </div>
      </div>

      <div
        className="map-picker-canvas"
        ref={mapRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        {tiles.map((tile) => (
          <img
            alt=""
            draggable="false"
            key={tile.key}
            src={tile.src}
            style={{ left: tile.left, top: tile.top }}
          />
        ))}

        {selectedMarker && (
          <span className="map-pin" style={{ left: selectedMarker.left, top: selectedMarker.top }} />
        )}
      </div>

      {message && <p className="map-picker-message">{message}</p>}
    </div>
  );
}
