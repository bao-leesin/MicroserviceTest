import { SelectOption } from "@/common/interface";

/**
 * Generate select options from a list of objects
 * @param items Array of objects
 * @param labelKey Key for label (default: 'name')
 * @param valueKey Key for value (default: 'id')
 */
export function genSelectOptions<T extends Record<string, any>>(
  items: T[],
  labelKey: string = 'name',
  valueKey: string = 'id'
): SelectOption[] {
  return items.map(item => ({
    label: item[labelKey] || '',
    value: item[valueKey] || '',
  }));
}
