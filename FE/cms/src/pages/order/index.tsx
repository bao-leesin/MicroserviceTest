import { orderApi } from '@/apis/order';
import { userApi } from '@/apis/user';
import { productApi } from '@/apis/product';
import { Form } from '@/components/Form';
import { Filter } from '@/components';
import { Table } from '@/components/Table';
import ProductsModal from './ProductsModal';
import { OrderResultDto, CreateOrderDto, UpdateOrderProductsDto, GetOrderRequest } from '@/models/order';
import { ProductResultDto } from '@/models/product';
import { UserResultDto } from '@/models/user';
import { Button, Modal, Select, Tag, notification, Spin, Descriptions } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';
import { OrderStatus, ProductType } from '@/common/constants';
import { SelectOption } from '@/common/interface';
import { orderFieldLabels } from '@/locales/vi';
import { handleSimpleApiCall, handleApiResponse } from '@/utils/apiHelpers';
import { formatDateTime } from '@/utils/module/converter';
import { convertEnumToOptions } from '@/utils/enumHelpers';
import { getCommonFilterConfigs, enhanceFiltersWithOptions } from '@/utils/filterHelpers';

// Base schema for order form
const orderCreateSchema = z.object({
  id: z.string().min(1, "Mã người dùng là bắt buộc"),
  products: z.array(z.string()).min(1, "Chọn ít nhất 1 sản phẩm"),
});


// Fixing getStatusColor function
const getStatusColor = (status: OrderStatus) => {
  switch (status) {
    case OrderStatus.Pending:
      return "orange";
    case OrderStatus.Processing:
      return "blue";
    case OrderStatus.Cancelled:
      return "red";
    case OrderStatus.Finished:
      return "green";
    case OrderStatus.Failed:
      return "red";
    default:
      return "default";
  }
};

