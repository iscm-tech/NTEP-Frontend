import z from "zod";
import {
  BaseProperties,
  FeatureCollectionSchema,
  FeatureSchema,
  MultiPolygonGeometry,
  PolygonGeometry,
} from "../geojson.schema";

export const BuildingSchema = FeatureSchema(
  MultiPolygonGeometry.or(PolygonGeometry),
).extend({
  properties: BaseProperties.extend({
    function: z.string(),
    height: z.number(),
  }),
});
export type BuidlingsType = z.TypeOf<typeof BuildingSchema>;

export const BuildingsCollectionSchema =
  FeatureCollectionSchema(BuildingSchema);
export type BuildingCollectionType = z.infer<typeof BuildingsCollectionSchema>;

export const GetBuildingListResSchema = z.object({
  data: BuildingsCollectionSchema,
  message: z.string(),
});
export type GetBuildingListResType = z.TypeOf<typeof GetBuildingListResSchema>;

export const CreateBuildingBodySchema = FeatureSchema(
  PolygonGeometry.or(MultiPolygonGeometry),
).extend({
  properties: z.object({
    function: z.string(),
    height: z.number().default(0),
  }),
});
export type CreateBuildingBodyType = z.TypeOf<typeof CreateBuildingBodySchema>;

export const CreateBuildingsCollectionBodySchema = FeatureCollectionSchema(
  CreateBuildingBodySchema,
);
export type CreateBuildingsCollectionBodyType = z.TypeOf<
  typeof CreateBuildingsCollectionBodySchema
>;

export const UpdateBuildingBodySchema = z.object({
  properties: z
    .object({
      function: z.string().optional(),
      height: z.number().optional(),
    })
    .optional(),
  geometry: FeatureSchema(PolygonGeometry.or(MultiPolygonGeometry)).optional(),
});
export type UpdateBuildingBodyType = z.TypeOf<typeof UpdateBuildingBodySchema>;
