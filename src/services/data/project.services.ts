import http from "../../utils/http";

class ProjectService {
  endpoint: string;

  constructor() {
    this.endpoint = "/project";
  }

  getAllProject() {
    return http.get(this.endpoint);
  }

  getProjectInformation(project_slug: number) {
    return http.get(`${this.endpoint}/${project_slug}`);
  }
}

export default new ProjectService();
