// ============================================================================
// @json-render/codegen - 树遍历模块
// ============================================================================
// 本模块提供遍历和收集 UI 树信息的工具函数
//
// 主要功能：
// - 深度优先遍历 UI 树
// - 收集树中使用的所有组件类型
// - 收集树中引用的所有数据路径
// - 收集树中使用的所有动作名称
//
// 依赖关系：
// - 依赖 @json-render/core 包中的 UITree 和 UIElement 类型
//
// 使用示例：
// ```typescript
// import { traverseTree, collectUsedComponents } from '@json-render/codegen';
//
// // 遍历树并执行操作
// traverseTree(tree, (element, depth, parent) => {
//   console.log(`Found ${element.type} at depth ${depth}`);
// });
//
// // 收集使用的组件
// const components = collectUsedComponents(tree);
// console.log('Components:', Array.from(components));
// ```

import type { UITree, UIElement } from "@json-render/core";

/**
 * 树遍历访问者函数类型
 *
 * 访者模式：在遍历树时对每个元素执行的自定义操作
 *
 * @param element - 当前访问的 UI 元素
 * @param depth - 当前元素的深度（从 0 开始）
 * @param parent - 父元素，根元素的父元素为 null
 *
 * @example
 * ```typescript
 * const visitor: TreeVisitor = (element, depth, parent) => {
 *   console.log(`${'  '.repeat(depth)}${element.type}`);
 * };
 * ```
 */
export interface TreeVisitor {
  (element: UIElement, depth: number, parent: UIElement | null): void;
}

/**
 * 深度优先遍历 UI 树
 *
 * 从指定根节点开始，以深度优先的方式遍历整个 UI 树
 *
 * @param tree - 要遍历的 UI 树
 * @param visitor - 访问者函数，对每个元素执行的操作
 * @param startKey - 可选，从哪个元素开始遍历（默认为 tree.root）
 *
 * @example
 * ```typescript
 * // 打印树结构
 * traverseTree(tree, (element, depth) => {
 *   console.log(`${'  '.repeat(depth)}${element.type}`);
 * });
 *
 * // 从特定节点开始遍历
 * traverseTree(tree, visitor, 'some-element-key');
 * ```
 */
export function traverseTree(
  tree: UITree,
  visitor: TreeVisitor,
  startKey?: string,
): void {
  // 验证输入有效性
  if (!tree || !tree.root) return;

  // 确定遍历的起始节点
  const rootKey = startKey ?? tree.root;
  const rootElement = tree.elements[rootKey];
  if (!rootElement) return;

  /**
   * 递归访问节点及其子节点
   *
   * @param key - 当前节点的键
   * @param depth - 当前深度
   * @param parent - 父元素
   */
  function visit(key: string, depth: number, parent: UIElement | null): void {
    const element = tree.elements[key];
    if (!element) return;

    // 执行访问者函数
    visitor(element, depth, parent);

    // 递归访问子节点
    if (element.children) {
      for (const childKey of element.children) {
        visit(childKey, depth + 1, element);
      }
    }
  }

  // 从根节点开始遍历
  visit(rootKey, 0, null);
}

/**
 * 收集树中使用的所有唯一组件类型
 *
 * 遍历整个树并收集所有元素的 type 字段
 *
 * @param tree - UI 树
 * @returns 包含所有组件类型的 Set
 *
 * @example
 * ```typescript
 * const components = collectUsedComponents(tree);
 * console.log(Array.from(components)); // ['Button', 'Input', 'Card']
 * ```
 */
export function collectUsedComponents(tree: UITree): Set<string> {
  const components = new Set<string>();

  traverseTree(tree, (element) => {
    components.add(element.type);
  });

  return components;
}

/**
 * 收集树中引用的所有数据路径
 *
 * 扫描元素属性和可见性条件，提取所有数据绑定路径
 *
 * 支持的路径格式：
 * - 字符串属性：valuePath, dataPath, bindPath 或以 Path 结尾的属性
 * - 对象属性：包含 path 字段的对象
 * - 可见性条件：visible 属性中的条件表达式
 *
 * @param tree - UI 树
 * @returns 包含所有数据路径的 Set
 *
 * @example
 * ```typescript
 * const paths = collectDataPaths(tree);
 * console.log(Array.from(paths)); // ['user.name', 'items.*.price']
 * ```
 */
