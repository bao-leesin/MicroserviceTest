import React from 'react';
import { Modal, Select, Button } from 'antd';
import type { SelectOption } from '@/common/interface';
import type { GroupResultDto } from '@/models/group';

interface GroupFunctionsModalProps {
  open: boolean;
  loading: boolean;
  functionOptions: SelectOption[];
  selectedFunctions: string[];
  onFunctionsChange: (functions: string[]) => void;
  onCancel: () => void;
  onOk: () => void;
  group: GroupResultDto | null;
}

const GroupFunctionsModal: React.FC<GroupFunctionsModalProps> = ({
  open,
  loading,
  functionOptions,
  selectedFunctions,
  onFunctionsChange,
  onCancel,
  onOk,
  group,
}) => {
  return (
    <Modal
      open={open}
      title="Quản lý quyền nhóm"
      onCancel={onCancel}
      footer={null} // Remove default footer
      confirmLoading={loading}
      destroyOnHidden
      width={700}
    >
      {group && (
        <div>
    
          <Select
            mode="multiple"
            style={{ width: '90%' }}
            value={selectedFunctions}
            onChange={onFunctionsChange}
            allowClear
            showSearch
            size="large"
            filterOption={(input, option) => 
              String(option?.label || '').toLowerCase().includes(input.toLowerCase())
            }
          >
            {functionOptions.map((option) => (
              <Select.Option key={option.value} value={option.value}>
                {option.label}
              </Select.Option>
            ))}
          </Select>
          
          {/* Custom footer with better positioning */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24, paddingTop: 16, borderTop: '1px solid #f0f0f0' }}>
            <Button type="primary" onClick={onOk} loading={loading}>
              Lưu
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default GroupFunctionsModal;
