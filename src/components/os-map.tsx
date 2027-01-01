"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { LatLngTuple, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";

export type OsMapRoute = {
  label: string;
  gpxUrl: string;
  color?: string;
};

export const elevenTorsRoutes: OsMapRoute[] = [
  { label: "Main route 2027", gpxUrl: "/gpx/MAINROUTE2027.gpx" },
  { label: "Mega route 2027", gpxUrl: "/gpx/MEGAROUTE2027.gpx" },
  { label: "Midi route 2027", gpxUrl: "/gpx/MIDIROUTE2027.gpx" },
  { label: "Mini route 2027", gpxUrl: "/gpx/MINIROUTE2027.gpx" },
];

type OsMapProps = {
  routes?: OsMapRoute[];
  title?: string;
  className?: string;
};

function parseGpx(source: string): LatLngTuple[][] {
  const document = new DOMParser().parseFromString(source, "application/xml");
  if (document.querySelector("parsererror") || document.documentElement.localName !== "gpx") {
    throw new Error("Invalid GPX file");
  }

  const segments = Array.from(document.getElementsByTagNameNS("*", "trkseg"));
  const paths = segments.length
    ? segments
    : Array.from(document.getElementsByTagNameNS("*", "rte"));
  const pointName = segments.length ? "trkpt" : "rtept";
  const coordinates = paths.map((path) =>
    Array.from(path.getElementsByTagNameNS("*", pointName)).map((point): LatLngTuple => {
      const latitude = point.getAttribute("lat");
      const longitude = point.getAttribute("lon");
      const lat = Number(latitude);
      const lon = Number(longitude);
      if (!latitude?.trim() || !longitude?.trim() || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        throw new Error("Invalid GPX coordinates");
      }
      return [lat, lon];
    }),
  ).filter((path) => path.length > 1);

  if (!coordinates.length) throw new Error("No route found in GPX file");
  return coordinates;
}

export function OsMap({
  routes = elevenTorsRoutes,
  title = "Explore the routes",
  className = "",
}: OsMapProps) {
  const [selectedUrl, setSelectedUrl] = useState("");
  const route = routes.find((item) => item.gpxUrl === selectedUrl) ?? routes[0];
  const selectId = useId();

  return (
    <section className={`min-w-0 ${className}`} aria-label={title}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <h2>{title}</h2>
        {routes.length > 1 ? (
          <div className="flex flex-col gap-1">
            <label htmlFor={selectId}>Choose your route</label>
            <select
              id={selectId}
              value={route?.gpxUrl ?? ""}
              onChange={(event) => setSelectedUrl(event.target.value)}
              className="rounded border border-current bg-white px-3 py-2 text-black"
            >
              {routes.map((item) => (
                <option key={item.gpxUrl} value={item.gpxUrl}>{item.label}</option>
              ))}
            </select>
          </div>
        ) : null}
      </div>
      {route ? (
        <RouteMap key={`${route.gpxUrl}:${route.color}`} route={route} />
      ) : (
        <p role="status">No routes are available yet.</p>
      )}
      {route ? (
        <p className="mt-3 text-sm">
          <a href={route.gpxUrl} download className="underline">Download {route.label} GPX</a>
          {" · "}For route planning only. Carry a map and compass and check conditions before walking.
        </p>
      ) : null}
    </section>
  );
}

function RouteMap({ route }: { route: OsMapRoute }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Loading route map…");
  const [tileError, setTileError] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const controller = new AbortController();
    let map: LeafletMap | undefined;
    let observer: ResizeObserver | undefined;

    async function load() {
      try {
        const [L, response] = await Promise.all([
          import("leaflet"),
          fetch(route.gpxUrl, { signal: controller.signal }),
        ]);
        if (!response.ok) throw new Error("Could not load GPX");
        const paths = parseGpx(await response.text());
        if (controller.signal.aborted) return;

        map = L.map(container, { scrollWheelZoom: false, minZoom: 7, maxZoom: 16 });
        L.tileLayer("/api/tiles/{z}/{x}/{y}", {
          minZoom: 7,
          maxZoom: 16,
          attribution: `Contains OS data © Crown copyright and database rights ${new Date().getFullYear()}`,
        }).on("tileerror", () => {
          if (!controller.signal.aborted) setTileError(true);
        }).addTo(map);

        const line = L.polyline(paths, { color: route.color ?? "#c52a32", weight: 4, opacity: 0.9 }).addTo(map);
        const bounds = line.getBounds();
        map.fitBounds(bounds, { padding: [24, 24], maxZoom: 15 });
        const start = paths[0][0];
        L.circleMarker(start, { radius: 7, color: "#fff", weight: 2, fillColor: "#205745", fillOpacity: 1 })
          .bindTooltip("Start").addTo(map);
        L.control.scale({ imperial: false }).addTo(map);
        observer = new ResizeObserver(() => map?.invalidateSize());
        observer.observe(container);
        setStatus("");
      } catch {
        if (controller.signal.aborted) return;
        observer?.disconnect();
        map?.remove();
        setStatus("The route map could not be loaded. You can still download the GPX file below.");
      }
    }

    void load();
    return () => {
      controller.abort();
      observer?.disconnect();
      map?.remove();
    };
  }, [route]);

  return (
    <>
      <div className="relative isolate overflow-hidden rounded-lg border border-black/15 bg-stone-100">
        <div ref={containerRef} className="h-[min(65vh,560px)] min-h-80 w-full" role="region" aria-label={`Interactive OS map: ${route.label}`} />
        {status ? (
          <div className="absolute inset-0 z-1000 flex items-center justify-center bg-stone-100/95 p-6 text-center" role="status">
            {status}
          </div>
        ) : null}
      </div>
      {tileError ? (
        <p role="status" className="mt-2 text-sm">Some OS map tiles could not be loaded. Check your connection or try again later.</p>
      ) : null}
    </>
  );
}
