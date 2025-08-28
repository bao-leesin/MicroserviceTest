import React, { useState, useEffect } from "react";
import { Button, notification, Space, Switch, Modal, Input, Select } from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined } from "@ant-design/icons";
import { z } from "zod";
import { Status, UserRole } from "@/common/constants";
import { userApi } from "@/apis/user";
import { groupApi } from "@/apis/group";
import { commonApi } from "@/apis/common";
import { categoryApi } from "@/apis/category";
import { productApi } from "@/apis/product";
import { UserResultDto, GetUsersRequest } from "@/models/user";
import { SelectOption } from "@/utils/module/selectOption";
import { formatDateTime } from "@/utils/apiHelpers";
import { userCreateSchema, userEditSchema } from "@/utils/zodHelpers";
import { userRoleOptions, statusOptions } from "@/utils/enumHelpers";
import { UserGroupInfoModal } from "./UserGroupInfoModal";
import { Table } from "@/components/Table";
import { FilterComponent } from "@/components/FilterComponent";
import { Form } from "@/components/Form";

interface DetailUser extends UserResultDto {
  // Additional fields for display
  [key: string]: any;
}

export default function UserPage() {
  const [users, setUsers] = useState<UserResultDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<UserResultDto | null>(null);
  const [detailUser, setDetailUser] = useState<DetailUser | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [groupEditModal, setGroupEditModal] = useState<{
    open: boolean;
    user: UserResultDto | null;
  }>({ open: false, user: null });
  const [groupOptions, setGroupOptions] = useState<SelectOption[]>([]);
  const [provinceOptions, setProvinceOptions] = useState<SelectOption[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<SelectOption[]>([]);
  const [productOptions, setProductOptions] = useState<SelectOption[]>([]);

  const fetchUsers = async (params: Partial<GetUsersRequest> = {}) => {
    setLoading(true);
    try {
      const response = await userApi.searchUsers({
        page: currentPage,
        pageSize,
        ...params,
      });

      if (response.data) {
        const responseData = response.data as any;
        const items = responseData.items || responseData.data || [];
        const totalCount = responseData.total || responseData.totalCount || 0;

        setUsers(items);
        setTotal(totalCount);
      }
    } catch (error) {
      console.error("Failed to fetch users:", error);
      notification.error({
        message: "Lỗi",
        description: "Không thể tải danh sách người dùng. Vui lòng thử lại.",
        placement: "topRight",
        duration: 3,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFilter = (filterValues: Partial<GetUsersRequest>) => {
    setCurrentPage(1);
    fetchUsers(filterValues);
  };

  const handleClearFilter = () => {
    setCurrentPage(1);
    fetchUsers();
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditUser(null);
  };

  const openCreateModal = () => {
    setEditUser(null);
    setModalOpen(true);

    const fetchCategories = async () => {
      try {
        const categoryRes = await categoryApi.searchCategories({ page: 1, pageSize: 100 });
        const categoryData = categoryRes.data as any;
        const categoryItems = categoryData.items || categoryData.data || [];
        setCategoryOptions(
          categoryItems.map((cat: any) => ({
            label: cat.name || "",
            value: cat.id || "",
          }))
        );
      } catch (error) {
        console.error("Failed to fetch categories:", error);
      }
    };

    const fetchProducts = async () => {
      try {
        const productRes = await productApi.searchProducts({ page: 1, pageSize: 100 });
        const productData = productRes.data as any;
        const productItems = productData.items || productData.data || [];
        setProductOptions(
          productItems.map((prod: any) => ({
            label: prod.name || "",
            value: prod.id || "",
          }))
        );
      } catch (error) {
        console.error("Failed to fetch products:", error);
      }
    };

    fetchCategories();
    fetchProducts();
  };

  const handleRowClick = async (user: UserResultDto) => {
    setDetailLoading(true);
    setDetailOpen(true);

    try {
      const response = await userApi.getUserById(user.id);

      // Handle response structure
      let detailData: UserResultDto;

      if (response.data) {
        // Check if response has nested structure
        if (response.data.data) {
          detailData = response.data.data as UserResultDto;
        } else {
          detailData = response.data as UserResultDto;
        }
        setDetailUser(detailData);
      } else {
        throw new Error("No data received");
      }
    } catch (error) {
      console.error("Failed to fetch user detail:", error);
      notification.error({
        message: "Lỗi",
        description: "Không thể tải chi tiết người dùng. Vui lòng thử lại.",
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
    setDetailUser(null);
  };

  // Helper to generate form default values
  const getDefaultValues = (user: UserResultDto | null) => {
    if (user) {
      return {
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        companyName: user.companyName || "",
        address: user.address || "",
        province: String(user.province || ""), // Ensure province is always a string
        taxCode: user.taxCode || "",
      };
    }
    return {
      id: "",
      name: "",
      companyName: "",
      email: "",
      phone: "",
      address: "",
      province: "",
      taxCode: "",
      status: Status.Active,
      id: "",
      role: UserRole.Admin,
    };
  };

  // Common field options
  const fieldOptions = {
    role: userRoleOptions,
    id: groupOptions,
    province: provinceOptions,
    status: statusOptions,
    categories: categoryOptions,
  };

  // Fetch group options
  useEffect(() => {
    fetchOptions(
      () => groupApi.searchGroups({ page: 1, pageSize: 100 }),
      setGroupOptions,
      "name",
      "id",
      "groups"
    );
  }, []);

  // Fetch province options
  useEffect(() => {
    const fetchProvinceOptions = async () => {
      try {
        const res = await commonApi.searchProvinces({ page: 1, pageSize: 100 });
        const response = res.data as unknown;
        const directResponse = response as { items: Record<string, unknown>[] };

        if (directResponse?.items) {
          // Ensure province values are strings for proper matching
          const options = directResponse.items.map((item) => ({
            label: String(item.name || ""),
            value: String(item.code || ""), // Ensure code is string
          }));
          setProvinceOptions(options);
        }
      } catch (error) {
        console.error("Failed to fetch province options:", error);
      }
    };

    fetchProvinceOptions();
  }, []);

  const fetchOptions = async (
    apiCall: () => Promise<{ data: unknown }>,
    setter: (options: SelectOption[]) => void,
    labelKey: string,
    valueKey: string,
    entityName: string
  ) => {
    try {
      const response = await apiCall();
      const responseData = response.data as any;
      const items = responseData.items || responseData.data || [];

      const options = items.map((item: any) => ({
        label: String(item[labelKey] || ""),
        value: String(item[valueKey] || ""),
      }));

      setter(options);
    } catch (error) {
      console.error(`Failed to fetch ${entityName}:`, error);
    }
  };

  const handleEdit = (user: UserResultDto) => {
    setEditUser(user);
    setModalOpen(true);
  };

  const handleDelete = async (user: UserResultDto) => {
    try {
      await userApi.deleteUser(user.id);
      notification.success({
        message: "Thành công",
        description: "Xóa người dùng thành công.",
        placement: "topRight",
        duration: 3,
      });
      fetchUsers();
    } catch (error) {
      console.error("Failed to delete user:", error);
      notification.error({
        message: "Lỗi",
        description: "Không thể xóa người dùng. Vui lòng thử lại.",
        placement: "topRight",
        duration: 3,
      });
    }
  };

  const handleSubmit = async (
    values: Partial<z.infer<typeof userCreateSchema>> &
      Partial<z.infer<typeof userEditSchema>>
  ) => {
    try {
      if (editUser) {
        // Update existing user
        const contactPayload = {
          id: editUser.id,
          name: values.name || "",
          email: values.email || "",
          phone: values.phone || "",
          companyName: values.companyName || "",
          address: values.address || "",
          province: values.province || "",
          taxCode: values.taxCode || "",
        };

        const updateResponse = await userApi.updateContact(editUser.id, contactPayload);

        if (updateResponse.data) {
          notification.success({
            message: "Thành công",
            description: "Cập nhật thông tin người dùng thành công.",
            placement: "topRight",
            duration: 3,
          });
          closeModal();
          fetchUsers();
        }
      } else {
        // Create new user
        const createPayload = {
          id: values.id || "",
          name: values.name || "",
          email: values.email || "",
          phone: values.phone || "",
          companyName: values.companyName || "",
          address: values.address || "",
          province: values.province || "",
          taxCode: values.taxCode || "",
          status: values.status || Status.Active,
          id: values.id || "",
          role: values.role || UserRole.Admin,
          password: values.password || "",
        };

        const createResponse = await userApi.createUser(createPayload);

        if (createResponse.data) {
          notification.success({
            message: "Thành công",
            description: "Tạo người dùng mới thành công.",
            placement: "topRight",
            duration: 3,
          });
          closeModal();
          fetchUsers();
        }
      }
    } catch (error) {
      console.error("Failed to submit user:", error);
      notification.error({
        message: "Lỗi",
        description: "Không thể lưu thông tin người dùng. Vui lòng thử lại.",
        placement: "topRight",
        duration: 3,
      });
    }
  };

  const handleToggleStatus = async (user: UserResultDto) => {
    try {
      userApi.updateStatus(user.id, {
        status: user.status === Status.Active ? Status.Inactive : Status.Active,
      });
      notification.success({
        message: "Thành công",
        description: "Cập nhật trạng thái người dùng thành công.",
        placement: "topRight",
        duration: 3,
      });
      fetchUsers();
    } catch (error) {
      console.error("Failed to toggle user status:", error);
      notification.error({
        message: "Lỗi",
        description: "Không thể cập nhật trạng thái người dùng. Vui lòng thử lại.",
        placement: "topRight",
        duration: 3,
      });
    }
  };

  const handleOpenGroupEdit = (user: UserResultDto) => {
    setSelectedGroupId(user.id);
    setGroupEditModal({ open: true, user });
  };

  const handleGroupEditSubmit = async (newGroupId: string) => {
    try {
      userApi.updateGroupId(groupEditModal.user!.id, {
        id: Number(newGroupId),
      });
      notification.success({
        message: "Thành công",
        description: "Cập nhật nhóm người dùng thành công.",
        placement: "topRight",
        duration: 3,
      });
      setGroupEditModal({ open: false, user: null });
      fetchUsers();
    } catch (error) {
      console.error("Failed to update user group:", error);
      notification.error({
        message: "Lỗi",
        description: "Không thể cập nhật nhóm người dùng. Vui lòng thử lại.",
        placement: "topRight",
        duration: 3,
      });
    }
  };

  const handleToggleRole = async (user: UserResultDto, newRole: UserRole) => {
    try {
      userApi.updateRole(user.id, {
        role: newRole,
      });
      notification.success({
        message: "Thành công",
        description: "Cập nhật vai trò người dùng thành công.",
        placement: "topRight",
        duration: 3,
      });
      fetchUsers();
    } catch (error) {
      console.error("Failed to toggle user role:", error);
      notification.error({
        message: "Lỗi",
        description: "Không thể cập nhật vai trò người dùng. Vui lòng thử lại.",
        placement: "topRight",
        duration: 3,
      });
    }
  };

  const [selectedGroupId, setSelectedGroupId] = useState<string>("");

  useEffect(() => {
    fetchUsers();
  }, [currentPage, pageSize]);

  const columns = [
    {
      title: "ID",
      dataIndex: "id",
      key: "id",
      width: 80,
    },
    {
      title: "Tên",
      dataIndex: "name",
      key: "name",
      width: 150,
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      width: 200,
    },
    {
      title: "Số điện thoại",
      dataIndex: "phone",
      key: "phone",
      width: 120,
    },
    {
      title: "Công ty",
      dataIndex: "companyName",
      key: "companyName",
      width: 150,
    },
    {
      title: "Nhóm",
      dataIndex: "groupId",
      key: "groupId",
      width: 120,
      render: (id: number) => (
        <span>
          {groupOptions.find((g) => g.value === groupId)?.label ||
            groupId}
        </span>
      ),
    },
    {
      title: "Vai trò",
      dataIndex: "role",
      key: "role",
      width: 100,
      render: (role: UserRole) => (
        <Select
          value={role}
          style={{ width: 100 }}
          onChange={(newRole) => handleToggleRole(users.find(u => u.id === users.find(u => u.role === role)?.id)!, newRole)}
        >
          {userRoleOptions.map((option) => (
            <Select.Option key={option.value} value={option.value}>
              {option.label}
            </Select.Option>
          ))}
        </Select>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      width: 100,
      render: (status: Status, record: UserResultDto) => (
        <Switch
          checked={status === Status.Active}
          onChange={() => handleToggleStatus(record)}
        />
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 200,
      render: (record: UserResultDto) => (
        <Space>
          <Button
            type="text"
            icon={<EyeOutlined />}
            onClick={() => handleRowClick(record)}
            title="Xem chi tiết"
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
            title="Chỉnh sửa"
          />
          <Button
            type="text"
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record)}
            title="Xóa"
            danger
          />
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Quản lý người dùng</h1>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={openCreateModal}
        >
          Thêm người dùng
        </Button>
      </div>

      <FilterComponent
        onFilter={handleFilter}
        onClear={handleClearFilter}
        fields={[
          { name: "name", label: "Tên", type: "text" },
          { name: "email", label: "Email", type: "text" },
          { name: "phone", label: "Số điện thoại", type: "text" },
          { name: "companyName", label: "Công ty", type: "text" },
          { name: "groupId", label: "Nhóm", type: "select", options: groupOptions },
          { name: "status", label: "Trạng thái", type: "select", options: statusOptions },
          { name: "role", label: "Vai trò", type: "select", options: userRoleOptions },
        ]}
      />

      <Table
        columns={columns}
        dataSource={users}
        loading={loading}
        pagination={{
          current: currentPage,
          pageSize: pageSize,
          total: total,
          onChange: (page, size) => {
            setCurrentPage(page);
            setPageSize(size);
          },
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total, range) =>
            `${range[0]}-${range[1]} của ${total} người dùng`,
        }}
        rowKey="id"
      />

      {/* Create/Edit Modal */}
      <Modal
        title={editUser ? "Chỉnh sửa người dùng" : "Thêm người dùng mới"}
        open={modalOpen}
        onCancel={closeModal}
        footer={null}
        width={800}
        key={editUser ? `edit-${editUser.id}` : "create"}
      >
        <Form
          schema={editUser ? userEditSchema : userCreateSchema}
          onSubmit={handleSubmit}
          defaultValues={getDefaultValues(editUser)}
          fieldOptions={fieldOptions}
          submitText={editUser ? "Cập nhật" : "Tạo"}
        />
      </Modal>

      {/* Detail Modal */}
      <Modal
        title="Chi tiết người dùng"
        open={detailOpen}
        onCancel={closeDetailModal}
        footer={null}
        width={600}
        confirmLoading={detailLoading}
      >
        {detailUser && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <strong>ID:</strong> {detailUser.id}
              </div>
              <div>
                <strong>Tên:</strong> {detailUser.name}
              </div>
              <div>
                <strong>Email:</strong> {detailUser.email}
              </div>
              <div>
                <strong>Số điện thoại:</strong> {detailUser.phone}
              </div>
              <div>
                <strong>Công ty:</strong> {detailUser.companyName}
              </div>
              <div>
                <strong>Địa chỉ:</strong> {detailUser.address || "Không có"}
              </div>
              <div>
                <strong>Tỉnh/Thành:</strong>{" "}
                {provinceOptions.find((p) => p.value === detailUser.province)
                  ?.label || detailUser.province}
              </div>
              <div>
                <strong>Mã số thuế:</strong> {detailUser.taxCode || "Không có"}
              </div>
              <div>
                <strong>Trạng thái:</strong>{" "}
                {detailUser.status === Status.Active
                  ? "Hoạt động"
                  : "Không hoạt động"}
              </div>
              <div>
                <strong>Nhóm:</strong>{" "}
                {groupOptions.find((g) => g.value === detailUser.id)
                  ?.label || detailUser.id}
              </div>
              <div>
                <strong>Vai trò:</strong>{" "}
                {userRoleOptions.find((r) => r.value === detailUser.role)
                  ?.label || detailUser.role}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Group Edit Modal */}
      <UserGroupInfoModal
        open={groupEditModal.open}
        onCancel={() => setGroupEditModal({ open: false, user: null })}
        onSubmit={handleGroupEditSubmit}
        user={groupEditModal.user}
        selectedGroupId={selectedGroupId}
        setSelectedGroupId={setSelectedGroupId}
      />
    </div>
  );
}
