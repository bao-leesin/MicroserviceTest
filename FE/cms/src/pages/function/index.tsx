import { functionApi } from '@/apis/function';
import { Form, Filter } from '@/components';
import { Table } from '@/components/Table';
import { functionFieldLabels } from '@/locales/vi';
import { Function, GetFunctionRequest } from '@/models/function';
import { handleApiResponse, handleSimpleApiCall } from '@/utils/apiHelpers';
import { getCommonFilterConfigs, enhanceFiltersWithOptions } from '@/utils/filterHelpers';
import { Form as AntForm, Button, Modal, notification, Select, Spin, Descriptions, Switch } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';
import { Status, FunctionsType } from '@/common/constants';
import { SelectOption } from '@/common/interface';
import { convertEnumToOptions } from '@/utils/enumHelpers';

const functionCreateSchema = z.object({
  id: z.string().min(1, "Mã quyền là bắt buộc"),
  name: z.string().min(1, "Tên quyền là bắt buộc"),
  route: z.string().optional(),
  parentId: z.string().optional(),
  order: z.number().min(0, "Thứ tự phải >= 0"),
  icon: z.string().optional(),
  type: z.nativeEnum(FunctionsType),
  status: z.nativeEnum(Status),
});

const functionEditSchema = functionCreateSchema.omit({
  id: true, // functionId is not required for edit schema
});

