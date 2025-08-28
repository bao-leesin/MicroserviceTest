import { categoryApi } from '@/apis/category';
import { Form, Filter } from '@/components';
import { Table } from '@/components/Table';
import { categoryFieldLabels } from '@/locales/vi';
import { Category, GetCategoryRequest } from '@/models/category';
import { handleApiResponse, handleSimpleApiCall } from '@/utils/apiHelpers';
import { flattenTreeToFlatOptions } from '@/utils/treeHelpers';
import { getCommonFilterConfigs, enhanceFiltersWithOptions } from '@/utils/filterHelpers';
import { Form as AntForm, Button, Input, Modal, notification, Select, Tag, Spin, Descriptions } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';

const categoryCreateSchema = z.object({
  id: z.string().min(1, "Mã chuyên mục là bắt buộc"),
  name: z.string().min(1, "Tên chuyên mục là bắt buộc"),
  tags: z.string().optional(),
});

const categoryEditSchema = categoryCreateSchema.omit({
  id: true, // categoryId is not required for edit schema
});


export default function CategoryPage() {
  const [open, setOpen] = useState(false);
  const [editCategory, setEditCategory] = useState<Category | null>(null);
  const [parentOptions, setParentOptions] = useState<{ label: string; value: string }[]>([]);
  const [parentId, setParentId] = useState<number | null>(null);
  const [reload, setReload] = useState(false);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [flattenedCategories, setFlattenedCategories] = useState<Category[]>([]);
  const [filters, setFilters] = useState<Partial<GetCategoryRequest>>({});
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailCategory, setDetailCategory] = useState<Category | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Common modal close/reset logic
  const closeModal = () => {
    setOpen(false);
    setEditCategory(null);
    setParentId(null);
    setFormError(undefined);
  };

  // Common modal open for create
  const openCreateModal = () => {
    setEditCategory(null);
    setParentId(null);
    setFormError(undefined);
    setOpen(true);
  };

  // Detail modal handlers
  const handleRowClick = async (category: Category) => {
    setDetailLoading(true);
    setDetailOpen(true);
    
    try {
      const response = await categoryApi.getCategoryById(category.id.toString());
      
      // Handle response structure
      let detailData: Category;
      
      if (response.data) {
        // Check if response has nested structure
        if (response.data.data) {
          detailData = response.data.data as Category;
        } else {
          detailData = response.data as Category;
        }
        setDetailCategory(detailData);
      } else {
        throw new Error('No data received');
      }
    } catch (error) {
      console.error('Failed to fetch category detail:', error);
      notification.error({
        message: "Lỗi",
        description: "Không thể tải chi tiết chuyên mục. Vui lòng thử lại.",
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
    setDetailCategory(null);
  };

  // Update parent options whenever allCategories changes
  useEffect(() => {
    if (allCategories.length > 0) { 
      // Use shared utility to flatten the tree structure
      const flattened = flattenTreeToFlatOptions<Category>(allCategories, {
        idField: 'id',
        labelField: 'name',
        childrenField: 'children',
        parentIdField: 'parentId',
        defaultValues: {
          id: 0,
          name: '',
          tags: [],
          parentId: 0,
        }
      }) as Category[];
      
      setFlattenedCategories(flattened);
      
      // Generate parent options for dropdown
      const options = flattened
        .filter((cat: Category) => cat.id !== editCategory?.id) // Exclude current category from parent options
        .map((cat: Category) => ({
          label: cat.name || '',
          value: cat.id.toString(),
        }));
      setParentOptions(options);
    }
  }, [allCategories, editCategory?.id]);

  const handleEdit = (cat: Category) => {
    setEditCategory(cat);
    setParentId(cat.parentId || null);
    setFormError(undefined);
    setOpen(true);
  };

  const hasAnyDescendants = (id: number): boolean => {
    // Use the stored flattened data instead of flattening every time
    const directChildren = flattenedCategories.filter((item: Category) => item.parentId === id);
    return directChildren.length > 0;
  };

  const handleDelete = async (cat: Category) => {
    // Check if category has any descendants (children, grandchildren, etc.)
    const hasDescendants = hasAnyDescendants(cat.id);
    
    if (hasDescendants) {
      notification.warning({
        message: "Không thể xóa",
        description: "Chuyên mục này có chuyên mục con. Vui lòng xóa các chuyên mục con trước.",
        placement: "topRight",
        duration: 3,
      });
      return;
    }

    try {
      await handleSimpleApiCall(
        () => categoryApi.deleteCategory(cat.id.toString()),
        "Xóa chuyên mục thành công!",
        () => setReload(!reload)
      );
    } catch (error) {
      console.error('Failed to delete category:', error);
    }
  };

  const handleSubmit = async (values: z.infer<typeof categoryCreateSchema> | z.infer<typeof categoryEditSchema>) => {
    try {
      if (editCategory) {
        // Update existing category
        const payload = {
          id: editCategory.id,
          name: values.name,
          tags: values.tags ? values.tags.split(',').map(tag => tag.trim()) : [],
          parentId: parentId || undefined,
        };
        const updateResponse = await categoryApi.updateCategory(editCategory.id.toString(), payload);
        
        if (updateResponse.data) {
          notification.success({
            message: "Thành công",
            description: "Cập nhật chuyên mục thành công!",
            placement: "topRight",
            duration: 3,
          });
          closeModal();
          setReload(!reload);
        }
      } else {
        // Create new category
        const payload = {
          id: parseInt(values.id) || 0,
          name: values.name,
          tags: values.tags ? values.tags.split(',').map(tag => tag.trim()) : [],
          parentId: parentId || undefined,
        };
        const createResponse = await categoryApi.createCategory(payload);
        
        if (createResponse.data) {
          notification.success({
            message: "Thành công",
            description: "Tạo chuyên mục thành công!",
            placement: "topRight",
            duration: 3,
          });
          closeModal();
          setReload(!reload);
        }
      }
    } catch (error) {
      console.error('Failed to submit category:', error);
      setFormError("Có lỗi xảy ra. Vui lòng thử lại.");
    }
  };

  const columns: ColumnsType<Category> = [
    { title: categoryFieldLabels.id, dataIndex: 'id' },
    { title: categoryFieldLabels.name, dataIndex: 'name' },
    {
      title: categoryFieldLabels.tags,
      dataIndex: 'tags',
      render: (tags: string | string[] | undefined) => {
        if (!tags) return 'No Tags';

        const tagList = Array.isArray(tags)
          ? tags // If already an array, use it directly
          : tags.split(',').map(tag => tag.trim()).filter(Boolean); // Otherwise, split the string

        return tagList.length > 0 ? (
          <div>
            {tagList.map((tag, index) => (
              <Tag color="blue" key={index}>{tag}</Tag>
            ))}
          </div>
        ) : 'No Tags';
      },
    },
  ];

  // Fetch data for category table
  const fetchCategoryTableData = useCallback(
    async ({ page, pageSize }: { page: number; pageSize: number }) => {
      try {
        // Fetch all categories to store for parent/child validation and parent options
        // Use a larger page size to ensure we get all categories across all levels
        const allRes = await categoryApi.searchCategories({ page: 1, pageSize: 100 });
        if (allRes.data && allRes.data.items) {
          setAllCategories(allRes.data.items);
          // Parent options will be updated via useEffect when allCategories changes
        }

        // Fetch paginated data for the table with filters
        const payload: GetCategoryRequest = {
          page,
          pageSize,
          ...filters, // Apply current filters
        };
        const res = await categoryApi.searchCategories(payload);
        return { data: res.data.items, total: res.data.total };
      } catch (error) {
        console.error("Failed to fetch category data:", error);
        return { data: [], total: 0 };
      }
    },
    [filters] // Add filters as dependency
  );

  // Filter configuration
  const { categoryFilters } = getCommonFilterConfigs();
  const filterFields = enhanceFiltersWithOptions(categoryFilters, {
    // No need to add categoryStatus here as it's already in the base config
  });

  // Filter handlers
  const handleFilter = (filterValues: Partial<GetCategoryRequest>) => {
    setFilters(filterValues);
  };

  const handleClearFilter = () => {
    setFilters({});
  };

  return (
    <div className="p-4">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 className="text-xl font-semibold mb-4">Quản lý chuyên mục</h1>
        <Button type="primary" onClick={openCreateModal}>Thêm chuyên mục</Button>
      </div>
      <Filter
        fields={filterFields}
        onFilter={handleFilter}
        onClear={handleClearFilter}
      />
      <Table
        columns={columns}
        rowKey="id"
        onEdit={handleEdit}
        onDelete={handleDelete}
        onRowClick={handleRowClick}
        fetchData={fetchCategoryTableData}
        defaultPageSize={10}
        reload={reload}
      />
      <Modal
        open={open}
        title={editCategory ? 'Chỉnh sửa chuyên mục' : 'Tạo mới chuyên mục'}
        footer={null}
        onCancel={closeModal}
        destroyOnHidden
        width="90%"
        style={{ maxWidth: '1200px' }}
      >
        <Form
          schema={editCategory ? categoryEditSchema : categoryCreateSchema}
          defaultValues={editCategory ? {
            id: editCategory.id,
            name: editCategory.name,
            tags: Array.isArray(editCategory.tags) ? editCategory.tags.join(', ') : '',
          } : {
            id: '',
            name: '',
            tags: '',
          }}
          onSubmit={handleSubmit}
          fieldLabels={categoryFieldLabels}
          errorMessage={formError}
          optionalFields={[
            ...(editCategory ? [
              <AntForm.Item key="id" label={categoryFieldLabels.id}>
                <Input value={editCategory.id} disabled />
              </AntForm.Item>
            ] : []),
            <AntForm.Item key="parent-select" label="Chuyên mục cha (nếu có):">
              <Select
                allowClear
                style={{ width: '100%' }}
                options={parentOptions}
                value={parentId?.toString()}
                onChange={(value) => setParentId(value ? parseInt(value, 10) : null)}
              />
            </AntForm.Item>
          ]}
        />
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={detailOpen}
        title="Chi tiết chuyên mục"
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
        ) : detailCategory ? (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label={categoryFieldLabels.id}>
              {detailCategory.id}
            </Descriptions.Item>
            <Descriptions.Item label={categoryFieldLabels.name}>
              {detailCategory.name}
            </Descriptions.Item>
            <Descriptions.Item label="Chuyên mục cha">
              {detailCategory.parentId 
                ? flattenedCategories.find(c => c.id === detailCategory.parentId)?.name || detailCategory.parentId
                : 'Không có'
              }
            </Descriptions.Item>
            <Descriptions.Item label={categoryFieldLabels.tags}>
              {detailCategory.tags && Array.isArray(detailCategory.tags) && detailCategory.tags.length > 0 ? (
                <div>
                  {detailCategory.tags.map((tag: string, index: number) => (
                    <Tag key={index} color="blue" style={{ marginBottom: 4 }}>
                      {tag}
                    </Tag>
                  ))}
                </div>
              ) : 'Không có'}
            </Descriptions.Item>
          </Descriptions>
        ) : null}
      </Modal>
    </div>
  );
}