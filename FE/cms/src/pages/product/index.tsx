import { productApi } from '@/apis/product';
import { partnerApi } from '@/apis/partner';
import { categoryApi } from '@/apis/category';
import { Form, Filter } from '@/components';
import { Table } from '@/components/Table';
import { Preview } from '@/components/Preview';
import { productFieldLabels } from '@/locales/vi';
import { CreateProductDto, ProductResultDto, UpdateProductDto, GetProductRequest } from '@/models/product';
import { Button, Modal, Spin, Descriptions, notification } from 'antd';
import { FileImageOutlined } from '@ant-design/icons';
import { ColumnsType } from 'antd/es/table';
import { useState, useEffect } from 'react';
import { z } from 'zod';
import { handleSimpleApiCall, handleApiResponse } from '@/utils/apiHelpers';
import { ProductType } from '@/common/constants';
import { SelectOption } from '@/common/interface';
import { formatDateTime } from '@/utils/module/converter';
import { convertEnumToOptions } from '@/utils/enumHelpers';
import { flattenTreeToOptions } from '@/utils/treeHelpers';
import { getCommonFilterConfigs, enhanceFiltersWithOptions } from '@/utils/filterHelpers';

const baseProductSchema = z.object({
  id: z.string().min(1, 'Mã sản phẩm là bắt buộc'),
  name: z.string().min(1, 'Tên sản phẩm là bắt buộc'),
  description: z.string().optional(),
  preview: z.string().optional(),
  id:  z.string(),
  categoryId: z.array(z.string()),
  price: z.number({ required_error: 'Giá là bắt buộc' }),
  publishedDate: z.string()
    .min(1, 'Ngày phát hành là bắt buộc')
    .refine((val) => {
      const date = new Date(val);
      return !isNaN(date.getTime());
    }, { message: 'Ngày phát hành phải là định dạng ngày hợp lệ' }),
  type: z.nativeEnum(ProductType),
  thumbnail: z.string().optional(),
  duration: z.number().optional(),
  tags: z.array(z.string()).optional(),
});

const productCreateSchema = baseProductSchema.extend({
  duration: z.number().optional(),
});

const productEditSchema = baseProductSchema.omit({ id: true });

const validateProductCreate = (data: z.infer<typeof productCreateSchema>) => {
  if (
    (data.type === ProductType.Video || data.type === ProductType.Audio) &&
    (!data.duration || data.duration <= 0)
  ) {
    throw new z.ZodError([
      {
        code: 'custom', // Add required `code` property
        path: ['productDuration'],
        message: 'Thời lượng là bắt buộc đối với sản phẩm video hoặc audio và phải lớn hơn 0',
      },
    ]);
  }
  return data;
};




