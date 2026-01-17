import { z } from "zod";

// Schema for Coordinates (for points, lines, and polygons)
export const Coordinates = z.tuple([
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
]);
export type CoordinatesType = z.infer<typeof Coordinates>;

export const PointGeometry = z.object({
  type: z.literal("Point"),
  coordinates: Coordinates,
});
export type PointFeatureType = z.infer<typeof PointGeometry>;

export const MultiPointGeometry = z.object({
  type: z.literal("MultiPoint"),
  coordinates: z.array(Coordinates),
});
export type MultiPointFeatureType = z.infer<typeof MultiPointGeometry>;

export const LineStringGeometry = z.object({
  type: z.literal("LineString"),
  coordinates: z.array(Coordinates),
});
export type LineStringFeatureType = z.infer<typeof LineStringGeometry>;

export const PolygonGeometry = z.object({
  type: z.literal("Polygon"),
  coordinates: z.array(z.array(Coordinates)),
});
export type PolygonFeatureType = z.infer<typeof PolygonGeometry>;

export const MultiPolygonGeometry = z.object({
  type: z.literal("MultiPolygon"),
  coordinates: z.array(z.array(z.array(Coordinates))),
});
export type MultiPolygonFeatureType = z.infer<typeof MultiPolygonGeometry>;

export const BaseProperties = z.object({
  id: z.number(),
});

// Schema for GeoJSON Feature (with optional properties)
export const FeatureSchema = <
  T extends
    | PointFeatureType
    | MultiPointFeatureType
    | LineStringFeatureType
    | PolygonFeatureType
    | MultiPolygonFeatureType
>(
  schema: z.ZodType<T>
) =>
  z.object({
    type: z.literal("Feature"),
    properties: BaseProperties,
    geometry: schema,
  });
export type FeatureType<
  T extends
    | PointFeatureType
    | MultiPointFeatureType
    | LineStringFeatureType
    | PolygonFeatureType
    | MultiPolygonFeatureType
> = z.infer<ReturnType<typeof FeatureSchema<T>>>;

export const FeatureCollectionSchema = <T>(schema: z.ZodType<T>) =>
  z.object({
    type: z.literal("FeatureCollection"),
    features: z.array(schema),
  });
export type FeatureCollectionType<
  T extends FeatureType<
    | PointFeatureType
    | MultiPointFeatureType
    | LineStringFeatureType
    | PolygonFeatureType
    | MultiPolygonFeatureType
  >
> = z.infer<ReturnType<typeof FeatureCollectionSchema<T>>>;

export const LngLatBoundsLike = z.tuple([Coordinates, Coordinates]);
export type LngLatBoundsLikeType = z.TypeOf<typeof LngLatBoundsLike>;
