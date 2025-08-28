import { SelectOption } from '@/common/interface';

/**
 * Converts a TypeScript numeric enum to SelectOption array
 * Handles the reverse mapping issue by filtering out numeric keys
 * @param enumObject - The enum object to convert
 * @returns Array of SelectOption objects
 */
export function enumToSelectOptions<T extends Record<string | number, string | number>>(
  enumObject: T
): SelectOption[] {
  return Object.entries(enumObject)
    .filter(([key, value]) => {
      // Filter out reverse mappings (numeric keys)
      // In numeric enums, TypeScript creates both forward (string->number) and reverse (number->string) mappings
      return isNaN(Number(key)) && typeof value === 'number';
    })
    .map(([label, value]) => ({
      label,
      value: value as number,
    }));
}

/**
 * Converts a string enum to SelectOption array
 * @param enumObject - The string enum object to convert
 * @returns Array of SelectOption objects
 */
export function stringEnumToSelectOptions<T extends Record<string, string>>(
  enumObject: T
): SelectOption[] {
  return Object.entries(enumObject).map(([key, value]) => ({
    label: key,
    value,
  }));
}

/**
 * Generic enum to options converter that automatically detects enum type
 * @param enumObject - The enum object to convert
 * @returns Array of SelectOption objects
 */
export function convertEnumToOptions<T extends Record<string | number, string | number>>(
  enumObject: T
): SelectOption[] {
  const entries = Object.entries(enumObject);
  
  if (entries.length === 0) return [];
  
  // Check if this is a numeric enum by looking for entries where:
  // - The key is a string (not a number)
  // - The value is a number
  const hasStringKeyNumericValue = entries.some(([key, value]) => 
    isNaN(Number(key)) && typeof value === 'number'
  );
  
  if (hasStringKeyNumericValue) {
    return enumToSelectOptions(enumObject);
  }
  
  // Otherwise, treat as string enum
  return stringEnumToSelectOptions(enumObject as Record<string, string>);
}

/**
 * Converts a TypeScript numeric enum to SelectOption array with custom label mapping
 * @param enumObject - The enum object to convert
 * @param labelMap - Optional mapping of enum keys to custom labels
 * @returns Array of SelectOption objects
 */
export function enumToSelectOptionsWithLabels<T extends Record<string | number, string | number>>(
  enumObject: T,
  labelMap?: Record<string, string>
): SelectOption[] {
  return Object.entries(enumObject)
    .filter(([key, value]) => {
      return isNaN(Number(key)) && typeof value === 'number';
    })
    .map(([key, value]) => ({
      label: labelMap?.[key] || key, // Use custom label if provided, otherwise use enum key
      value: value as number,
    }));
}

/**
 * Generic enum to options converter with custom label support
 * @param enumObject - The enum object to convert
 * @param labelMap - Optional mapping of enum keys to custom labels
 * @returns Array of SelectOption objects
 */
export function convertEnumToOptionsWithLabels<T extends Record<string | number, string | number>>(
  enumObject: T,
  labelMap?: Record<string, string>
): SelectOption[] {
  const entries = Object.entries(enumObject);
  
  if (entries.length === 0) return [];
  
  const hasStringKeyNumericValue = entries.some(([key, value]) => 
    isNaN(Number(key)) && typeof value === 'number'
  );
  
  if (hasStringKeyNumericValue) {
    return enumToSelectOptionsWithLabels(enumObject, labelMap);
  }
  
  // For string enums, apply label mapping if provided
  return Object.entries(enumObject).map(([key, value]) => ({
    label: labelMap?.[key] || key,
    value,
  }));
}
