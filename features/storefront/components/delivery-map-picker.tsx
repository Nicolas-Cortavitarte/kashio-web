"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useCallback, useEffect, useRef, useState } from "react";

interface DeliveryMapPickerProps {
  onSelectAddress: (address: string) => void;
}

interface NominatimAddress {
  road?: string;
  house_number?: string;
  neighbourhood?: string;
  suburb?: string;
  city_district?: string;
  district?: string;
  city?: string;
  town?: string;
  state?: string;
}

interface NominatimResult {
  lat?: string;
  lon?: string;
  display_name?: string;
  address?: NominatimAddress;
}

const LIMA_CENTER: [number, number] = [-12.0464, -77.0428];
const LIMA_VIEWBOX = "-77.20,-11.75,-76.80,-12.40";
const DEFAULT_ZOOM = 13;
const MAX_ZONE_LENGTH = 120;

const OSM_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION = "&copy; OpenStreetMap";

const PIN_ICON = L.divIcon({
  className: "",
  html: `<div style="position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;"><span style="position:absolute;inset:0;border-radius:9999px;background:rgba(200,75,49,0.22);"></span><span style="width:12px;height:12px;background:#c84b31;border:2px solid #ffffff;border-radius:9999px;box-shadow:0 2px 6px rgba(0,0,0,0.45);"></span></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function formatCompactAddress(result: NominatimResult): string {
  const addr = result.address;
  if (!addr) {
    return (result.display_name ?? "").slice(0, MAX_ZONE_LENGTH).trim();
  }

  const street = [addr.road, addr.house_number].filter(Boolean).join(" ").trim();
  const district =
    addr.city_district || addr.district || addr.suburb || addr.neighbourhood || "";
  const city = addr.city || addr.town || "Lima";

  const rawParts = [street, district, city].filter(Boolean);
  const seen = new Set<string>();
  const uniqueParts: string[] = [];
  for (const part of rawParts) {
    const key = part.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueParts.push(part.trim());
    }
  }

  const fallback = uniqueParts.join(", ") || result.display_name || "";
  return fallback.slice(0, MAX_ZONE_LENGTH).trim();
}

export function DeliveryMapPicker({ onSelectAddress }: DeliveryMapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onSelectRef = useRef(onSelectAddress);

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([]);
  const [statusText, setStatusText] = useState<string | null>(
    "Busca tu calle o arrastra el marcador. Si falta el número o interior, agrégalo arriba."
  );
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelectAddress;
  }, [onSelectAddress]);

  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    setIsLoading(true);
    setStatusText("Buscando dirección exacta...");
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&accept-language=es`
      );
      if (!response.ok) {
        throw new Error("reverse-failed");
      }
      const data = (await response.json()) as NominatimResult;
      const formatted = formatCompactAddress(data);
      if (formatted) {
        onSelectRef.current(formatted);
        setStatusText(
          `Punto marcado: ${formatted}. Puedes arrastrar el pin o completar número/referencia arriba.`
        );
      } else {
        setStatusText("Punto marcado. Puedes completar tu dirección arriba.");
      }
    } catch {
      setStatusText(
        "No pudimos leer la calle automáticamente. Escribe tu distrito y referencia arriba."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const moveMarker = useCallback(
    (lat: number, lng: number, shouldZoom = false) => {
      const map = mapRef.current;
      if (!map) return;

      if (!markerRef.current) {
        const marker = L.marker([lat, lng], {
          draggable: true,
          icon: PIN_ICON,
        }).addTo(map);
        marker.on("dragend", () => {
          const position = marker.getLatLng();
          void reverseGeocode(position.lat, position.lng);
        });
        markerRef.current = marker;
      } else {
        markerRef.current.setLatLng([lat, lng]);
      }

      if (shouldZoom) {
        map.setView([lat, lng], 17);
      }
    },
    [reverseGeocode]
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: LIMA_CENTER,
      zoom: DEFAULT_ZOOM,
      scrollWheelZoom: false,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);

    L.tileLayer(OSM_TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (event: L.LeafletMouseEvent) => {
      moveMarker(event.latlng.lat, event.latlng.lng);
      void reverseGeocode(event.latlng.lat, event.latlng.lng);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [moveMarker, reverseGeocode]);

  async function handleSearch() {
    const query = searchQuery.trim();
    if (!query || isLoading) return;

    setIsLoading(true);
    setSuggestions([]);
    setStatusText("Buscando coincidencias en Lima...");
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=pe&limit=5&viewbox=${LIMA_VIEWBOX}&bounded=1&accept-language=es&addressdetails=1&q=${encodeURIComponent(query)}`
      );
      if (!response.ok) {
        throw new Error("search-failed");
      }
      const results = (await response.json()) as NominatimResult[];
      const validResults = results.filter((item) => item.lat && item.lon);
      if (validResults.length === 0) {
        setStatusText(
          "No encontramos coincidencias exactas en Lima. Prueba solo con la calle o haz clic en el mapa."
        );
        return;
      }

      if (validResults.length === 1) {
        handleSelectSuggestion(validResults[0]);
        return;
      }

      setSuggestions(validResults);
      setStatusText("Elige la dirección correcta de la lista.");
    } catch {
      setStatusText(
        "No pudimos buscar en este momento. Marca el punto directamente en el mapa."
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSelectSuggestion(item: NominatimResult) {
    if (!item.lat || !item.lon) return;
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    moveMarker(lat, lng, true);
    setSuggestions([]);
    const formatted = formatCompactAddress(item);
    if (formatted) {
      onSelectRef.current(formatted);
      setStatusText(
        `Punto marcado: ${formatted}. Puedes arrastrar el pin o completar número/referencia arriba.`
      );
    }
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setStatusText("Tu navegador no permite obtener la ubicación actual.");
      return;
    }

    setIsLoading(true);
    setStatusText("Obteniendo tu ubicación...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        moveMarker(latitude, longitude, true);
        void reverseGeocode(latitude, longitude);
      },
      () => {
        setIsLoading(false);
        setStatusText(
          "No diste permiso de ubicación. Busca tu calle o marca un punto en el mapa."
        );
      },
      { timeout: 10000 }
    );
  }

  return (
    <div className="min-w-0 space-y-2.5 overflow-hidden border border-border bg-surface p-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex min-w-0 flex-1 gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void handleSearch();
              }
            }}
            placeholder="Buscar calle o distrito (ej. Av. Larco, Miraflores)"
            disabled={isLoading}
            className="h-9 min-w-0 flex-1 rounded-sm border border-border-strong bg-surface px-3 text-xs text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-foreground focus:ring-1 focus:ring-foreground disabled:opacity-60"
          />
          <button
            type="button"
            onClick={() => void handleSearch()}
            disabled={isLoading || !searchQuery.trim()}
            className="h-9 shrink-0 rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium text-foreground transition hover:border-foreground disabled:opacity-40"
          >
            Buscar
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={isLoading}
          className="h-9 shrink-0 rounded-sm border border-border-strong bg-surface-muted px-3 text-xs font-medium text-foreground transition hover:border-foreground disabled:opacity-40"
        >
          Usar mi ubicación
        </button>
      </div>

      {suggestions.length > 0 && (
        <ul
          aria-label="Resultados de direcciones en Lima"
          className="divide-y divide-border border border-border bg-surface"
        >
          {suggestions.map((item, index) => {
            const label = formatCompactAddress(item);
            return (
              <li key={`${item.lat}-${item.lon}-${index}`}>
                <button
                  type="button"
                  onClick={() => handleSelectSuggestion(item)}
                  className="w-full px-3 py-2 text-left transition hover:bg-surface-muted"
                >
                  <p className="truncate text-xs font-medium text-foreground">
                    {label}
                  </p>
                  {item.display_name && (
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {item.display_name}
                    </p>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div
        ref={containerRef}
        aria-label="Mapa interactivo para elegir dirección de entrega en Lima"
        className="relative z-0 h-60 w-full overflow-hidden border border-border"
      />

      {statusText && (
        <p className="text-[11px] leading-snug text-muted-foreground">
          {statusText}
        </p>
      )}
    </div>
  );
}
