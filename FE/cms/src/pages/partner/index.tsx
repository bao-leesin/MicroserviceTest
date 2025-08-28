import { Table } from "@/components/Table";
import { Filter } from '@/components';
import { useState, useCallback } from "react";
import { ColumnsType } from "antd/es/table";
import {
  PartnerResultDto,
  CreatePartnerDto,
  UpdatePartnerDto,
  GetPartnerRequest,
} from "@/models/partner";
import { partnerApi } from "@/apis/partner";
import { Button, Modal, Spin, Descriptions, notification } from "antd";
import { z } from "zod";
import { Form } from "@/components/Form";
import { partnerFieldLabels } from "@/locales/vi";
import { handleSimpleApiCall, handleApiResponse } from "@/utils/apiHelpers";
import { getCommonFilterConfigs, enhanceFiltersWithOptions } from '@/utils/filterHelpers';

const partnerCreateSchema = z.object({
  id: z.string().min(1, "Mã đối tác là bắt buộc"),
  name: z.string().min(1, "Tên đối tác là bắt buộc"),
  partnerEmail: z.string().email("Email không hợp lệ"),
  partnerPhone: z
    .string()
    .min(1, "Số điện thoại là bắt buộc")
    .regex(
      /^(\+84|84|0)(3|5|7|8|9)\d{8}$/,
      "Số điện thoại không hợp lệ. Vui lòng nhập số điện thoại Việt Nam (10-11 số)"
    ),
  partnerAddress: z.string(),
});

const partnerEditSchema = partnerCreateSchema.omit({
  id: true, // partnerId is not required for edit schema
});