export default function FunctionPage() {
  const [open, setOpen] = useState(false);
  const [editFunction, setEditFunction] = useState<Function | null>(null);
  const [reload, setReload] = useState(false);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [parentOptions, setParentOptions] = useState<{ label: string; value: string }[]>([]);
  const [parentId, setParentId] = useState<string | null>(null);
  const [allFunctions, setAllFunctions] = useState<Function[]>([]);
  const [flattenedFunctions, setFlattenedFunctions] = useState<Function[]>([]);
  const [filters, setFilters] = useState<Partial<GetFunctionRequest>>({});
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailFunction, setDetailFunction] = useState<Function | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Helper function to flatten tree structure and extract all functions (including nested children)
  const flattenFunctionTree = (functions: (Function & { children?: Function[] })[]): Function[] => {
    const result: Function[] = [];
    
    const traverse = (items: (Function & { children?: Function[] })[]) => {
      items.forEach(item => {
        // Add the current item to result
        result.push(item);
        
        // Recursively traverse children if they exist
        if (item.children && item.children.length > 0) {
          traverse(item.children);
        }
      });
    };
    
    traverse(functions);
    return result;
  };

  // Update parent options whenever allFunctions changes
  useEffect(() => {
    if (allFunctions.length > 0) {
      // Flatten the tree to get all functions including nested children
      const flattened = flattenFunctionTree(allFunctions as (Function & { children?: Function[] })[]);
      setFlattenedFunctions(flattened);
      
      // Update parent options using flattened data
      setParentOptions(
        flattened.map((func: Function) => ({
          label: func.name || '',
          value: func.id.toString(),
        }))
      );
    }
  }, [allFunctions]);

  // Helper to generate form default values
  const getDefaultValues = (func: Function | null) => {
    if (func) {
      return {
        id: func.id.toString(),
        name: func.name || '',
        route: func.route || '',
        parentId: func.parentId?.toString() || '',
        order: func.order || 0,
        icon: func.icon || '',
        type: func.type,
        status: func.status,
      };
    }
    return {
      id: '',
      name: '',
      route: '',
      parentId: '',
      order: 0,
      icon: '',
      type: FunctionsType.Menu,
      status: Status.Active,
    };
  };

  const handleEdit = (func: Function) => {
    setEditFunction(func);
    setFormError(undefined);
    setOpen(true);
  };

  const hasAnyDescendants = (id: number): boolean => {
    // Use the stored flattened data instead of flattening every time
    const directChildren = flattenedFunctions.filter((item: Function) => item.parentId === id);
    return directChildren.length > 0;
  };

  const handleDelete = async (func: Function) => {
    // Check if function has any descendants (children, grandchildren, etc.)
    const hasDescendants = hasAnyDescendants(func.id);
    
    if (hasDescendants) {
      notification.warning({
        message: "Không thể xóa",
        description: "Quyền này có quyền con. Vui lòng xóa các quyền con trước.",
        placement: "topRight",
        duration: 3,
      });
      return;
    }

    try {
      await handleSimpleApiCall(
        () => functionApi.deleteFunction(func.id.toString()),
        "Xóa quyền thành công!",
        () => setReload(!reload)
      );
    } catch (error) {
      console.error('Failed to delete function:', error);
    }
  };

  const handleToggleStatus = async (func: Function) => {
    // Update status payload - no transformation needed as Form handles enums
    const statusPayload = {
      id: func.id,
      status: func.status === Status.Active ? Status.Inactive : Status.Active,
    };

    try {
      await handleSimpleApiCall(
        () => functionApi.updateFunction(func.id.toString(), statusPayload),
        `Cập nhật trạng thái quyền thành công!`,
        () => setReload(!reload)
      );
    } catch (error) {
      console.error('Failed to toggle function status:', error);
    }
  };

  const columns: ColumnsType<Function> = [
    { title: functionFieldLabels.id, dataIndex: 'id' },
    { title: functionFieldLabels.name, dataIndex: 'name' },
    { title: functionFieldLabels.status, dataIndex: 'status',
      render: (_: unknown, record: Function) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Switch
            checked={record.status === Status.Active}
            onChange={() => handleToggleStatus(record)}
            checkedChildren="Hoạt động"
            unCheckedChildren="Không hoạt động"
          />
        </div>
      )
    },
    { title: functionFieldLabels.type, dataIndex: 'type',
      render: (type: FunctionsType) => {
        const typeOptions = convertEnumToOptions(FunctionsType);
        return typeOptions.find(option => option.value === type)?.label || type;
      }
    },
    { title: functionFieldLabels.route, dataIndex: 'route' },
    { title: functionFieldLabels.order, dataIndex: 'order' },
    { title: functionFieldLabels.icon, dataIndex: 'icon' },
  ];

  const fetchFunctionTableData = useCallback(async () => {
    try {
      const response = await functionApi.searchFunctions(filters);
      
      // With interceptor, response should be direct structure
      const directResponse = response as { items: Function[]; totalItems?: number; total?: number };
      
      if (directResponse?.items) {
        setAllFunctions(directResponse.items);
      } else {
        // Fallback to nested structure if direct structure not available
        const nestedResponse = response as { data: { items: Function[]; totalItems?: number; total?: number } };
        if (nestedResponse?.data?.items) {
          setAllFunctions(nestedResponse.data.items);
        }
      }
    } catch (error) {
      console.error('Failed to fetch functions:', error);
    }
  }, [filters]);

  useEffect(() => {
    fetchFunctionTableData();
  }, [fetchFunctionTableData]);

  // Detail modal handlers
  const handleRowClick = async (func: Function) => {
    setDetailLoading(true);
    setDetailOpen(true);
    
    try {
      const response = await functionApi.getFunctionById(func.id.toString());
      
      // Handle response structure similar to fetchFunctionTableData
      let detailData: Function;
      
      if (response.data) {
        // Check if response has nested structure
        if (response.data.data) {
          detailData = response.data.data as Function;
        } else {
          detailData = response.data as Function;
        }
        setDetailFunction(detailData);
      } else {
        throw new Error('No data received');
      }
    } catch (error) {
      console.error('Failed to fetch function detail:', error);
      notification.error({
        message: "Lỗi",
        description: "Không thể tải chi tiết quyền. Vui lòng thử lại.",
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
    setDetailFunction(null);
  };

  const handleSubmit = async (values: z.infer<typeof functionCreateSchema> | z.infer<typeof functionEditSchema>) => {
    try {
      if (editFunction) {
        // Update existing function
        const updatePayload = {
          name: values.name,
          route: values.route,
          parentId: values.parentId ? parseInt(values.parentId, 10) : undefined,
          order: values.order,
          icon: values.icon,
          status: values.status,
          type: values.type,
        };
        const updateResponse = await functionApi.updateFunction(editFunction.id.toString(), updatePayload);
        
        if (updateResponse.data) {
          notification.success({
            message: "Thành công",
            description: "Cập nhật quyền thành công!",
            placement: "topRight",
            duration: 3,
          });
          setOpen(false);
          setEditFunction(null);
          setReload(!reload);
        }
      } else {
        // Create new function
        const createPayload = {
          id: parseInt(values.id, 10),
          name: values.name,
          route: values.route,
          parentId: values.parentId ? parseInt(values.parentId, 10) : undefined,
          order: values.order,
          icon: values.icon,
          status: values.status,
          type: values.type,
        };
        const createResponse = await functionApi.createFunction(createPayload);
        
        if (createResponse.data) {
          notification.success({
            message: "Thành công",
            description: "Tạo quyền thành công!",
            placement: "topRight",
            duration: 3,
          });
          setOpen(false);
          setReload(!reload);
        }
      }
    } catch (error) {
      console.error('Failed to submit function:', error);
      setFormError("Có lỗi xảy ra. Vui lòng thử lại.");
    }
  };

  const handleFilter = (filterValues: Partial<GetFunctionRequest>) => {
    setFilters(filterValues);
  };

  const handleClearFilter = () => {
    setFilters({});
  };

  return (
    <div className="p-4">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 className="text-xl font-semibold mb-4">Quản lý quyền</h1>
        <Button type="primary" onClick={() => setOpen(true)}>Thêm quyền</Button>
      </div>

      <Filter
        fields={enhancedFilters}
        onFilter={handleFilter}
        onClear={handleClearFilter}
      />
      
      <Table
        columns={columns}
        rowKey="id"
        onEdit={handleEdit}
        onDelete={handleDelete}
        fetchData={fetchFunctionTableData}
        defaultPageSize={10}
        reload={reload}
        onRowClick={handleRowClick} // Add onRowClick handler
      />
      <Modal
        open={open}
        title={editFunction ? 'Chỉnh sửa quyền' : 'Tạo mới quyền'}
        footer={null}
        onCancel={() => setOpen(false)}
        destroyOnHidden
        width="90%"
        style={{ maxWidth: '1200px' }}
      >
        <Form
          key={editFunction ? `edit-${editFunction.id}` : 'create'}
          schema={editFunction ? functionEditSchema : functionCreateSchema}
          defaultValues={getDefaultValues(editFunction)}
          onSubmit={handleSubmit}
          fieldOptions={fieldOptions}
          fieldLabels={functionFieldLabels}
          errorMessage={formError}
          optionalFields={[
            <AntForm.Item key="parent-select" label="Quyền cha (nếu có):">
              <Select
                allowClear
                style={{ width: '100%' }}
                options={parentOptions.filter(opt => !editFunction || opt.value !== editFunction.id.toString())}
                value={parentId}
                onChange={setParentId}
              />
            </AntForm.Item>
          ]}
        />
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={detailOpen}
        title="Chi tiết quyền"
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
        ) : detailFunction ? (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label={functionFieldLabels.id}>
              {detailFunction.id}
            </Descriptions.Item>
            <Descriptions.Item label={functionFieldLabels.name}>
              {detailFunction.name}
            </Descriptions.Item>
            <Descriptions.Item label={functionFieldLabels.status}>
              {detailFunction.status === Status.Active ? 'Hoạt động' : 'Không hoạt động'}
            </Descriptions.Item>
            <Descriptions.Item label={functionFieldLabels.type}>
              {convertEnumToOptions(FunctionsType).find(opt => opt.value === detailFunction.type)?.label || detailFunction.type}
            </Descriptions.Item>
            <Descriptions.Item label={functionFieldLabels.route}>
              {detailFunction.route || 'Không có'}
            </Descriptions.Item>
            <Descriptions.Item label="Quyền cha">
              {detailFunction.parentId 
                ? flattenedFunctions.find(f => f.id === detailFunction.parentId)?.name || detailFunction.parentId
                : 'Không có'
              }
            </Descriptions.Item>
            <Descriptions.Item label="Thứ tự">
              {detailFunction.order || 0}
            </Descriptions.Item>
            <Descriptions.Item label="Icon">
              {detailFunction.icon || 'Không có'}
            </Descriptions.Item>
          </Descriptions>
        ) : null}
      </Modal>
    </div>
  );
}