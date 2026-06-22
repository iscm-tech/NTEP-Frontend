import { AxiosResponse } from "axios";
import http from "../../../utils/http";
import { GetInterviewPointListResType } from "@/schemas/layers/interviewPoint.schema";

class InterviewPointService {
  endpoint: string;

  constructor() {
    this.endpoint = "/interviewPoints";
  }

  getAllInterviewPoints(
    scenario_id: number,
  ): Promise<AxiosResponse<GetInterviewPointListResType>> {
    return http.get(`${this.endpoint}/${scenario_id}`);
  }

  getInterviewPointInformation(scenario_id: number, landuse_id: number) {
    return http.get(
      `${this.endpoint}/information/${scenario_id}?id=${landuse_id}`,
    );
  }
}

export default new InterviewPointService();
