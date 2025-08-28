// src/apis/partner.ts
import axios from '@/config/axios';
import {
  CreatePartnerDto,
  UpdatePartnerDto,
  GetPartnerRequest,
} from '@/models/partner';

const base = '/api/partners';

export const partnerApi = {
  createPartner: (payload: CreatePartnerDto) => axios.post(`${base}`, payload),
  updatePartner: (id: string, payload: UpdatePartnerDto) => axios.put(`${base}/${id}`, payload),
  deletePartner: (id: string) => axios.delete(`${base}/${id}`),
  getPartnerById: (id: string) => axios.get(`${base}/${id}`),
  getPartners: (params: GetPartnerRequest) => axios.get(`${base}`, { params }),
};
