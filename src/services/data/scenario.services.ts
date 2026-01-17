import {
  GetScenariosListResType,
  GetScnenarioResType,
} from "@/schemas/scenarios.schema";
import http from "@/utils/http";

class ScenarioServices {
  endpoint: string;

  constructor() {
    this.endpoint = "/scenario";
  }

  getSiteScenariosList(site_id: number): Promise<GetScenariosListResType> {
    return http.get(`${this.endpoint}/${site_id}`);
  }

  getUserScenarioList(
    site_id: number,
    user_id: number
  ): Promise<GetScnenarioResType> {
    return http.get(`${this.endpoint}/${site_id}/${user_id}`);
  }
}

export default new ScenarioServices();
