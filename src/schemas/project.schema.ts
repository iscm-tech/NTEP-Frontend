import z from "zod";

export const ProjectSchema = z.object({
  id: z.number(),
  project_name: z.string(),
  slug: z.string(),
});
export type ProjectType = z.TypeOf<typeof ProjectSchema>;

export const GetProjectListResSchema = z.object({
  data: z.array(ProjectSchema),
  message: z.string(),
});
export type GetProjectListResType = z.TypeOf<typeof GetProjectListResSchema>;

export const CreateProjectBodySchema = z.object({
  project_name: z.string(),
});
export type CreateProjectBodyType = z.TypeOf<typeof CreateProjectBodySchema>;

export const UpdateProjectSchema = z.object({
  project_name: z.string().optional(),
  slug: z.string().optional(),
});
export type UpdateProjectType = z.TypeOf<typeof UpdateProjectSchema>;
