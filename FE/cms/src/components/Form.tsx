import { SelectOption } from '@/common/interface';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Form as AntForm, Button, Col, Input, Row, Select, DatePicker, InputNumber } from 'antd';
import { cloneElement } from 'react';
import { Controller, SubmitHandler, useForm, DefaultValues } from 'react-hook-form';
import { z, ZodArray, ZodEnum, ZodNativeEnum, ZodObject, ZodRawShape, ZodTypeAny } from 'zod';
import dayjs from 'dayjs';


interface FieldOptions {
  [fieldName: string]: SelectOption[];
}

interface FieldConfig {
  precision?: number;
  min?: number;
  max?: number;
  step?: number;
}

interface FieldConfigs {
  [fieldName: string]: FieldConfig;
}

interface FormProps<T extends ZodObject<ZodRawShape>> {
  schema: T;
  defaultValues?: object;
  onSubmit: SubmitHandler<z.infer<T>>;
  fieldOptions?: FieldOptions;
  fieldLabels?: Partial<Record<string, string>>;
  fieldConfigs?: FieldConfigs; // New prop for field-specific configurations
  loading?: boolean;
  optionalFields?: React.ReactNode[];
  layout?: 'single' | 'two-column' | 'auto'; // Layout options
  errorMessage?: string; // Add this to display API error messages
}

