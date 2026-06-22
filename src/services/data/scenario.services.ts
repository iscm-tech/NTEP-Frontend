import {
  GetScenariosListResType,
  GetScnenarioResType,
} from "@/schemas/scenarios.schema";
import http from "@/utils/http";
import { AxiosResponse } from "axios";

class ScenarioServices {
  endpoint: string;

  constructor() {
    this.endpoint = "/scenarios";
  }

  getSiteScenariosList(
    site_id: number,
  ): Promise<AxiosResponse<GetScenariosListResType>> {
    return http.get(`${this.endpoint}/${site_id}`);
  }

  getBaseScenario(
    site_id: number,
  ): Promise<AxiosResponse<GetScnenarioResType>> {
    return http.get(`${this.endpoint}/base/${site_id}`);
  }

  getUserScenarioList(
    site_id: number,
    user_id: number,
  ): Promise<AxiosResponse<GetScenariosListResType>> {
    return http.get(`${this.endpoint}/${site_id}/${user_id}`);
  }
}

export default new ScenarioServices();
