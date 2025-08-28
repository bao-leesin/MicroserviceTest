import React from 'react';
import { Form, Input, Select, Button, Space, Row, Col, InputNumber, DatePicker } from 'antd';
import { SearchOutlined, ClearOutlined } from '@ant-design/icons';
import { SelectOption } from '@/common/interface';

const { RangePicker } = DatePicker;

interface FilterField {
  name: string;
  label: string;
  type: 'text' | 'select' | 'multiSelect' | 'number' | 'dateRange';
  options?: SelectOption[];
  placeholder?: string;
}

interface FilterComponentProps {
  fields: FilterField[];
  onFilter: (filters: Record<string, unknown>) => void;
  onClear: () => void;
  loading?: boolean;
}

export const Filter: React.FC<FilterComponentProps> = ({
  fields,
  onFilter,
  onClear,
  loading = false,
}) => {
  const [form] = Form.useForm();

  const handleSubmit = (values: Record<string, unknown>) => {
    // Remove empty values
    const cleanedValues = Object.fromEntries(
      Object.entries(values).filter(([, value]) => {
        if (Array.isArray(value)) {
          return value.length > 0;
        }
        return value !== undefined && value !== null && value !== '';
      })
    );
    onFilter(cleanedValues);
  };

  const handleClear = () => {
    form.resetFields();
    onClear();
  };

  const renderField = (field: FilterField) => {
    switch (field.type) {
      case 'select':
        return (
          <Select
            placeholder={field.placeholder || `Chọn ${field.label}`}
            allowClear
            showSearch
            optionFilterProp="label"
            style={{ width: '100%' }}
            options={field.options}
          />
        );
      case 'multiSelect':
        return (
          <Select
            mode="multiple"
            placeholder={field.placeholder || `Chọn ${field.label}`}
            allowClear
            showSearch
            optionFilterProp="label"
            style={{ width: '100%' }}
            options={field.options}
            maxTagCount="responsive"
          />
        );
      case 'number':
        return (
          <InputNumber
            placeholder={field.placeholder || `Nhập ${field.label}`}
            style={{ width: '100%' }}
            min={0}
          />
        );
      case 'dateRange':
        return (
          <RangePicker
            placeholder={['Từ ngày', 'Đến ngày']}
            style={{ width: '100%' }}
            format="DD/MM/YYYY"
          />
        );
      case 'text':
      default:
        return (
          <Input
            placeholder={field.placeholder || `Nhập ${field.label}`}
            allowClear
          />
        );
    }
  };

  return (
    <div style={{ 
      background: '#fafafa', 
      padding: '16px', 
      marginBottom: '16px', 
      borderRadius: '6px',
      border: '1px solid #d9d9d9'
    }}>
      <Form
        form={form}
        onFinish={handleSubmit}
        layout="vertical"
      >
        <Row gutter={[16, 16]}>
          {fields.map((field) => (
            <Col key={field.name} xs={24} sm={12} md={8} lg={6}>
              <Form.Item
                name={field.name}
                label={field.label}
                style={{ marginBottom: 0 }}
              >
                {renderField(field)}
              </Form.Item>
            </Col>
          ))}
        </Row>
        <Row style={{ marginTop: '16px' }}>
          <Col span={24}>
            <Space>
              <Button 
                type="primary" 
                htmlType="submit" 
                icon={<SearchOutlined />}
                loading={loading}
              >
                Tìm kiếm
              </Button>
              <Button 
                onClick={handleClear}
                icon={<ClearOutlined />}
              >
                Xóa bộ lọc
              </Button>
            </Space>
          </Col>
        </Row>
      </Form>
    </div>
  );
};
