import z from "zod";
import {
  BaseProperties,
  FeatureCollectionSchema,
  FeatureSchema,
  PointGeometry,
} from "../geojson.schema";

export const InterviewPointSchema = FeatureSchema(PointGeometry).extend({
  properties: BaseProperties.extend({
    gallery: z.array(z.string()).nullable().optional(),
  }),
});
export type InterviewPointType = z.TypeOf<typeof InterviewPointSchema>;

export const InterviewPointFeatureCollectionSchema =
  FeatureCollectionSchema(InterviewPointSchema);
export type InterviewPointFeatureCollectionType = z.ZodType<
  typeof InterviewPointFeatureCollectionSchema
>;

export const GetInterviewPointListResSchema = z.object({
  data: InterviewPointFeatureCollectionSchema,
  message: z.string(),
});
export type GetInterviewPointListResType = z.TypeOf<
  typeof GetInterviewPointListResSchema
>;

export const CreateInterviewPointBodySchema = FeatureSchema(
  PointGeometry,
).extend({
  properties: z.object({ gallery: z.array(z.string()).nullable().optional() }),
});
export type CreateInterviewPointBodyType = z.TypeOf<
  typeof CreateInterviewPointBodySchema
>;

export const CreateInterviewPointCollectionBodySchema = FeatureCollectionSchema(
  CreateInterviewPointBodySchema,
);
export type CreateInterviewPointCollectionBodyType = z.TypeOf<
  typeof CreateInterviewPointCollectionBodySchema
>;

export const UpdateInterviewPointBodySchema = z.object({
  properties: z.object({ gallery: z.array(z.string()).optional() }).optional(),
  geometry: FeatureSchema(PointGeometry).optional(),
});
export type UpdateInterviewPointBodyType = z.TypeOf<
  typeof UpdateInterviewPointBodySchema
>;
