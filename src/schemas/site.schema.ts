import { z } from "zod";
import {
  BaseProperties,
  FeatureCollectionSchema,
  FeatureSchema,
  LngLatBoundsLike,
  PolygonGeometry,
} from "./geojson.schema";

export const SiteSchema = FeatureSchema(PolygonGeometry).extend({
  properties: BaseProperties.extend({
    site_name: z.string(),
    id_project: z.number(),
  }),
});
export type SiteType = z.TypeOf<typeof SiteSchema>;

export const SiteCollectionSchema = FeatureCollectionSchema(SiteSchema);
export type SiteCollectionType = z.TypeOf<typeof SiteCollectionSchema>;

export const CreateSiteBodySchema = z.object({
  site_name: z.string(),
  boundary: FeatureSchema(PolygonGeometry).omit({ properties: true }),
});
export type CreateSiteBodyType = z.TypeOf<typeof CreateSiteBodySchema>;

// HTTP Response
export const GetSiteListResSchema = z.object({
  data: z.object({
    sites: SiteCollectionSchema,
    bbox: LngLatBoundsLike,
  }),
  message: z.string(),
});
export type GetSiteListResType = z.TypeOf<typeof GetSiteListResSchema>;

export const GetSiteResSchema = z.object({
  data: z.object({
    site: SiteSchema,
    bbox: LngLatBoundsLike,
  }),
  message: z.string(),
});
export type GetSiteResType = z.TypeOf<typeof GetSiteResSchema>;
