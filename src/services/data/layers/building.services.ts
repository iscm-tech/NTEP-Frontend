import { AxiosResponse } from "axios";
import http from "../../../utils/http";
import { GetBuildingListResType } from "@/schemas/layers/buidlings.schema";

class BuildingService {
  endpoint: string;

  constructor() {
    this.endpoint = "/buildings";
  }

  getAllBuildings(
    scenario_id: number,
  ): Promise<AxiosResponse<GetBuildingListResType>> {
    return http.get(`${this.endpoint}/${scenario_id}`);
  }

  getBuildingInformation(scenario_id: number, building: number) {
    return http.get(
      `${this.endpoint}/information/${scenario_id}?id=${building}`,
    );
  }
}

export default new BuildingService();
