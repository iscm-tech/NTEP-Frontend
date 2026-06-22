import z from "zod";
import {
  BaseProperties,
  FeatureCollectionSchema,
  FeatureSchema,
  PointGeometry,
} from "../geojson.schema";

export const ActivityPointSchema = FeatureSchema(PointGeometry).extend({
  properties: BaseProperties.extend({
    activity: z.string(),
    time: z.number(),
    informal: z.boolean(),
  }),
});
export type ActivitiesType = z.TypeOf<typeof ActivityPointSchema>;

export const ActivitiesPointCollectionSchema =
  FeatureCollectionSchema(ActivityPointSchema);
export type ActivitiesPointCollectionType = z.infer<
  typeof ActivitiesPointCollectionSchema
>;

export const GetActivitiesListResSchema = z.object({
  data: ActivitiesPointCollectionSchema,
  message: z.string(),
});
export type GetActivitiesListResType = z.TypeOf<
  typeof GetActivitiesListResSchema
>;

export const CreateActivityPointBodySchema = FeatureSchema(
  PointGeometry,
).extend({
  properties: z.object({
    activity: z.string(),
    time: z.number(),
    informal: z.boolean(),
  }),
});
export type CreateActivityPointBodyType = z.TypeOf<
  typeof CreateActivityPointBodySchema
>;

export const CreateActivityCollectionBodySchema = FeatureCollectionSchema(
  CreateActivityPointBodySchema,
);
export type CreateActivityCollectionBodyType = z.TypeOf<
  typeof CreateActivityCollectionBodySchema
>;

export const UpdateActivityBodySchema = z.object({
  properties: z
    .object({
      acitivity: z.string().optional(),
      time: z.number().optional(),
      informal: z.boolean().optional(),
    })
    .optional(),
  geometry: FeatureSchema(PointGeometry),
});
export type UpdateActivityBodyType = z.TypeOf<typeof UpdateActivityBodySchema>;
