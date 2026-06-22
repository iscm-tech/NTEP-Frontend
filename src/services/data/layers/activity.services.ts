import { AxiosResponse } from "axios";
import http from "../../../utils/http";
import { GetActivitiesListResType } from "@/schemas/layers/activityPoint.schema";

class ActivityPointService {
  endpoint: string;

  constructor() {
    this.endpoint = "/activityPoints";
  }

  getAllActivityPoints(
    scenario_id: number,
  ): Promise<AxiosResponse<GetActivitiesListResType>> {
    return http.get(`${this.endpoint}/${scenario_id}`);
  }

  getActivityPointInformation(scenario_id: number, landuse_id: number) {
    return http.get(
      `${this.endpoint}/information/${scenario_id}?id=${landuse_id}`,
    );
  }
}

export default new ActivityPointService();
