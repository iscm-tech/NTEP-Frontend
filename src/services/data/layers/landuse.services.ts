import http from "../../../utils/http";

class LanduseService {
  endpoint: string;

  constructor() {
    this.endpoint = "/landuses";
  }

  getAllLanduse(scenario_id: number) {
    return http.get(`${this.endpoint}/${scenario_id}`);
  }

  getLanduseInformation(scenario_id: number, landuse_id: number) {
    return http.get(
      `${this.endpoint}/information/${scenario_id}?id=${landuse_id}`
    );
  }
}

export default new LanduseService();
