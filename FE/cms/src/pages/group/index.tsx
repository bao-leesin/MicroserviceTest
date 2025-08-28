import { functionApi } from '@/apis/function';
import { groupApi } from '@/apis/group';
import { Status } from '@/common/constants';
import { SelectOption } from '@/common/interface';
import { Filter, Form } from '@/components';
import { Table } from '@/components/Table';
import { groupFieldLabels } from '@/locales/vi';
import { FunctionResultDto } from '@/models/function';
import { CreateGroupDto, GetGroupRequest, GroupResultDto } from '@/models/group';
import { handleApiResponse, handleSimpleApiCall } from '@/utils/apiHelpers';
import { enhanceFiltersWithOptions, getCommonFilterConfigs } from '@/utils/filterHelpers';
import { Button, Descriptions, Modal, notification, Spin, Switch } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useCallback, useEffect, useState } from 'react';
import { z } from 'zod';

import { Form as AntForm, Input } from 'antd';
import GroupFunctionsModal from './GroupFunctionsModal';

// Schema for create form
const groupCreateSchema = z.object({
  id: z.string().min(1, "Mã nhóm là bắt buộc"),
  name: z.string().min(1, "Tên nhóm là bắt buộc"),
  status: z.nativeEnum(Status, {
    errorMap: () => ({ message: "Trạng thái nhóm là bắt buộc" }),
  }),
  functions: z.array(z.string()).optional(),
});

// Schema for edit form (without groupFunctions)
const groupEditSchema = groupCreateSchema.omit({
  id: true, // groupId is not required for edit schema
});

