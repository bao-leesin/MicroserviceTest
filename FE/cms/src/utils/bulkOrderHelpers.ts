/**
 * Bulk Order Status Update Helper
 * 
 * This file contains the utility function for bulk updating order statuses
 * to match the backend API format: List<UpdateOrderStatusDto>
 */

import { orderApi } from '@/apis/order';
import { UpdateMultipleOrderStatusDto, Order } from '@/models/order';
import { OrderStatus } from '@/common/constants';
import { handleSimpleApiCall } from '@/utils/apiHelpers';

/**
 * Updates the status of multiple orders
 * @param orders - Array of order objects to update
 * @param newStatus - The new status to set for all orders
 * @param onSuccess - Callback function to execute on successful update
 */
export const bulkUpdateOrderStatus = async (
  orders: Order[],
  newStatus: OrderStatus,
  onSuccess?: () => void
) => {
  if (orders.length === 0) {
    throw new Error('No orders selected for bulk update');
  }

  // Convert to the format expected by backend: UpdateMultipleOrderStatusDto
  const payload: UpdateMultipleOrderStatusDto = {
    orderIds: orders.map(order => order.id),
    status: newStatus
  };

  await handleSimpleApiCall(
    () => orderApi.updateMultipleOrderStatus(payload),
    `Cập nhật trạng thái ${orders.length} đơn hàng thành công!`,
    onSuccess
  );
};

/**
 * Example usage in a component:
 * 
 * const handleBulkStatusUpdate = async () => {
 *   try {
 *     await bulkUpdateOrderStatus(
 *       selectedOrders, // Array of Order objects
 *       OrderStatus.Processing,
 *       () => {
 *         setReload(r => !r);
 *         setSelectedOrders([]);
 *       }
 *     );
 *   } catch (error) {
 *     console.error('Bulk update failed:', error);
 *   }
 * };
 */
