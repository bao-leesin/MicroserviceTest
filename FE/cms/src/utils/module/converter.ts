
export function interfaceToZod(fields: Record<string, string>): string {
  return Object.entries(fields)
    .map(([key, type]) => {
      if (type === 'string') return `  ${key}: z.string(),`;
      if (type === 'number') return `  ${key}: z.number(),`;
      if (type === 'boolean') return `  ${key}: z.boolean(),`;
      if (type === 'Date') return `  ${key}: z.string().datetime(),`;
      if (type === 'string[]') return `  ${key}: z.array(z.string()),`;
      if (type.endsWith('[]')) return `  ${key}: z.array(z.any()),`;
      return `  ${key}: z.nativeEnum(${type}),`;
    })
    .join('\n');
}

/**
 * Safely converts form values to their appropriate types for API submission
 * Handles enum conversions from string to number values
 */
export function convertFormValues<T extends Record<string, unknown>>(
  values: T,
  enumFields: Array<keyof T> = []
): T {
  const converted = { ...values };
  
  // Convert enum fields from string to number
  enumFields.forEach(field => {
    if (field in converted && typeof converted[field] === 'string') {
      const numValue = parseInt(converted[field] as string, 10);
      if (!isNaN(numValue)) {
        converted[field] = numValue as T[typeof field];
      }
    }
  });
  
  return converted;
}

/**
 * Time and Date Conversion Utilities
 */

/**
 * Converts ISO date string to Vietnamese formatted date string
 * @param isoString - ISO date string like "2025-06-30T02:38:42.719Z"
 * @returns Formatted date string like "30/06/2025 09:38:42"
 */
export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) return 'N/A';
  
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return 'Invalid Date';
    
    // Format as DD/MM/YYYY HH:mm:ss (Vietnamese format)
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    
    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Invalid Date';
  }
}

/**
 * Converts ISO date string to Vietnamese date only (no time)
 * @param isoString - ISO date string like "2025-06-30T02:38:42.719Z"
 * @returns Formatted date string like "30/06/2025"
 */
export function formatDate(isoString: string | null | undefined): string {
  if (!isoString) return 'N/A';
  
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return 'Invalid Date';
    
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    
    return `${day}/${month}/${year}`;
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Invalid Date';
  }
}

/**
 * Converts ISO date string to time only
 * @param isoString - ISO date string like "2025-06-30T02:38:42.719Z"
 * @returns Formatted time string like "09:38:42"
 */
export function formatTime(isoString: string | null | undefined): string {
  if (!isoString) return 'N/A';
  
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return 'Invalid Time';
    
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    
    return `${hours}:${minutes}:${seconds}`;
  } catch (error) {
    console.error('Error formatting time:', error);
    return 'Invalid Time';
  }
}

/**
 * Converts ISO date string to relative time (e.g., "2 hours ago", "3 days ago")
 * @param isoString - ISO date string like "2025-06-30T02:38:42.719Z"
 * @returns Relative time string in Vietnamese
 */
export function formatRelativeTime(isoString: string | null | undefined): string {
  if (!isoString) return 'N/A';
  
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return 'Invalid Date';
    
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
    
    if (diffInMinutes < 1) return 'Vừa xong';
    if (diffInMinutes < 60) return `${diffInMinutes} phút trước`;
    if (diffInHours < 24) return `${diffInHours} giờ trước`;
    if (diffInDays < 30) return `${diffInDays} ngày trước`;
    
    // For older dates, return formatted date
    return formatDate(isoString);
  } catch (error) {
    console.error('Error formatting relative time:', error);
    return 'Invalid Date';
  }
}

/**
 * Converts current date to ISO string for API requests
 * @returns ISO string for current date/time
 */
export function getCurrentISOString(): string {
  return new Date().toISOString();
}

/**
 * Checks if a date string is today
 * @param isoString - ISO date string
 * @returns true if the date is today
 */
export function isToday(isoString: string | null | undefined): boolean {
  if (!isoString) return false;
  
  try {
    const date = new Date(isoString);
    const today = new Date();
    
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  } catch {
    return false;
  }
}



