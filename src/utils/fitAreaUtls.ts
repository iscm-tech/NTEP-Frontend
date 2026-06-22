import {
  FeatureType,
  MultiPolygonFeatureType,
  PolygonFeatureType,
} from "@/schemas/geojson.schema";
import * as turf from "@turf/turf";
import { MapRef } from "react-map-gl";

export function fitAreaUtls(
  boundaryBbox: [[number, number], [number, number]],
  mapRef: MapRef,
  opts = {
    padding: { top: 60, bottom: 60, left: 60, right: 60 },
    duration: 500,
  },
) {
  mapRef.fitBounds(boundaryBbox, opts);
}
