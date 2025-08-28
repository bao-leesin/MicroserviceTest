import React, { useEffect, useState } from 'react';
import { Modal, Select, Tag, Button } from 'antd';
import type { SelectOption } from '@/common/interface';
import type { UserResultDto } from '@/models/user';
import { groupApi } from '@/apis/group';

interface UserGroupInfoModalProps {
  open: boolean;
  loading: boolean;
  groupOptions: SelectOption[];
  selectedGroupId?: string;
  onGroupChange: (id: string) => void;
  onCancel: () => void;
  onOk: () => void;
  user: UserResultDto | null;
}

const UserGroupInfoModal: React.FC<UserGroupInfoModalProps> = ({
  open,
  loading,
  groupOptions,
  selectedGroupId,
  onGroupChange,
  onCancel,
  onOk,
  user,
}) => {
  const [selectedGroupFunctions, setSelectedGroupFunctions] = useState<{ name: string }[] | undefined>(undefined);
  const [functionsLoading, setFunctionsLoading] = useState(false);

  useEffect(() => {
    if (!selectedGroupId) {
      setSelectedGroupFunctions(undefined);
      return;
    }
    if (selectedGroupId === user?.id) {
      setSelectedGroupFunctions(user?.groupInfo?.functions);
      return;
    }
    setFunctionsLoading(true);
    groupApi.getGroupById(selectedGroupId)
      .then(res => {
        setSelectedGroupFunctions(res.data.functions);
      })
      .catch(() => setSelectedGroupFunctions(undefined))
      .finally(() => setFunctionsLoading(false));
  }, [selectedGroupId, user]);

  return (
    <Modal
      open={open}
      title="Chỉnh sửa nhóm người dùng"
      onCancel={onCancel}
      footer={null} // Remove default footer
      confirmLoading={loading}
      destroyOnHidden
      width={700}
    >
      <div style={{ marginTop: 24, fontSize: 16 }}>
        <Select
          id="group-edit-select"
          style={{ width: '90%', fontSize: 16 }}
          options={groupOptions}
          value={selectedGroupId}
          onChange={onGroupChange}
          disabled={loading}
          size="large"
        />
      </div>
      <div style={{ marginTop: 32, minHeight: 64 }}>
        <div style={{ marginBottom: 8, fontWeight: 500, fontSize: 16 }}>Quyền nhóm hiện tại:</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {functionsLoading ? (
            <span style={{ color: '#aaa', fontSize: 16 }}>Đang tải...</span>
          ) : Array.isArray(selectedGroupFunctions) && selectedGroupFunctions.length > 0 ? (
            selectedGroupFunctions.map((fn, idx) => (
              <Tag key={idx} color="blue" style={{ fontSize: 14, padding: '6px 12px' }}>{fn.name}</Tag>
            ))
          ) : (
            <span style={{ color: '#aaa', fontSize: 16 }}>Không có quyền</span>
          )}
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24 }}>
        <Button type="primary" onClick={onOk} loading={loading}>Lưu</Button>
      </div>
    </Modal>
  );
};

export default UserGroupInfoModal;
