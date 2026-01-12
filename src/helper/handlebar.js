// src/helpers/handlebars.js

module.exports = {
  formatVND(value) {
    if (value === null || value === undefined) return "";

    const number = Number(value);
    if (isNaN(number)) return value;

    return number.toLocaleString("vi-VN") + " ₫";
  },

  /**
   * Get substring of a string
   * Usage: {{substring str 0 1}} → first character
   */
  substring(str, start, end) {
    if (!str || typeof str !== "string") return "";
    return str.substring(start, end);
  },

  /**
   * Check if array includes a value
   * Usage: {{#if (includes array value)}}checked{{/if}}
   */
  includes(array, value) {
    if (!Array.isArray(array)) return false;
    // Handle both string and number comparison
    return array.some((item) => String(item) === String(value));
  },

  /**
   * Compare two values for equality
   * Usage: {{#ifEquals value1 value2}}...{{/ifEquals}}
   */
  ifEquals(arg1, arg2, options) {
    // If called as block helper
    if (options && typeof options.fn === "function") {
      return String(arg1) === String(arg2)
        ? options.fn(this)
        : options.inverse(this);
    }
    // If called as subexpression
    return String(arg1) === String(arg2);
  },
};

// ======================
// CATEGORY TREE UTILITIES
// ======================

/**
 * Build category tree from flat array
 * @param {Array} categories - Flat array with parent_id
 * @returns {Array} - Nested tree structure
 */
function buildCategoryTree(categories) {
  if (!Array.isArray(categories)) return [];

  const map = {};
  const roots = [];

  // First pass: create map
  categories.forEach((cat) => {
    map[cat.id] = {
      ...cat,
      children: [],
    };
  });

  // Second pass: build tree
  categories.forEach((cat) => {
    if (cat.parent_id && map[cat.parent_id]) {
      map[cat.parent_id].children.push(map[cat.id]);
    } else if (!cat.parent_id) {
      roots.push(map[cat.id]);
    }
  });

  return roots;
}

/**
 * Get category path from leaf to root
 * @param {Array} categories - Flat array
 * @param {number} categoryId - Target category ID
 * @returns {Array} - Array of category IDs from root to leaf
 */
function getCategoryPath(categories, categoryId) {
  if (!Array.isArray(categories) || !categoryId) return [];

  const map = {};
  categories.forEach((cat) => {
    map[cat.id] = cat;
  });

  const path = [];
  let current = map[categoryId];

  while (current) {
    path.unshift(current.id);
    current = current.parent_id ? map[current.parent_id] : null;
  }

  return path;
}

/**
 * Get categories at each level for cascading select
 * @param {Array} categories - Flat array
 * @param {Array} selectedPath - Array of selected category IDs [level1, level2, level3]
 * @returns {Object} - { level1: [...], level2: [...], level3: [...] }
 */
function getCategoryLevels(categories, selectedPath = []) {
  if (!Array.isArray(categories)) {
    return { level1: [], level2: [], level3: [] };
  }

  // Level 1: categories with no parent
  const level1 = categories.filter((c) => !c.parent_id);

  // Level 2: children of selected level 1
  const level2 = selectedPath[0]
    ? categories.filter((c) => c.parent_id === selectedPath[0])
    : [];

  // Level 3: children of selected level 2
  const level3 = selectedPath[1]
    ? categories.filter((c) => c.parent_id === selectedPath[1])
    : [];

  return { level1, level2, level3 };
}

/**
 * Check if category is a leaf (has no children)
 * @param {Array} categories - Flat array
 * @param {number} categoryId - Category ID to check
 * @returns {boolean}
 */
function isLeafCategory(categories, categoryId) {
  if (!Array.isArray(categories) || !categoryId) return false;
  return !categories.some((c) => c.parent_id === categoryId);
}

/**
 * Get the deepest selected category ID (the one to submit)
 * @param {Array} selectedPath - Array of selected category IDs
 * @returns {number|null}
 */
function getDeepestCategoryId(selectedPath) {
  if (!Array.isArray(selectedPath) || selectedPath.length === 0) return null;
  // Return the last non-null value
  for (let i = selectedPath.length - 1; i >= 0; i--) {
    if (selectedPath[i]) return selectedPath[i];
  }
  return null;
}

module.exports.buildCategoryTree = buildCategoryTree;
module.exports.getCategoryPath = getCategoryPath;
module.exports.getCategoryLevels = getCategoryLevels;
module.exports.isLeafCategory = isLeafCategory;
module.exports.getDeepestCategoryId = getDeepestCategoryId;