export function Form<T extends ZodObject<ZodRawShape>>({
  schema, 
  defaultValues, 
  onSubmit, 
  fieldOptions = {},
  fieldLabels = {},
  fieldConfigs = {}, // Add the new prop
  loading = false,
  optionalFields = [],
  layout = 'auto', // Default to auto layout
  errorMessage, // Add this parameter
}: FormProps<T>) {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<T>>({
    resolver: zodResolver(schema),
    defaultValues: defaultValues as DefaultValues<z.infer<T>>,
  });

  // Use .shape (getter) for type safety
  const shape = schema.shape;
  const usedFields = Object.keys(shape) as (keyof z.infer<T>)[];

  // Custom submit handler - no transformations needed, values are already in correct format
  const handleFormSubmit = (values: z.infer<T>) => {
    onSubmit(values);
  };

  // Determine layout based on field count and layout prop
  const getColumnSpan = () => {
    const fieldCount = usedFields.length;
    
    if (layout === 'single') return 24;
    if (layout === 'two-column') return 12;
    
    // Auto layout logic
    if (fieldCount <= 4) return 24; // Single column for few fields
    if (fieldCount <= 8) return 12; // Two columns for medium number of fields
    return 8; // Three columns for many fields
  };

  const columnSpan = getColumnSpan();

  // Helper to get Zod type for a field
  const getZodField = (field: string): ZodTypeAny | undefined => {
    return shape?.[field];
  };

  // Helper function to unwrap optional types - centralized to avoid duplication
  const unwrapOptional = (field: ZodTypeAny | undefined): ZodTypeAny | undefined => {
    if (field?._def?.typeName === 'ZodOptional') {
      return field._def.innerType;
    }
    return field;
  };

  // Helper function to check if a field is required
  const isFieldRequired = (fieldName: string): boolean => {
    const zodField = getZodField(fieldName);
    // If the field is wrapped in ZodOptional, it's not required
    return zodField?._def?.typeName !== 'ZodOptional';
  };

  // Helper function to render label with required icon
  const renderLabel = (fieldName: string): React.ReactNode => {
    const baseLabel = fieldLabels[fieldName] || fieldName.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
    const required = isFieldRequired(fieldName);
    
    if (required) {
      return (
        <span>
          <span style={{ color: '#ff4d4f', marginRight: '4px' }}>*</span>
          {baseLabel}
        </span>
      );
    }
    
    return baseLabel;
  };

  // Helper to get field type for better organization
  const getFieldType = (fieldName: string, zodField: ZodTypeAny | undefined, options: SelectOption[]) => {
    const actualField = unwrapOptional(zodField);
    
    // Priority 1: Custom field options provided - this should override enum detection
    if (options.length > 0) return 'select';
    
    // Priority 2: Zod type-based detection
    if (actualField instanceof ZodArray) {
      // If array has options, treat as select; otherwise as tags input
      return options.length > 0 ? 'select' : 'array';
    }
    if (actualField instanceof ZodEnum || actualField instanceof ZodNativeEnum) return 'enum';
    
    const isNumberField = actualField?._def?.typeName === 'ZodNumber' || 
                         (actualField?._def?.innerType?._def?.typeName === 'ZodNumber');
    if (isNumberField) return 'number';
    
    // Priority 3: Field name-based detection
    const lowerFieldName = fieldName.toLowerCase();
    if (lowerFieldName.includes('date') || lowerFieldName.includes('time')) return 'datetime';
    if (lowerFieldName.includes('password')) return 'password';
    if (lowerFieldName.includes('email')) return 'email';
    
    // Default
    return 'text';
  };

  // Helper to handle number type conversion for select options
  const handleSelectValueConversion = (value: string | number, options: SelectOption[]) => {
    if (typeof value === 'number') {
      return value;
    }
    
    if (options.length > 0) {
      const firstValue = options[0].value;
      const shouldConvertToNumber = typeof firstValue === 'number' || 
        (!isNaN(Number(firstValue)) && String(firstValue).trim() !== '');
      
      if (shouldConvertToNumber) {
        const numValue = typeof value === 'string' ? parseInt(value, 10) : value;
        return isNaN(numValue) ? value : numValue;
      }
    }
    
    return value;
  };

  const renderInput = (field: keyof z.infer<T>) => {
    const fieldName = String(field);
    const zodField = getZodField(fieldName);
    const options = fieldOptions[fieldName] || [];
    const fieldType = getFieldType(fieldName, zodField, options);
    const actualZodField = unwrapOptional(zodField);
    
    switch (fieldType) {
      case 'select':
        // Check if this is an array field with options
        if (actualZodField instanceof ZodArray) {
          return (
            <Select 
              mode="multiple" 
              allowClear
              loading={loading}
              showSearch
              filterOption={(input, option) => 
                String(option?.label || '').toLowerCase().includes(input.toLowerCase())
              }
              maxTagCount="responsive"
            >
              {options.map((option) => (
                <Select.Option key={option.value} value={option.value}>
                  {option.label}
                </Select.Option>
              ))}
            </Select>
          );
        }
        
        // Regular single select
        return (
          <Select 
            loading={loading}
            showSearch
            filterOption={(input, option) => 
              String(option?.label || '').toLowerCase().includes(input.toLowerCase())
            }
            optionFilterProp="label"
          >
            {options.map((option) => (
              <Select.Option key={option.value} value={option.value} label={option.label}>
                {option.label}
              </Select.Option>
            ))}
          </Select>
        );
        
      case 'enum': {
        const enumOptions = actualZodField instanceof ZodEnum
          ? actualZodField.options
          : Object.values((actualZodField as ZodNativeEnum<Record<string, string>>)._def.values);
        
        return (
          <Select loading={loading}>
            {enumOptions.map((opt: string) => (
              <Select.Option key={opt} value={opt}>{opt}</Select.Option>
            ))}
          </Select>
        );
      }
      
      case 'array': {
        const element = (actualZodField as ZodArray<ZodTypeAny>).element;
        if (element instanceof z.ZodString) {
          // If no options provided, allow users to input custom tags
          if (options.length === 0) {
            return (
              <Select 
                mode="tags" 
                allowClear
                loading={loading}
                showSearch={false}
                tokenSeparators={[',']}
                style={{ width: '100%' }}
                styles={{ popup: { root: { display: 'none' } } }} // Hide dropdown for pure tags input (new API)
                maxTagCount="responsive"
              />
            );
          }
          
          // If options are provided, use them
          return (
            <Select 
              mode="multiple" 
              allowClear
              loading={loading}
              showSearch
              filterOption={(input, option) => 
                String(option?.label || '').toLowerCase().includes(input.toLowerCase())
              }
              maxTagCount="responsive"
            >
              {options.map((option) => (
                <Select.Option key={option.value} value={option.value}>
                  {option.label}
                </Select.Option>
              ))}
            </Select>
          );
        }
        return <Input />;
      }
      
      case 'number': {
        const config = fieldConfigs[fieldName] || {};
        return (
          <InputNumber
            style={{ width: '100%' }}
            min={config.min ?? 0}
            max={config.max}
            step={config.step}
            precision={config.precision ?? 0}
          />
        );
      }
      
      case 'datetime':
        return (
          <DatePicker
            showTime
            format="DD/MM/YYYY HH:mm:ss"
            style={{ width: '100%' }}
          />
        );
        
      case 'password':
        return <Input.Password />;
        
      case 'email':
        return <Input type="email" />;
        
      case 'text':
      default:
        return <Input />;
    }
  };

  // Helper to render field with proper value handling
  const renderFieldWithController = (
    controllerField: {
      value: unknown;
      onChange: (value: unknown) => void;
      onBlur: () => void;
      name: string;
    },
    inputElement: React.ReactElement,
    fieldName: string,
    zodField: ZodTypeAny | undefined,
    options: SelectOption[]
  ) => {
    const actualZodField = unwrapOptional(zodField);
    const fieldType = getFieldType(fieldName, zodField, options);
    
    switch (fieldType) {
      case 'number':
        return cloneElement(inputElement, {
          value: controllerField.value ?? undefined,
          onChange: (value: number | null) => {
            controllerField.onChange(value ?? 0);
          },
        });
        
      case 'datetime':
        return cloneElement(inputElement, {
          value: controllerField.value ? dayjs(controllerField.value as string) : null,
          onChange: (date: dayjs.Dayjs | null) => {
            const isoDate = date ? date.toISOString() : '';
            controllerField.onChange(isoDate);
          },
        });
        
      case 'enum':
        return cloneElement(inputElement, {
          ...controllerField,
          onChange: (value: string | number) => {
            controllerField.onChange(handleSelectValueConversion(value, options));
          },
          value: controllerField.value !== undefined && controllerField.value !== null ? controllerField.value : '',
        });
        
      case 'select':
        // Check if this is an array field
        if (actualZodField instanceof ZodArray) {
          return cloneElement(inputElement, {
            ...controllerField,
            onChange: (value: string[]) => {
              // Ensure value is always an array for multi-select
              const arrayValue = Array.isArray(value) ? value : [];
              controllerField.onChange(arrayValue);
            },
            value: Array.isArray(controllerField.value) ? controllerField.value : [],
          });
        }
        
        // Regular single select - preserve the original value type
        return cloneElement(inputElement, {
          ...controllerField,
          onChange: (value: string | number) => {
            // For province and similar string-based fields, keep as string
            controllerField.onChange(value);
          },
          value: controllerField.value !== undefined && controllerField.value !== null ? controllerField.value : undefined,
        });
        
      case 'array':
        return cloneElement(inputElement, {
          ...controllerField,
          onChange: (value: string[]) => {
            // Ensure value is always an array for tags/multi-select
            const arrayValue = Array.isArray(value) ? value : [];
            controllerField.onChange(arrayValue);
          },
          value: Array.isArray(controllerField.value) ? controllerField.value : [],
        });
        
      case 'text':
      case 'password':
      case 'email':
      default:
        return cloneElement(inputElement, {
          ...controllerField,
          value: controllerField.value || '',
        });
    }
  };

  return (
    <AntForm layout="vertical" onFinish={handleSubmit(handleFormSubmit)}>
      {errorMessage && (
        <Alert
          message="Error"
          description={errorMessage}
          type="error"
          showIcon
          closable
          style={{ marginBottom: 16 }}
        />
      )}
      
      <Row gutter={[16, 0]}>
        {usedFields.map(field => {
          const zodField = getZodField(String(field));
          const label = renderLabel(String(field));
          const fieldError = errors[field];
          
          return (
            <Col span={columnSpan} key={String(field)}>
              <AntForm.Item
                label={label}
                validateStatus={fieldError ? 'error' : ''}
                help={fieldError?.message as string}
              >
                <Controller
                  name={field as import('react-hook-form').Path<z.infer<T>>}
                  control={control}
                  render={({ field: controllerField }) => {
                    const fieldName = String(field);
                    const inputElement = renderInput(field);
                    const options = fieldOptions[fieldName] || [];
                    
                    return renderFieldWithController(controllerField, inputElement, fieldName, zodField, options);
                  }}
                />
              </AntForm.Item>
            </Col>
          );
        })}
        
        {/* Optional fields (e.g., custom selects) go here */}
        {optionalFields.map((node, idx) => (
          <Col span={columnSpan} key={`optional-${idx}`}>
            {node}
          </Col>
        ))}
        
        {/* Submit button takes full width */}
        <Col span={24}>
          <AntForm.Item style={{ marginTop: '24px', textAlign: 'center' }}>
            <Button type="primary" htmlType="submit" loading={loading} size="large">
              Lưu thông tin
            </Button>
          </AntForm.Item>
        </Col>
      </Row>
    </AntForm>
  );
}