export default function ProductPage() {
  const [open, setOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<UpdateProductDto | null>(null);
  const [reload, setReload] = useState(false);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [categoryOptions, setCategoryOptions] = useState<SelectOption[]>([]);
  const [partnerOptions, setPartnerOptions] = useState<SelectOption[]>([]); // Assuming you have partner options
  const [filters, setFilters] = useState<Partial<GetProductRequest>>({});
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState<ProductResultDto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Product type options - use helper to convert enum
  const productTypeOptions: SelectOption[] = convertEnumToOptions(ProductType);

  // Fetch category options
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await categoryApi.searchCategories({ page: 1, pageSize: 1000 });
        // Handle hierarchical category data using generic tree helper
        const options = flattenTreeToOptions(response.data.items, {
          idField: 'categoryId',
          labelField: 'categoryName',
          valueField: 'categoryId',
          childrenField: 'children',
          showIndentation: true,
        });
        setCategoryOptions(options);
      } catch (error) {
        console.error('Failed to fetch categories:', error);
      }
    };

    const fetchPartners = async () => {
      try {
        const response = await partnerApi.getPartners({ page: 1, pageSize: 1000 }); // Assuming you have an API to fetch partners
        const options = response.data.items.map((partner: any) => ({
          value: partner.id,
          label: partner.name,
        }));
        setPartnerOptions(options);
      }
      catch (error) {
        console.error('Failed to fetch partners:', error);
      }
    }
    fetchPartners();
    fetchCategories();
  }, []);

  // Common field options
  const fieldOptions = {
    type: productTypeOptions,
    tags: [], // Empty array to indicate this should be a multi-select input
    categoryId: categoryOptions, // Use fetched category options
    id: partnerOptions, // Use fetched partner options
  };

  

  // Field configurations for number inputs
  const fieldConfigs = {
    price: { precision: 0, min: 0, step: 1000 }, // VND doesn't use decimals, step by 1000
    productDuration: { precision: 0, min: 0, step: 1 },
  };

  // Common modal close/reset logic
  const closeModal = () => {
    setOpen(false);
    setEditProduct(null);
    setFormError(undefined);
  };

  // Common modal open for create
  const openCreateModal = () => {
    setEditProduct(null);
    setFormError(undefined);
    setOpen(true);
  };

  // Detail modal handlers
  const handleRowClick = async (product: ProductResultDto) => {
    if (!product.id) {
      notification.error({
        message: "Lỗi",
        description: "Không tìm thấy ID sản phẩm.",
        placement: "topRight",
        duration: 3,
      });
      return;
    }

    setDetailLoading(true);
    setDetailOpen(true);
    
    try {
      const response = await productApi.getProductById(product.id);
      
      // Handle response structure
      let detailData: ProductResultDto;
      
      if (response.data) {
        // Check if response has nested structure
        if (response.data.data) {
          detailData = response.data.data as ProductResultDto;
        } else {
          detailData = response.data as ProductResultDto;
        }
        setDetailProduct(detailData);
      } else {
        throw new Error('No data received');
      }
    } catch (error) {
      console.error('Failed to fetch product detail:', error);
      notification.error({
        message: "Lỗi",
        description: "Không thể tải chi tiết sản phẩm. Vui lòng thử lại.",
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
    setDetailProduct(null);
  };

  // Use `handleEditProduct` in the edit flow
  const handleEdit = (product: ProductResultDto) => {
    const editData = {
      id: product.id,
      name: product.name,
      description: product.description,
      preview: product.preview,
      id: product.id,
      categoryId: product.categoryId.map(cat => cat.id),
      price: product.price,
      publishedDate: product.publishedDate, // Keep as ISO string
      type: product.type, // Keep as number for form
      thumbnail: product.thumbnail,
      duration: product.duration,
      tags: product.tags,
    };
    handleEditProduct(editData);
    setFormError(undefined);
    setOpen(true);
  };

  const handleDelete = async (product: ProductResultDto) => {
    await handleSimpleApiCall(
      () => productApi.deleteProduct(product.id),
      "Xóa sản phẩm thành công!",
      () => setReload((r) => !r)
    );
  };

  const handleFormSubmit = async (values: Partial<CreateProductDto> & Partial<UpdateProductDto>) => {
    try {
      if (editProduct) {
        // Edit product - productId not required in schema but needed for API
        const validatedData = productEditSchema.parse(values);
        const updatePayload: UpdateProductDto = {
          ...validatedData,
          id: editProduct.id!,
          description: validatedData.description || '',
          thumbnail: validatedData.thumbnail || '',
          preview: validatedData.preview || '',
          duration: validatedData.duration || 0,
          tags: validatedData.tags || [],
        };
        const updateResponse = await productApi.updateProduct(editProduct.id!, updatePayload);
        handleApiResponse(
          updateResponse,
          'Cập nhật sản phẩm thành công!',
          'Cập nhật sản phẩm thất bại!',
          () => {
            setReload((r) => !r);
            closeModal();
          },
          (error) => setFormError(error)
        );
      } else {
        // Create product - productId is required in schema
        const validatedData = validateProductCreate(productCreateSchema.parse(values));
        const createPayload: CreateProductDto = {
          ...validatedData,
          description: validatedData.description || '',
          thumbnail: validatedData.thumbnail || '',
          preview: validatedData.preview || '',
          duration: validatedData.duration || 0,
          tags: validatedData.tags || [],
        };
        const createResponse = await productApi.createProduct(createPayload);
        handleApiResponse(
          createResponse,
          'Tạo sản phẩm thành công!',
          'Tạo sản phẩm thất bại!',
          () => {
            setReload((r) => !r);
            closeModal();
          },
          (error) => setFormError(error)
        );
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        const formErrors: Record<string, string> = error.errors.reduce((acc: Record<string, string>, curr) => {
          acc[curr.path[0] as string] = curr.message;
          return acc;
        }, {});
        setFormError(undefined);
        Object.entries(formErrors).forEach(([, message]) => {
          setFormError((prev) => `${prev}\n${message}`);
        });
      } else {
        setFormError('Đã xảy ra lỗi khi lưu sản phẩm!');
      }
      console.error('Failed to save product:', error);
    }
  };

  const columns: ColumnsType<ProductResultDto> = [
    { title: productFieldLabels.id, dataIndex: 'productId' },
    { title: productFieldLabels.name, dataIndex: 'productName' },
    { 
      title: productFieldLabels.preview, 
      dataIndex: 'productPreview',
      render: (url: string, record: ProductResultDto) => (
        <Preview 
          url={url} 
          title={`Preview: ${record.name}`}
          width={120}
          height={80}
          showModal={true} // Use modal for table view to prevent autoplay
        />
      ),
    },
    { title: productFieldLabels.id, dataIndex: 'productPartnerId' },
    {
      title: productFieldLabels.categoryId,
      dataIndex: 'productCategoryId',
      render: (categories: { id: string; name: string }[]) =>
        categories.map((cat) => cat.name).join(', '),
    },
    { title: productFieldLabels.price, dataIndex: 'productPrice' },
    {
      title: productFieldLabels.publishedDate,
      dataIndex: 'productPublishedDate',
      render: (date: string) => formatDateTime(date), // Format datetime
    },
  ];

  // Fetch data for product table
  const fetchProductTableData = async ({ page, pageSize }: { page: number; pageSize: number }) => {
    const payload = { 
      page, 
      pageSize,
      ...filters, // Apply current filters
    };
    const res = await productApi.searchProducts(payload);
    return { data: res.data.items, total: res.data.total };
  };

  // Filter configuration
  const { productFilters } = getCommonFilterConfigs();
  const filterFields = enhanceFiltersWithOptions(productFilters, {
    categoryId: categoryOptions,
  });

  // Filter handlers
  const handleFilter = (filterValues: Partial<GetProductRequest>) => {
    setFilters(filterValues);
    setReload(r => !r); // Trigger table reload
  };

  const handleClearFilter = () => {
    setFilters({});
    setReload(r => !r); // Trigger table reload
  };

  // Refine `productType` conversion without `any`
  const handleEditProduct = (editData: CreateProductDto) => {
    setEditProduct({
      ...editData,
      type: editData.type as ProductType, // Ensure compatibility with ProductType enum
    });
  };

  const defaultCreateValues: Partial<CreateProductDto> = {
    id: '', // Required for creation
    productName: '',
    description: '',
    preview: '',
    id: '',
    categoryId: [],
    price: 0,
    publishedDate: undefined, // Leave undefined to trigger validation
    type: ProductType.Video, // Use enum directly
    productThumbnail: '',
    duration: 0,
    tags: [],
  };

  return (
    <div className="p-4">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 className="text-xl font-semibold">Quản lý sản phẩm</h1>
        <Button type="primary" onClick={openCreateModal}>Thêm sản phẩm</Button>
      </div>
      <Filter
        fields={filterFields}
        onFilter={handleFilter}
        onClear={handleClearFilter}
      />
      <Table
        columns={columns}
        rowKey="productId"
        onEdit={handleEdit}
        onDelete={handleDelete}
        onRowClick={handleRowClick}
        fetchData={fetchProductTableData}
        defaultPageSize={10}
        reload={reload}
      />
      <Modal
        open={open}
        title={editProduct ? 'Chỉnh sửa sản phẩm' : 'Tạo mới sản phẩm'}
        footer={null}
        onCancel={closeModal}
        destroyOnHidden
        width="90%"
        style={{ maxWidth: '1200px' }}
      >
        <div style={{ display: 'flex', gap: '24px' }}>
          {/* Form Section */}
          <div style={{ flex: 1 }}>
            <Form
              onSubmit={(values: Partial<CreateProductDto> & Partial<UpdateProductDto>) => handleFormSubmit(values)}
              schema={editProduct ? productEditSchema : productCreateSchema}
              defaultValues={editProduct || defaultCreateValues}
              fieldLabels={productFieldLabels}
              fieldOptions={fieldOptions}
              fieldConfigs={fieldConfigs}
              errorMessage={formError}
            />
          </div>
          
          {/* Preview Section */}
          <div style={{ width: '300px', borderLeft: '1px solid #f0f0f0', paddingLeft: '24px' }}>
            <h4 style={{ marginBottom: '16px' }}>Preview</h4>
            {(editProduct?.preview || defaultCreateValues.preview) ? (
              <Preview 
                url={editProduct?.preview || defaultCreateValues.preview}
                title={`Preview: ${editProduct?.name || 'New Product'}`}
                width="100%"
                height={200}
                showModal={false}
              />
            ) : (
              <div style={{ 
                width: '100%', 
                height: 200, 
                border: '2px dashed #d9d9d9', 
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#999'
              }}>
                <div style={{ textAlign: 'center' }}>
                  <FileImageOutlined style={{ fontSize: '24px', marginBottom: '8px' }} />
                  <div>No preview URL provided</div>
                  <div style={{ fontSize: '12px' }}>Enter a URL in the form to see preview</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={detailOpen}
        title="Chi tiết sản phẩm"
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
        ) : detailProduct ? (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label={productFieldLabels.id}>
              {detailProduct.id}
            </Descriptions.Item>
            <Descriptions.Item label={productFieldLabels.name}>
              {detailProduct.name}
            </Descriptions.Item>
            <Descriptions.Item label={productFieldLabels.description}>
              {detailProduct.description || 'Không có'}
            </Descriptions.Item>
            <Descriptions.Item label={productFieldLabels.id}>
              {detailProduct.id}
            </Descriptions.Item>
            <Descriptions.Item label={productFieldLabels.categoryId}>
              {detailProduct.categoryId && detailProduct.categoryId.length > 0 
                ? detailProduct.categoryId.map(cat => cat.name).join(', ')
                : 'Không có'
              }
            </Descriptions.Item>
            <Descriptions.Item label={productFieldLabels.price}>
              {detailProduct.price?.toLocaleString('vi-VN')} VND
            </Descriptions.Item>
            <Descriptions.Item label={productFieldLabels.publishedDate}>
              {formatDateTime(detailProduct.publishedDate)}
            </Descriptions.Item>
            <Descriptions.Item label={productFieldLabels.type}>
              {productTypeOptions.find(opt => opt.value === detailProduct.type)?.label || detailProduct.type}
            </Descriptions.Item>
            <Descriptions.Item label={productFieldLabels.duration}>
              {detailProduct.duration ? `${detailProduct.duration} phút` : 'Không có'}
            </Descriptions.Item>
            <Descriptions.Item label={productFieldLabels.tags}>
              {detailProduct.tags && detailProduct.tags.length > 0 
                ? detailProduct.tags.join(', ')
                : 'Không có'
              }
            </Descriptions.Item>
          </Descriptions>
        ) : null}
      </Modal>
    </div>
  );
}