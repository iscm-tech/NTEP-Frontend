import axios from "axios";

export default axios.create({
  baseURL: import.meta.env.VITE_API_ENDPOINT + "/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});
