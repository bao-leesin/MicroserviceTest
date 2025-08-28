import { ZodTypeAny } from 'zod';

export interface NumberFieldInfo {
  min?: number;
  max?: number;
  precision?: number;
  step?: number;
}

/**
 * Extract number field configuration from Zod schema
 */
export function getNumberFieldConfig(zodField: ZodTypeAny): NumberFieldInfo {
  const config: NumberFieldInfo = {};
  
  // Handle optional fields
  let actualField = zodField;
  if (zodField._def?.innerType) {
    actualField = zodField._def.innerType;
  }
  
  // Check for constraints
  if (actualField._def?.checks) {
    for (const check of actualField._def.checks) {
      switch (check.kind) {
        case 'min':
          config.min = check.value;
          break;
        case 'max':
          config.max = check.value;
          break;
        case 'multipleOf':
          // If it's a decimal step, infer precision
          if (check.value < 1) {
            const decimalPlaces = check.value.toString().split('.')[1]?.length || 0;
            config.precision = decimalPlaces;
            config.step = check.value;
          }
          break;
      }
    }
  }
  
  // Default configurations based on common patterns
  if (config.precision === undefined) {
    config.precision = 0; // Default to integers
  }
  
  if (config.min === undefined) {
    config.min = 0; // Default minimum
  }
  
  return config;
}

/**
 * Auto-detect if a field should have decimal precision based on field name
 */
export function getFieldPrecisionByName(fieldName: string): number {
  const lowerFieldName = fieldName.toLowerCase();
  
  // Common field patterns that typically need decimal precision
  const decimalFields = ['price', 'cost', 'amount', 'rate', 'percentage', 'weight', 'height', 'width'];
  const integerFields = ['duration', 'count', 'quantity', 'age', 'year', 'id'];
  
  if (decimalFields.some(pattern => lowerFieldName.includes(pattern))) {
    return 2;
  }
  
  if (integerFields.some(pattern => lowerFieldName.includes(pattern))) {
    return 0;
  }
  
  // Default to 0 for unknown fields
  return 0;
}