export default function OrderPage() {
  const [open, setOpen] = useState(false);
  const [reload, setReload] = useState(false);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [filters, setFilters] = useState<Partial<GetOrderRequest>>({});
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailOrder, setDetailOrder] = useState<OrderResultDto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  
  // Modal states
  const [productsModalOpen, setProductsModalOpen] = useState(false);
  const [selectedOrderForProducts, setSelectedOrderForProducts] = useState<OrderResultDto | null>(null);
  
  // Options for form fields
  const [userOptions, setUserOptions] = useState<SelectOption[]>([]);
  const [productOptions, setProductOptions] = useState<SelectOption[]>([]);

  // Order status options - use enum helper
  const statusOptions: SelectOption[] = convertEnumToOptions(OrderStatus);

  // Common field options
  const getFieldOptions = (isCreate: boolean): { [fieldName: string]: SelectOption[] } => {
    const baseOptions = {
      products: productOptions,
    };
    
    if (isCreate) {
      return {
        ...baseOptions,
        id: userOptions,
      };
    }
    
    return baseOptions;
  };

  // Modal management
  const closeModal = () => {
    setOpen(false);
    setFormError(undefined);
  };

  const openCreateModal = () => {
    setFormError(undefined);
    setOpen(true);
  };

  // Detail modal handlers
  const handleRowClick = async (order: OrderResultDto) => {
    setDetailLoading(true);
    setDetailOpen(true);
    
    try {
      const response = await orderApi.getOrderById(order.id.toString());
      
      // Handle response structure
      let detailData: OrderResultDto;
      
      if (response.data) {
        // Check if response has nested structure
        if (response.data.data) {
          detailData = response.data.data as OrderResultDto;
        } else {
          detailData = response.data as OrderResultDto;
        }
        setDetailOrder(detailData);
      } else {
        throw new Error('No data received');
      }
    } catch (error) {
      console.error('Failed to fetch order detail:', error);
      notification.error({
        message: "Lỗi",
        description: "Không thể tải chi tiết đơn hàng. Vui lòng thử lại.",
        placement: "topRight",
        duration: 3,
      });
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetailModal = () => {
    setDetailOpen(false);
    setDetailOrder(null);
  };

  const closeProductsModal = () => {
    setProductsModalOpen(false);
    setSelectedOrderForProducts(null);
  };

  // Helper to generate form default values
  const getDefaultValues = (order: OrderResultDto | null) => {
    if (order) {
      // For edit (products only)
      return {
        products: (order.products || []).map((product) => product.id),
      };
    }
    // For create
    return {
      id: "",
      products: [],
    };
  };

  // Load options for form dropdowns
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        // Fetch users
        const usersRes = await userApi.getUsers({ page: 1, pageSize: 1000 });
        if (usersRes.data && usersRes.data.items) {
          setUserOptions(
            usersRes.data.items.map((user: UserResultDto) => ({
              label: `${user.name} (${user.email})`,
              value: user.id,
            }))
          );
        }

        // Fetch products
        const productsRes = await productApi.searchProducts({ page: 1, pageSize: 1000 });
        if (productsRes.data && productsRes.data.items) {
          const mappedProducts = productsRes.data.items.map((product: ProductResultDto) => ({
            label: `${product.name} - ${product.price}`,
            value: product.id,
          }));
          setProductOptions(mappedProducts);
        } else {
          console.warn('Products API returned no items or unexpected structure:', productsRes);
        }
      } catch (error) {
        console.error('Failed to fetch options:', error);
        notification.error({
          message: "Lỗi kết nối",
          description: "Không thể tải danh sách người dùng và sản phẩm. Vui lòng thử lại.",
          placement: "topRight",
          duration: 5,
        });
      }
    };

    fetchOptions();
  }, []);

  // Handle form submissions
  const handleSubmit = async (values: Record<string, unknown>) => {
    try {
      setFormError(undefined);
      
      // Create order
      const createPayload: CreateOrderDto = {
        id: values.id as string,
        products: values.products as string[],
      };
      const createResponse = await orderApi.createOrder(createPayload);
      handleApiResponse(
        createResponse,
        "Tạo đơn hàng thành công!",
        "Tạo đơn hàng thất bại!",
        () => {
          setReload((r) => !r);
          closeModal();
        },
        (error) => setFormError(error)
      );
    } catch (error: unknown) {
      let errorMessage = "Lưu đơn hàng thất bại!";
      
      try {
        const err = error as Record<string, unknown>;
        const responseData = err?.response as Record<string, unknown>;
        errorMessage = responseData?.message as string || errorMessage;
      } catch {
        // Use default message if extraction fails
      }
      
      setFormError(errorMessage);
      console.error("Failed to save order:", error);
    }
  };

  const handleProductsSubmit = async (values: Record<string, unknown>) => {
    if (!selectedOrderForProducts) return;
    
    try {
      const updatePayload: UpdateOrderProductsDto = {
        id: selectedOrderForProducts.id,
        id: selectedOrderForProducts.id,
        products: values.products as string[],
      };
      const updateResponse = await orderApi.updateOrderProducts(selectedOrderForProducts.id, updatePayload);
      handleApiResponse(
        updateResponse,
        "Cập nhật sản phẩm thành công!",
        "Cập nhật sản phẩm thất bại!",
        () => {
          setReload((r) => !r);
          closeProductsModal();
        },
        (error) => console.error("Failed to update products:", error)
      );
    } catch (error) {
      console.error("Failed to update order products:", error);
    }
  };

  // Handle status updates
  const handleStatusUpdate = async (order: OrderResultDto, newStatus: OrderStatus) => {
    await handleSimpleApiCall(
      () => orderApi.updateOrderStatus(order.id, { id: order.id, status: newStatus }),
      "Cập nhật trạng thái thành công!",
      () => setReload((r) => !r)
    );
  };

  // Table columns definition
  const columns: ColumnsType<OrderResultDto> = [
    { title: orderFieldLabels.id, dataIndex: 'id', width: 120 },
    { title: orderFieldLabels.id, dataIndex: 'userId', width: 120 },
    {
      title: orderFieldLabels.products,
      dataIndex: 'products',
      width: 180,
      render: (_: unknown, record: OrderResultDto) => {
        const products = record.products;
        return (
          <div>
            <span style={{ marginRight: 8 }}>
              {Array.isArray(products) && products.length > 0 ? (
                `${products.length} sản phẩm`
              ) : (
                <span style={{ color: '#aaa' }}>Không có</span>
              )}
            </span>
            <Button 
              size="small" 
              type="link" 
              onClick={(e) => {
                e.stopPropagation();
                setSelectedOrderForProducts(record);
                setProductsModalOpen(true);
              }}
              style={{ padding: 0 }}
            >
              Quản lý
            </Button>
          </div>
        );
      },
    },
    {
      title: orderFieldLabels.status,
      dataIndex: 'status',
      width: 150,
      render: (_: unknown, record: OrderResultDto) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Select
            size="small"
            bordered={false}
            style={{ width: 130 }}
            value={record.status}
            onChange={(newStatus) => handleStatusUpdate(record, newStatus)}
            options={statusOptions.map(opt => ({ 
              ...opt, 
              value: opt.value as number, // Values are already numbers
              label: <Tag color={getStatusColor(opt.value as OrderStatus)}>{opt.label}</Tag>
            }))}
          />
        </div>
      ),
    },
    { 
      title: orderFieldLabels.createdDate, 
      dataIndex: 'createdDate',
      width: 150,
      render: (createdDate: string) => formatDateTime(createdDate)
    },
  ];

  // Fetch data for order table
  const fetchOrderTableData = useCallback(
    async ({ page, pageSize }: { page: number; pageSize: number }) => {
      try {
        const res = await orderApi.searchOrders({ 
          page, 
          pageSize,
          ...filters
        });
        const response = res.data as unknown;
        
        const directResponse = response as { items: OrderResultDto[]; totalItems?: number; total?: number };
        
        if (directResponse?.items) {
          const total = directResponse.totalItems || directResponse.total || 0;
          return { data: directResponse.items, total };
        }
        
        console.warn("Unexpected API response structure:", response);
        return { data: [], total: 0 };
      } catch (error) {
        console.error("Failed to fetch order data:", error);
        
        if (error instanceof SyntaxError && error.message.includes('Unexpected token')) {
          console.error("API returned HTML instead of JSON. Check API endpoint and server status.");
          notification.error({
            message: "Lỗi kết nối",
            description: "Không thể tải dữ liệu đơn hàng. Vui lòng kiểm tra kết nối mạng và thử lại.",
            placement: "topRight",
            duration: 5,
          });
        }
        
        return { data: [], total: 0 };
      }
    },
    [filters]
  );

  // Filter configuration
  const { orderFilters } = getCommonFilterConfigs();
  const enhancedFilters = enhanceFiltersWithOptions(orderFilters, {
    id: userOptions, // Add dynamic user options for filtering
  });

  // Filter handlers
  const handleFilter = (filterValues: Record<string, unknown>) => {
    setFilters(filterValues);
  };

  const handleClearFilter = () => {
    setFilters({});
  };

  return (
    <div className="p-4">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 className="text-xl font-semibold">Quản lý đơn hàng</h1>
        <Button type="primary" onClick={openCreateModal}>Thêm đơn hàng</Button>
      </div>

      <Filter
        fields={enhancedFilters}
        onFilter={handleFilter}
        onClear={handleClearFilter}
      />

      <Table
        columns={columns}
        rowKey="id"
        onRowClick={handleRowClick}
        fetchData={fetchOrderTableData}
        defaultPageSize={10}
        reload={reload}
      />

      {/* Create Order Modal */}
      <Modal
        open={open}
        title="Tạo mới đơn hàng"
        footer={null}
        onCancel={closeModal}
        destroyOnHidden
        width="90%"
        style={{ maxWidth: '800px' }}
      >
        <Form
          key="create"
          schema={orderCreateSchema}
          defaultValues={getDefaultValues(null)}
          onSubmit={handleSubmit}
          fieldOptions={getFieldOptions(true)}
          fieldLabels={orderFieldLabels}
          errorMessage={formError}
        />
      </Modal>

      {/* Update Products Modal */}
      <ProductsModal
        open={productsModalOpen}
        onClose={closeProductsModal}
        onSubmit={(selectedProducts) => {
          if (selectedOrderForProducts) {
            handleProductsSubmit({
              id: selectedOrderForProducts.id,
              id: selectedOrderForProducts.id,
              products: selectedProducts,
            });
          }
        }}
        products={productOptions.map((option) => ({
          id: option.value as string,
          name: option.label,
          price: 0,
          description: "",
          preview: "",
          id: "",
          name: "",
          categoryId: [],
          categoryName: "",
          publishedDate: "",
          productCreatedDate: "",
          thumbnail: "",
          type: ProductType.Video, // Default ProductType
          productTypeName: "",
          duration: 0,
          tags: [],
        }))}
        defaultSelectedProducts={selectedOrderForProducts?.products.map((p) => p.id).filter(id => id !== undefined) as string[] || []}
      />

      {/* Detail Modal */}
      <Modal
        open={detailOpen}
        title="Chi tiết đơn hàng"
        footer={null}
        onCancel={closeDetailModal}
        destroyOnHidden
        width="80%"
        style={{ maxWidth: '800px' }}
      >
        {detailLoading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <Spin size="large" />
          </div>
        ) : detailOrder ? (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="ID">
              {detailOrder.id}
            </Descriptions.Item>
            <Descriptions.Item label={orderFieldLabels.id}>
              {detailOrder.id}
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <Tag color={getStatusColor(detailOrder.status)}>
                {statusOptions.find((opt: SelectOption) => opt.value === detailOrder.status)?.label || detailOrder.status}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Sản phẩm">
              {detailOrder.products && detailOrder.products.length > 0 ? (
                <div>
                  {detailOrder.products.map((product, idx) => (
                    <div key={idx} style={{ marginBottom: 8, padding: 8, border: '1px solid #f0f0f0', borderRadius: 4 }}>
                      <div><strong>{product.name}</strong></div>
                      <div>ID: {product.id}</div>
                      <div>Loại: {product.productTypeName}</div>
                      {product.duration && <div>Thời lượng: {product.duration} phút</div>}
                    </div>
                  ))}
                </div>
              ) : 'Không có'}
            </Descriptions.Item>
            <Descriptions.Item label="Ngày tạo">
              {formatDateTime(detailOrder.createdDate)}
            </Descriptions.Item>
          </Descriptions>
        ) : null}
      </Modal>
    </div>
  );
}