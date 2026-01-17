import z from 'zod'
import { BaseProperties, FeatureCollectionSchema, FeatureSchema, PointGeometry } from '../geojson.schema'

export const ViewPointSchema = FeatureSchema(PointGeometry).extend({
  properties: BaseProperties.extend({
    gallery: z.array(z.string())
  })
})
export type ViewPointType = z.TypeOf<typeof ViewPointSchema>

export const ViewpointsCollectionSchema = FeatureCollectionSchema(ViewPointSchema)
export type ViewpointsCollectionType = z.ZodType<typeof ViewpointsCollectionSchema>