export function collectDataPaths(tree: UITree): Set<string> {
  const paths = new Set<string>();

  traverseTree(tree, (element) => {
    // 检查属性中的数据路径
    for (const [propName, propValue] of Object.entries(element.props)) {
      // 检查路径属性（如 valuePath, dataPath, bindPath）
      if (typeof propValue === "string") {
        if (
          propName.endsWith("Path") ||
          propName === "bindPath" ||
          propName === "dataPath"
        ) {
          paths.add(propValue);
        }
      }

      // 检查包含 path 字段的动态值对象
      if (
        propValue &&
        typeof propValue === "object" &&
        "path" in propValue &&
        typeof (propValue as { path: unknown }).path === "string"
      ) {
        paths.add((propValue as { path: string }).path);
      }
    }

    // 检查可见性条件中的路径
    if (element.visible && typeof element.visible === "object") {
      collectPathsFromCondition(element.visible, paths);
    }
  });

  return paths;
}

/**
 * 从条件对象中递归收集数据路径
 *
 * 支持的条件类型：
 * - 简单路径：{ path: "user.name" }
 * - 逻辑运算：{ and: [...] }, { or: [...] }, { not: {...} }
 * - 比较运算：{ eq: [...] }, { neq: [...] }, { gt: [...] }, 等
 *
 * @param condition - 条件对象
 * @param paths - 路径集合（用于累积结果）
 */
function collectPathsFromCondition(
  condition: unknown,
  paths: Set<string>,
): void {
  if (!condition || typeof condition !== "object") return;

  const cond = condition as Record<string, unknown>;

  // 提取简单路径
  if ("path" in cond && typeof cond.path === "string") {
    paths.add(cond.path);
  }

  // 递归处理 AND 条件
  if ("and" in cond && Array.isArray(cond.and)) {
    for (const sub of cond.and) {
      collectPathsFromCondition(sub, paths);
    }
  }

  // 递归处理 OR 条件
  if ("or" in cond && Array.isArray(cond.or)) {
    for (const sub of cond.or) {
      collectPathsFromCondition(sub, paths);
    }
  }

  // 递归处理 NOT 条件
  if ("not" in cond) {
    collectPathsFromCondition(cond.not, paths);
  }

  // 处理比较运算符（eq, neq, gt, gte, lt, lte）
  for (const op of ["eq", "neq", "gt", "gte", "lt", "lte"]) {
    if (op in cond && Array.isArray(cond[op])) {
      for (const operand of cond[op] as unknown[]) {
        if (
          operand &&
          typeof operand === "object" &&
          "path" in operand &&
          typeof (operand as { path: unknown }).path === "string"
        ) {
          paths.add((operand as { path: string }).path);
        }
      }
    }
  }
}

/**
 * 收集树中使用的所有动作名称
 *
 * 扫描元素属性，提取所有动作引用
 *
 * 支持的动作格式：
 * - 字符串：直接的动作名称
 * - 前缀格式："action:submit"
 * - 对象：包含 name 字段的对象
 * - action 属性：元素上的 action 属性
 *
 * @param tree - UI 树
 * @returns 包含所有动作名称的 Set
 *
 * @example
 * ```typescript
 * const actions = collectActions(tree);
 * console.log(Array.from(actions)); // ['submit', 'cancel', 'validate']
 * ```
 */
export function collectActions(tree: UITree): Set<string> {
  const actions = new Set<string>();

  traverseTree(tree, (element) => {
    for (const propValue of Object.values(element.props)) {
      // 检查前缀格式的动作（如 "action:submit"）
      if (typeof propValue === "string" && propValue.startsWith("action:")) {
        actions.add(propValue.slice(7));
      }

      // 检查包含 name 字段的动作对象
      if (
        propValue &&
        typeof propValue === "object" &&
        "name" in propValue &&
        typeof (propValue as { name: unknown }).name === "string"
      ) {
        actions.add((propValue as { name: string }).name);
      }
    }

    // 检查直接的动作属性
    const actionProp = element.props.action;
    if (typeof actionProp === "string") {
      actions.add(actionProp);
    }
  });

  return actions;
}
