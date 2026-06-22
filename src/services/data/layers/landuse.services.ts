import { AxiosResponse } from "axios";
import http from "../../../utils/http";
import { GetLandusesListResType } from "@/schemas/layers/landuses.schema";

class LanduseService {
  endpoint: string;

  constructor() {
    this.endpoint = "/landuses";
  }

  getAllLanduse(
    scenario_id: number,
  ): Promise<AxiosResponse<GetLandusesListResType>> {
    return http.get(`${this.endpoint}/${scenario_id}`);
  }

  getLanduseInformation(scenario_id: number, landuse_id: number) {
    return http.get(
      `${this.endpoint}/information/${scenario_id}?id=${landuse_id}`,
    );
  }
}

export default new LanduseService();
