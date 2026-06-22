import { GetSiteListResType, GetSiteResType } from "@/schemas/site.schema";
import http from "../../utils/http";
import { AxiosResponse } from "axios";

class SiteService {
  endpoint: string;

  constructor() {
    this.endpoint = "/sites";
  }

  getSiteCollection(
    project_id: number,
  ): Promise<AxiosResponse<GetSiteListResType>> {
    return http.get(`${this.endpoint}/${project_id}`);
  }

  getSiteInformation(
    project_id: number,
    site_id: number,
  ): Promise<AxiosResponse<GetSiteResType>> {
    return http.get(`${this.endpoint}/information/${project_id}?id=${site_id}`);
  }
}

export default new SiteService();