export default function GroupPage() {
  const [open, setOpen] = useState(false);
  const [editGroup, setEditGroup] = useState<GroupResultDto | null>(null);
  const [reload, setReload] = useState(false);
  const [functionOptions, setFunctionOptions] = useState<SelectOption[]>([]);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  
  // State for functions management modal
  const [functionsModalOpen, setFunctionsModalOpen] = useState(false);
  const [selectedGroupForFunctions, setSelectedGroupForFunctions] = useState<GroupResultDto | null>(null);
  const [selectedFunctions, setSelectedFunctions] = useState<string[]>([]);
  const [functionsLoading, setFunctionsLoading] = useState(false);
  const [filters, setFilters] = useState<Partial<GetGroupRequest>>({});
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailGroup, setDetailGroup] = useState<GroupResultDto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Status options with Vietnamese labels - use numbers as values
  const statusOptions: SelectOption[] = [
    { label: "Hoạt động", value: Status.Active }, // Use actual enum values (numbers)
    { label: "Không hoạt động", value: Status.Inactive }
  ];

  // Common field options
  const getFieldOptions = (isCreate: boolean): { [fieldName: string]: SelectOption[] } => {
    const baseOptions = {
      status: statusOptions,
    };
    
    if (isCreate) {
      return {
        ...baseOptions,
        functions: functionOptions,
      };
    }
    
    return baseOptions;
  };

  // Common modal close/reset logic
  const closeModal = () => {
    setOpen(false);
    setEditGroup(null);
    setFormError(undefined);
  };

  // Common modal open for create
  const openCreateModal = () => {
    setEditGroup(null);
    setFormError(undefined);
    setOpen(true);
  };

  // Detail modal handlers
  const handleRowClick = async (group: GroupResultDto) => {
    setDetailLoading(true);
    setDetailOpen(true);
    
    try {
      const response = await groupApi.getGroupById(group.id);
      
      // Handle response structure
      let detailData: GroupResultDto;
      
      if (response.data) {
        // Check if response has nested structure
        if (response.data.data) {
          detailData = response.data.data as GroupResultDto;
        } else {
          detailData = response.data as GroupResultDto;
        }
        setDetailGroup(detailData);
      } else {
        throw new Error('No data received');
      }
    } catch (error) {
      console.error('Failed to fetch group detail:', error);
      notification.error({
        message: "Lỗi",
        description: "Không thể tải chi tiết nhóm. Vui lòng thử lại.",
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
    setDetailGroup(null);
  };

  // Helper to generate form default values
  const getDefaultValues = (group: GroupResultDto | null) => {
    if (group) {
      // For edit, only include name and status
      return {
        name: group.name || "",
        status: group.status,
      };
    }
    // For create, include all fields
    return {
      id: "",
      name: "",
      status: Status.Active,
      functions: [],
    };
  };

  useEffect(() => {
    // Fetch all available functions for the multiselect
    const fetchFunctionOptions = async () => {
      try {
        const res = await functionApi.searchFunctions({ page: 1, pageSize: 1000 });
        if (res.data && res.data.items) {
          setFunctionOptions(
            res.data.items.map((func: FunctionResultDto) => ({
              label: func.name,
              value: func.id,
            }))
          );
        }
      } catch (error) {
        console.error('Failed to fetch function options:', error);
        setFunctionOptions([]);
        
        // Handle JSON parsing errors
        if (error instanceof SyntaxError && error.message.includes('Unexpected token')) {
          console.error("API returned HTML instead of JSON. Check API endpoint and server status.");
          notification.error({
            message: "Lỗi kết nối",
            description: "Không thể tải danh sách quyền. Vui lòng kiểm tra kết nối mạng và thử lại.",
            placement: "topRight",
            duration: 5,
          });
        }
      }
    };

    fetchFunctionOptions();
  }, []);

  const handleEdit = (group: GroupResultDto) => {
    setEditGroup(group);
    setFormError(undefined);
    setOpen(true);
  };

  const handleDelete = async (group: GroupResultDto) => {
    await handleSimpleApiCall(
      () => groupApi.deleteGroup(group.id),
      "Xóa nhóm thành công!",
      () => setReload((r) => !r)
    );
  };

  const handleSubmit = async (values: Record<string, unknown>) => {
    try {
      setFormError(undefined);
      
      if (editGroup) {
        // Update group name only - use specific API endpoint
        const updateResponse = await groupApi.updateGroup(editGroup.id, {
          name: values.name as string,
        });
        handleApiResponse(
          updateResponse,
          "Cập nhật tên nhóm thành công!",
          "Cập nhật tên nhóm thất bại!",
          () => {
            setReload((r) => !r);
            closeModal();
          },
          (error) => setFormError(error)
        );
      } else {
        // Create group - includes groupId from form
        const createPayload: CreateGroupDto = {
          id: values.id as string,
          name: values.name as string,
          status: values.status as Status,
          functions: values.functions as string[],
        };
        
        const createResponse = await groupApi.createGroup(createPayload);
        handleApiResponse(
          createResponse,
          "Tạo nhóm thành công!",
          "Tạo nhóm thất bại!",
          () => {
            setReload((r) => !r);
            closeModal();
          },
          (error) => setFormError(error)
        );
      }
    } catch (error: unknown) {
      let errorMessage = "Lưu nhóm thất bại!";
      
      try {
        const err = error as Record<string, unknown>;
        const responseData = err?.response as Record<string, unknown>;
        errorMessage = responseData?.message as string || errorMessage;
      } catch {
        // Use default message if extraction fails
      }
      
      setFormError(errorMessage);
      console.error("Failed to save group:", error);
    }
  };

  const handleToggleStatus = async (group: GroupResultDto) => {
    await handleSimpleApiCall(
      () => groupApi.updateGroupStatus(group.id, {
        status: group.status === Status.Active ? Status.Inactive : Status.Active,
      }),
      "Cập nhật trạng thái thành công!",
      () => setReload((r) => !r)
    );
  };

  // Functions modal handlers
  const openFunctionsModal = (group: GroupResultDto) => {
    setSelectedGroupForFunctions(group);
    setSelectedFunctions((group.functions || []).map(fn => fn.id));
    setFunctionsModalOpen(true);
  };

  const closeFunctionsModal = () => {
    setFunctionsModalOpen(false);
    setSelectedGroupForFunctions(null);
    setSelectedFunctions([]);
  };

  const handleUpdateFunctions = async () => {
    if (!selectedGroupForFunctions) return;
    
    setFunctionsLoading(true);
    try {
      const updateResponse = await groupApi.updateGroupFunctions(selectedGroupForFunctions.id, {
        functions: selectedFunctions,
      });
      
      handleApiResponse(
        updateResponse,
        "Cập nhật quyền nhóm thành công!",
        "Cập nhật quyền nhóm thất bại!",
        () => {
          setReload((r) => !r);
          closeFunctionsModal();
        },
        (error) => console.error("Failed to update functions:", error)
      );
    } catch (error) {
      console.error("Failed to update group functions:", error);
    } finally {
      setFunctionsLoading(false);
    }
  };

  const columns: ColumnsType<GroupResultDto> = [
    { title: groupFieldLabels.id, dataIndex: 'groupId' },
    { title: groupFieldLabels.name, dataIndex: 'groupName' },
    {
      title: groupFieldLabels.functions,
      dataIndex: 'groupFunctions',
      render: (_: unknown, record: GroupResultDto) => {
        const functions = record.functions;
        return (
          <div>
            <div style={{ marginBottom: 8 }}>
              {Array.isArray(functions) && functions.length > 0 ? (
                functions.map((fn, idx) => (
                  <span key={idx} style={{ marginRight: 6, background: '#e6f7ff', borderRadius: 4, padding: '2px 8px', display: 'inline-block' }}>
                    {fn.name}
                  </span>
                ))
              ) : (
                <span style={{ color: '#aaa' }}>Không có quyền</span>
              )}
            </div>
            <Button 
              size="small" 
              type="link" 
              onClick={(e) => {
                e.stopPropagation();
                openFunctionsModal(record);
              }}
              style={{ padding: 0 }}
            >
              Quản lý quyền
            </Button>
          </div>
        );
      },
    },
    {
      title: groupFieldLabels.status,
      dataIndex: 'groupStatus',
      render: (_: unknown, record: GroupResultDto) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Switch
            checked={record.status === Status.Active}
            checkedChildren="Bật"
            unCheckedChildren="Tắt"
            onChange={() => handleToggleStatus(record)}
          />
        </div>
      ),
    },
  ];

  // Fetch data for group table
  const fetchGroupTableData = useCallback(
    async ({ page, pageSize }: { page: number; pageSize: number }) => {
      try {
        const payload: GetGroupRequest = {
          page,
          pageSize,
          ...filters, // Apply current filters
        };
        const res = await groupApi.searchGroups(payload);
        const response = res.data as unknown;
        
        // With interceptor, response should be direct structure
        const directResponse = response as { items: GroupResultDto[]; totalItems?: number; total?: number };
        
        if (directResponse?.items) {
          const total = directResponse.totalItems || directResponse.total || 0;
          return { data: directResponse.items, total };
        }
        
        // Fallback: return empty data
        console.warn("Unexpected API response structure:", response);
        return { data: [], total: 0 };
      } catch (error) {
        console.error("Failed to fetch group data:", error);
        
        // Handle JSON parsing errors
        if (error instanceof SyntaxError && error.message.includes('Unexpected token')) {
          console.error("API returned HTML instead of JSON. Check API endpoint and server status.");
          notification.error({
            message: "Lỗi kết nối",
            description: "Không thể tải dữ liệu nhóm. Vui lòng kiểm tra kết nối mạng và thử lại.",
            placement: "topRight",
            duration: 5,
          });
        }
        
        return { data: [], total: 0 };
      }
    },
    [filters] // Add filters as dependency
  );

  // Filter configuration
  const { groupFilters } = getCommonFilterConfigs();
  const filterFields = enhanceFiltersWithOptions(groupFilters, {
    functions: functionOptions, // Add dynamic function options
  });

  // Filter handlers
  const handleFilter = (filterValues: Partial<GetGroupRequest>) => {
    setFilters(filterValues);
    setReload(r => !r); // Trigger table reload
  };

  const handleClearFilter = () => {
    setFilters({});
    setReload(r => !r); // Trigger table reload
  };
console.log(getFieldOptions(!editGroup));

  return (
    <div className="p-4">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 className="text-xl font-semibold">Quản lý nhóm</h1>
        <Button type="primary" onClick={openCreateModal}>Thêm nhóm</Button>
      </div>
      <Filter
        fields={filterFields}
        onFilter={handleFilter}
        onClear={handleClearFilter}
      />
      <Table
        columns={columns}
        rowKey="groupId"
        onEdit={handleEdit}
        onDelete={handleDelete}
        onRowClick={handleRowClick}
        fetchData={fetchGroupTableData}
        defaultPageSize={10}
        reload={reload}
      />
      <Modal
        open={open}
        title={editGroup ? 'Chỉnh sửa nhóm' : 'Tạo mới nhóm'}
        footer={null}
        onCancel={closeModal}
        destroyOnHidden
        width="90%"
        style={{ maxWidth: '1200px' }}
      >
        <Form
          key={editGroup ? `edit-${editGroup.id}` : 'create'}
          schema={editGroup ? groupEditSchema : groupCreateSchema}
          defaultValues={getDefaultValues(editGroup)}
          onSubmit={handleSubmit}
          fieldOptions={getFieldOptions(!editGroup)}
          fieldLabels={groupFieldLabels}
          errorMessage={formError}
          optionalFields={editGroup ? [
            <AntForm.Item key="groupId" label={groupFieldLabels.id}>
              <Input value={editGroup.id} disabled />
            </AntForm.Item>
          ] : []}
        />
      </Modal>
      
      {/* Functions Management Modal */}
      <GroupFunctionsModal
        open={functionsModalOpen}
        loading={functionsLoading}
        functionOptions={functionOptions}
        selectedFunctions={selectedFunctions}
        onFunctionsChange={setSelectedFunctions}
        onCancel={closeFunctionsModal}
        onOk={handleUpdateFunctions}
        group={selectedGroupForFunctions}
      />

      {/* Detail Modal */}
      <Modal
        open={detailOpen}
        title="Chi tiết nhóm"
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
        ) : detailGroup ? (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label={groupFieldLabels.id}>
              {detailGroup.id}
            </Descriptions.Item>
            <Descriptions.Item label={groupFieldLabels.name}>
              {detailGroup.name}
            </Descriptions.Item>
            <Descriptions.Item label={groupFieldLabels.status}>
              {detailGroup.status === Status.Active ? 'Hoạt động' : 'Không hoạt động'}
            </Descriptions.Item>
            <Descriptions.Item label={groupFieldLabels.functions}>
              {detailGroup.functions && detailGroup.functions.length > 0 ? (
                <div>
                  {detailGroup.functions.map((fn, idx) => (
                    <span key={idx} style={{ marginRight: 6, background: '#e6f7ff', borderRadius: 4, padding: '2px 8px', display: 'inline-block', marginBottom: 4 }}>
                      {fn.name}
                    </span>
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