export default function PartnerPage() {
  const [open, setOpen] = useState(false);
  const [editPartner, setEditPartner] = useState<PartnerResultDto | null>(null);
  const [reload, setReload] = useState(false);
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const [filters, setFilters] = useState<Partial<GetPartnerRequest>>({});
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailPartner, setDetailPartner] = useState<PartnerResultDto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Common modal close/reset logic
  const closeModal = () => {
    setOpen(false);
    setEditPartner(null);
    setFormError(undefined);
  };

  // Common modal open for create
  const openCreateModal = () => {
    setEditPartner(null);
    setFormError(undefined);
    setOpen(true);
  };

  // Detail modal handlers
  const handleRowClick = async (partner: PartnerResultDto) => {
    setDetailLoading(true);
    setDetailOpen(true);
    
    try {
      const response = await partnerApi.getPartnerById(partner.id);
      
      // Handle response structure
      let detailData: PartnerResultDto;
      
      if (response.data) {
        // Check if response has nested structure
        if (response.data.data) {
          detailData = response.data.data as PartnerResultDto;
        } else {
          detailData = response.data as PartnerResultDto;
        }
        setDetailPartner(detailData);
      } else {
        throw new Error('No data received');
      }
    } catch (error) {
      console.error('Failed to fetch partner detail:', error);
      notification.error({
        message: "Lỗi",
        description: "Không thể tải chi tiết đối tác. Vui lòng thử lại.",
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
    setDetailPartner(null);
  };

  const handleEdit = (partner: PartnerResultDto) => {
    setEditPartner(partner);
    setFormError(undefined);
    setOpen(true);
  };

  const handleDelete = async (partner: PartnerResultDto) => {
    await handleSimpleApiCall(
      () => partnerApi.deletePartner(partner.id),
      "Xóa đối tác thành công!",
      () => setReload((r) => !r)
    );
  };

  const handleSubmit = async (
    values:
      | z.infer<typeof partnerCreateSchema>
      | z.infer<typeof partnerEditSchema>
  ) => {
    try {
      setFormError(undefined);

      if (editPartner) {
        const updatePayload: UpdatePartnerDto = {
          id: editPartner.id, // Use existing partnerId
          name: values.name,
          partnerPhone: values.partnerPhone,
          partnerEmail: values.partnerEmail,
          partnerAddress: values.partnerAddress,
        };
        const updateResponse = await partnerApi.updatePartner(editPartner.id, updatePayload);
        handleApiResponse(
          updateResponse,
          "Cập nhật đối tác thành công!",
          "Cập nhật đối tác thất bại!",
          () => {
            setReload((r) => !r);
            closeModal();
          },
          (error) => setFormError(error)
        );
      } else {
        const createPayload: CreatePartnerDto = {
          id: "partnerId" in values ? values.id : "", // Ensure partnerId exists
          name: values.name,
          partnerPhone: values.partnerPhone,
          partnerEmail: values.partnerEmail,
          partnerAddress: values.partnerAddress,
        };
        const createResponse = await partnerApi.createPartner(createPayload);
        handleApiResponse(
          createResponse,
          "Tạo đối tác thành công!",
          "Tạo đối tác thất bại!",
          () => {
            setReload((r) => !r);
            closeModal();
          },
          (error) => setFormError(error)
        );
      }
    } catch (error: unknown) {
      let errorMessage = "Lưu đối tác thất bại!";

      try {
        const err = error as Record<string, unknown>;
        const responseData = err?.response as Record<string, unknown>;
        errorMessage = (responseData?.message as string) || errorMessage;
      } catch {
        // Use default message if extraction fails
      }

      setFormError(errorMessage);
      console.error("Failed to save partner:", error);
    }
  };

  // Fetch data for partner table
  const fetchPartnerTableData = useCallback(async ({
    page,
    pageSize,
  }: {
    page: number;
    pageSize: number;
  }) => {
    const res = await partnerApi.getPartners({ 
      page, 
      pageSize,
      ...filters
    });
    return { data: res.data.items, total: res.data.total };
  }, [filters]);

  const columns: ColumnsType<PartnerResultDto> = [
    { title: partnerFieldLabels.id, dataIndex: "partnerId" },
    { title: partnerFieldLabels.name, dataIndex: "partnerName" },
    { title: partnerFieldLabels.partnerPhone, dataIndex: "partnerPhone" },
    { title: partnerFieldLabels.partnerEmail, dataIndex: "partnerEmail" },
    { title: partnerFieldLabels.partnerAddress, dataIndex: "partnerAddress" },
  ];

  // Filter configuration
  const { partnerFilters } = getCommonFilterConfigs();
  const enhancedFilters = enhanceFiltersWithOptions(partnerFilters, {});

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
        <h1 className="text-xl font-semibold">Quản lý đối tác</h1>
        <Button type="primary" onClick={openCreateModal}>Thêm đối tác</Button>
      </div>
      
      <Filter
        fields={enhancedFilters}
        onFilter={handleFilter}
        onClear={handleClearFilter}
      />
      
      <Table
        columns={columns}
        rowKey="partnerId"
        onEdit={handleEdit}
        onDelete={handleDelete}
        onRowClick={handleRowClick}
        fetchData={fetchPartnerTableData}
        defaultPageSize={10}
        reload={reload}
      />
      <Modal
        open={open}
        title={editPartner ? "Chỉnh sửa đối tác" : "Tạo mới đối tác"}
        footer={null}
        onCancel={closeModal}
        destroyOnHidden
        width="90%"
        style={{ maxWidth: "1200px" }}
      >
        <Form
          schema={editPartner ? partnerEditSchema : partnerCreateSchema} // Use appropriate schema
          defaultValues={
            editPartner || {
              id: "",
              name: "",
              partnerPhone: "",
              partnerEmail: "",
              partnerAddress: "",
            }
          }
          onSubmit={handleSubmit}
          fieldLabels={partnerFieldLabels}
          errorMessage={formError}
        />
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={detailOpen}
        title="Chi tiết đối tác"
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
        ) : detailPartner ? (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label={partnerFieldLabels.id}>
              {detailPartner.id}
            </Descriptions.Item>
            <Descriptions.Item label={partnerFieldLabels.name}>
              {detailPartner.name}
            </Descriptions.Item>
            <Descriptions.Item label={partnerFieldLabels.partnerEmail}>
              {detailPartner.partnerEmail}
            </Descriptions.Item>
            <Descriptions.Item label={partnerFieldLabels.partnerPhone}>
              {detailPartner.partnerPhone}
            </Descriptions.Item>
            <Descriptions.Item label={partnerFieldLabels.partnerAddress}>
              {detailPartner.partnerAddress || 'Không có'}
            </Descriptions.Item>
          </Descriptions>
        ) : null}
      </Modal>
    </div>
  );
}
