import { SelectOption } from '@/common/interface';

/**
 * Generic interface for tree node structure
 */
export interface TreeNode {
  id: string;
  parentId?: string | null;
  children?: TreeNode[];
  [key: string]: unknown; // Allow additional properties
}

/**
 * Configuration for tree to options conversion
 */
export interface TreeToOptionsConfig {
  idField?: string;           // Field name for the ID (default: 'id')
  labelField?: string;        // Field name for the label (default: 'name')
  valueField?: string;        // Field name for the value (default: same as idField)
  childrenField?: string;     // Field name for children array (default: 'children')
  indentChar?: string;        // Character used for indentation (default: '')
  showIndentation?: boolean;  // Whether to show visual indentation (default: true)
}

/**
 * Flattens a tree structure into a flat array of SelectOptions
 * Generic function that works with any tree-like data structure
 */
export const flattenTreeToOptions = <T extends Record<string, unknown>>(
  tree: T[],
  config: TreeToOptionsConfig = {},
  level = 0
): SelectOption[] => {
  const {
    idField = 'id',
    labelField = 'name',
    valueField = idField,
    childrenField = 'children',
    indentChar = '　',
    showIndentation = true,
  } = config;

  const options: SelectOption[] = [];

  for (const node of tree) {
    // Create the option for current node
    const indent = showIndentation ? indentChar.repeat(level) : '';
    const label = node[labelField] || node[idField] || 'Unknown';
    const value = node[valueField] || node[idField];

    options.push({
      label: `${indent}${label}`,
      value: value as string | number,
    });

    // Recursively process children
    const children = node[childrenField];
    if (children && Array.isArray(children) && children.length > 0) {
      options.push(...flattenTreeToOptions(children, config, level + 1));
    }
  }

  return options;
};

/**
 * Flattens tree structure without indentation (flat list)
 */
export const flattenTreeToFlatOptions = <T extends Record<string, unknown>>(
  tree: T[],
  config: TreeToOptionsConfig = {}
): SelectOption[] => {
  return flattenTreeToOptions(tree, { ...config, showIndentation: false });
};

/**
 * Builds a tree structure from a flat array
 */
export const buildTreeFromFlat = <T extends Record<string, unknown>>(
  flatArray: T[],
  config: TreeToOptionsConfig = {}
): T[] => {
  const {
    idField = 'id',
    childrenField = 'children',
  } = config;

  const tree: T[] = [];
  const lookup: Record<string, T & { [key: string]: unknown }> = {};

  // Create lookup table and initialize children arrays
  flatArray.forEach(item => {
    const itemWithChildren = { ...item, [childrenField]: [] };
    lookup[item[idField] as string] = itemWithChildren;
  });

  // Build the tree
  flatArray.forEach(item => {
    const parentId = (item.parentId || item.parentId) as string; // Support different parent field names
    if (parentId && lookup[parentId]) {
      const parentItem = lookup[parentId];
      const children = parentItem[childrenField] as T[];
      children.push(lookup[item[idField] as string]);
    } else {
      tree.push(lookup[item[idField] as string]);
    }
  });

  return tree;
};

/**
 * Gets all leaf nodes (nodes without children) from a tree
 */
export const getLeafNodes = <T extends Record<string, unknown>>(
  tree: T[],
  config: TreeToOptionsConfig = {}
): T[] => {
  const { childrenField = 'children' } = config;
  const leaves: T[] = [];

  const traverse = (nodes: T[]) => {
    nodes.forEach(node => {
      const children = node[childrenField];
      if (!children || !Array.isArray(children) || children.length === 0) {
        leaves.push(node);
      } else {
        traverse(children);
      }
    });
  };

  traverse(tree);
  return leaves;
};

/**
 * Gets all descendant IDs of a given node
 */
export const getDescendantIds = <T extends Record<string, unknown>>(
  tree: T[],
  targetId: string,
  config: TreeToOptionsConfig = {}
): string[] => {
  const { idField = 'id', childrenField = 'children' } = config;
  const descendants: string[] = [];

  const findAndCollectDescendants = (nodes: T[]): boolean => {
    for (const node of nodes) {
      if (node[idField] === targetId) {
        // Found the target node, collect all its descendants
        const collectChildren = (children: T[]) => {
          children.forEach(child => {
            descendants.push(child[idField] as string);
            const grandChildren = child[childrenField];
            if (grandChildren && Array.isArray(grandChildren)) {
              collectChildren(grandChildren);
            }
          });
        };

        const children = node[childrenField];
        if (children && Array.isArray(children)) {
          collectChildren(children);
        }
        return true;
      }

      // Continue searching in children
      const children = node[childrenField];
      if (children && Array.isArray(children)) {
        if (findAndCollectDescendants(children)) {
          return true;
        }
      }
    }
    return false;
  };

  findAndCollectDescendants(tree);
  return descendants;
};

/**
 * Finds a node in the tree by ID
 */
export const findNodeById = <T extends Record<string, unknown>>(
  tree: T[],
  targetId: string,
  config: TreeToOptionsConfig = {}
): T | null => {
  const { idField = 'id', childrenField = 'children' } = config;

  const search = (nodes: T[]): T | null => {
    for (const node of nodes) {
      if (node[idField] === targetId) {
        return node;
      }

      const children = node[childrenField];
      if (children && Array.isArray(children)) {
        const found = search(children);
        if (found) return found;
      }
    }
    return null;
  };

  return search(tree);
};
