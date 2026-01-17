import http from "../../../utils/http";

class ActivityPointService {
  endpoint: string;

  constructor() {
    this.endpoint = "/activityPoint";
  }

  getAllActivityPoints(scenario_id: number) {
    return http.get(`${this.endpoint}/${scenario_id}`);
  }

  getActivityPointInformation(scenario_id: number, landuse_id: number) {
    return http.get(
      `${this.endpoint}/information/${scenario_id}?id=${landuse_id}`
    );
  }
}

export default new ActivityPointService();
