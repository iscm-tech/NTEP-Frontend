import { z } from "zod";
import {
  BaseProperties,
  FeatureCollectionSchema,
  FeatureSchema,
  MultiPolygonGeometry,
  PolygonGeometry,
} from "../geojson.schema";

export const LanduseSchema = FeatureSchema(
  PolygonGeometry.or(MultiPolygonGeometry),
).extend({
  properties: BaseProperties.extend({
    function: z.string(),
  }),
});
export type LanduseType = z.TypeOf<typeof LanduseSchema>;

export const LandusesFeatureCollectionSchema =
  FeatureCollectionSchema(LanduseSchema);
export type LandusesFeatureCollectionType = z.TypeOf<
  typeof LandusesFeatureCollectionSchema
>;

export const GetLandusesListResSchema = z.object({
  data: LandusesFeatureCollectionSchema,
  message: z.string(),
});
export type GetLandusesListResType = z.TypeOf<typeof GetLandusesListResSchema>;

export const CreateLanduseBodySchema = FeatureSchema(
  PolygonGeometry.or(MultiPolygonGeometry),
).extend({
  properties: z.object({
    function: z.string(),
  }),
});
export type CreateLanduseBodyType = z.TypeOf<typeof CreateLanduseBodySchema>;

export const CreateLanduseCollectionBodySchema = FeatureCollectionSchema(
  CreateLanduseBodySchema,
);
export type CreateLanduseCollectionBodyType = z.TypeOf<
  typeof CreateLanduseCollectionBodySchema
>;

export const UpdateLanduseBodySchema = z.object({
  properties: z
    .object({
      landuse: z.string().optional(),
    })
    .optional(),
  geometry: FeatureSchema(PolygonGeometry.or(MultiPolygonGeometry)).optional(),
});
export type UpdateLanduseBodyType = z.TypeOf<typeof UpdateLanduseBodySchema>;
