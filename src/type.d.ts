declare global {
  interface HttpResponse {
    data: any;
    message: string;
  }
}

export {};
