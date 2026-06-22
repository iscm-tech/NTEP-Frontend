import { AxiosResponse } from "axios";
import http from "../../utils/http";
import { GetProjectListResType } from "@/schemas/project.schema";

class ProjectService {
  endpoint: string;

  constructor() {
    this.endpoint = "/projects";
  }

  getAllProjects(): Promise<AxiosResponse<GetProjectListResType>> {
    return http.get(this.endpoint);
  }

  getProjectInformation(project_slug: number) {
    return http.get(`${this.endpoint}/${project_slug}`);
  }
}

export default new ProjectService();
