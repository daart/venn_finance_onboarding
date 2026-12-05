import axios from 'axios';

import { API_BASE_URL, BASE_TIMEOUT } from './constants';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: BASE_TIMEOUT,
});
