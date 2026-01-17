import http from "../../../utils/http";

class InterviewPointService {
  endpoint: string;

  constructor() {
    this.endpoint = "/interviewPoint";
  }

  getAllInterviewPoints(scenario_id: number) {
    return http.get(`${this.endpoint}/${scenario_id}`);
  }

  getInterviewPointInformation(scenario_id: number, landuse_id: number) {
    return http.get(
      `${this.endpoint}/information/${scenario_id}?id=${landuse_id}`
    );
  }
}

export default new InterviewPointService();
