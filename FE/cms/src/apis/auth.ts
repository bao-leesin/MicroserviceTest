// src/apis/userApi.ts
import axios from "@/config/axios";

const base = "/api/auth";

export const authApi = {
  login: (payload: any) => axios.post(base, payload),
};
