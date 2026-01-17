import http from "../../../utils/http";

class BuildingService {
  endpoint: string;

  constructor() {
    this.endpoint = "/buildings";
  }

  getAllBuildings(scenario_id: number) {
    return http.get(`${this.endpoint}/${scenario_id}`);
  }

  getBuildingInformation(scenario_id: number, landuse_id: number) {
    return http.get(
      `${this.endpoint}/information/${scenario_id}?id=${landuse_id}`
    );
  }
}

export default new BuildingService();
