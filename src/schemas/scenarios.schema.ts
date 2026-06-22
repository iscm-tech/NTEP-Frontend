import { z } from "zod";

export const ScenarioSchema = z.object({
  id: z.number(),
  id_user: z.number(),
  name: z.string(),
  created_date: z.date(),
  author: z.string(),
  id_site: z.number(),
});
export type ScenarioType = z.TypeOf<typeof ScenarioSchema>;

export const EditingScenarioBodySchema = z.object({
  id_user: z.number(),
  name: z.string(),
  created_date: z.date(),
  author: z.string(),
  id_site: z.number(),
});
export type EditingScenarioBodyType = z.TypeOf<
  typeof EditingScenarioBodySchema
>;

export const CreateScenarioBodySchema = z.object({
  name: z.string(),
  created_date: z.date().or(z.string().transform((val) => new Date(val))),
});
export type CreateScenarioBodyType = z.TypeOf<typeof CreateScenarioBodySchema>;

export const GetScenariosListResSchema = z.object({
  data: z.array(ScenarioSchema),
  message: z.string(),
});
export type GetScenariosListResType = z.TypeOf<
  typeof GetScenariosListResSchema
>;

export const GetScnenarioResSchema = z.object({
  data: ScenarioSchema,
  message: z.string(),
});
export type GetScnenarioResType = z.TypeOf<typeof GetScnenarioResSchema>;
