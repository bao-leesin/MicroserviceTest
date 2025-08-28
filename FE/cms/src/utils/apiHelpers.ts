import { notification } from 'antd';

// Calculate notification duration based on message length
export const calculateNotificationDuration = (message: string): number => {
  return Math.min(Math.max(message.length / 10, 3), 10);
};

// Common success notification helper
export const showSuccessNotification = (message: string) => {
  notification.success({
    message: "Thành công",
    description: message,
    placement: "topRight",
    duration: calculateNotificationDuration(message),
    style: {
      backgroundColor: '#f6ffed',
      border: '1px solid #b7eb8f',
      borderRadius: '8px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    },
  });
};

// Simple API call helper that only shows success notifications
export const handleSimpleApiCall = async (
  apiCall: () => Promise<unknown>,
  successMessage: string,
  onSuccess?: () => void
) => {
  try {
    const response = await apiCall();
    const apiResponse = response as { definedStatus?: number; message?: string };
    
    if (apiResponse.definedStatus === 1) {
      showSuccessNotification(apiResponse.message || successMessage);
      if (onSuccess) onSuccess();
    } else {
      notification.error({
        message: "Lỗi",
        description: apiResponse.message || 'Thao tác thất bại!',
        placement: "topRight",
        duration: 5,
      });
    }
  } catch {
    notification.error({
      message: "Lỗi",
      description: 'Lỗi kết nối hoặc API không khả dụng.',
      placement: "topRight",
      duration: 5,
    });
  }
};

// Common API response handler for form submissions
export const handleApiResponse = (
  response: unknown,
  successMessage: string,
  errorMessage: string,
  onSuccess?: () => void,
  onError?: (error: string) => void
) => {
  const apiResponse = response as unknown as { definedStatus: number; message: string; data: unknown };
  
  if (apiResponse.definedStatus === 1) {
    const message = apiResponse.message || successMessage;
    showSuccessNotification(message);
    if (onSuccess) onSuccess();
  } else {
    const error = apiResponse.message || errorMessage;
    if (onError) onError(error);
  }
};
