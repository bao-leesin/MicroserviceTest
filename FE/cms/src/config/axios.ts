import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: false,
});

// Add JWT token to Authorization header if present
api.interceptors.request.use(async (config) => {
  try {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers = config.headers || {};
      config.headers["Authorization"] = `Bearer ${token}`;
    }
  } catch (error) {
    console.error("Error fetching token:", error);
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    // If the response has a 'data' property, unwrap it
    if (
      response.data &&
      typeof response.data === "object" &&
      "data" in response.data
    ) {
      return {
        ...response,
        data: response.data.data,
        definedStatus: response.data.status,
        message: response.data.message,
      };
    }
    return response;
  },
  (error) => {
    // Handle network errors and HTML responses
    if (error.response) {
      // Server responded with error status
      const responseData = error.response.data;

      // Check if response is HTML (error pages)
      if (typeof responseData === 'string' && responseData.includes('<!DOCTYPE')) {
        console.error('API returned HTML error page:', error.response.status, error.response.statusText);
        return Promise.reject(new Error('API server returned an error page. Please check server status.'));
      }

      // Handle JSON error responses
      if (responseData && typeof responseData === 'object') {
        return Promise.reject({
          ...error,
          response: {
            ...error.response,
            data: responseData
          }
        });
      }
    } else if (error.request) {
      // Network error or no response
      console.error('Network error or no response from server:', error.message);
      return Promise.reject(new Error('Network error. Please check your internet connection and API server status.'));
    }

    return Promise.reject(error);
  }
);

export default api;
