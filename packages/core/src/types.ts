// ============================================================================
// @json-render/core - 核心类型定义模块
// ============================================================================
// 本模块定义了 JSON UI 渲染系统的核心类型和工具函数
//
// 主要功能：
// - 动态值类型：支持字面值和数据路径引用
// - UI 元素和 UI 树结构
// - 可见性条件和逻辑表达式
// - 数据模型和 JSON Patch 操作
// - 路径解析和设置工具函数
//
// 依赖关系：
// - 使用 zod 进行运行时类型验证
//
// 使用示例：
// ```typescript
// import {
//   resolveDynamicValue,
//   getByPath,
//   setByPath
// } from '@json-render/core';
//
// // 解析动态值
// const value = resolveDynamicValue({ path: "user.name" }, dataModel);
//
// // 通过路径获取值
// const name = getByPath(dataModel, "/user/name");
//
// // 通过路径设置值
// setByPath(dataModel, "/user/name", "John");
// ```

import { z } from "zod";

/**
 * 动态值类型
 *
 * 可以是字面量或指向数据模型的路径引用
 * 路径引用使用 JSON Pointer 格式（如 "/user/name"）
 *
 * @example
 * ```typescript
 * // 字面值
 * const literal: DynamicValue<string> = "hello";
 *
 * // 路径引用
 * const ref: DynamicValue<string> = { path: "/user/name" };
 * ```
 */
export type DynamicValue<T = unknown> = T | { path: string };

/**
 * 动态字符串值
 *
 * 可以是字符串字面量或指向字符串的路径引用
 *
 * @example
 * ```typescript
 * const str: DynamicString = "hello";
 * const strRef: DynamicString = { path: "/message" };
 * ```
 */
export type DynamicString = DynamicValue<string>;

/**
 * 动态数字值
 *
 * 可以是数字字面量或指向数字的路径引用
 *
 * @example
 * ```typescript
 * const num: DynamicNumber = 42;
 * const numRef: DynamicNumber = { path: "/count" };
 * ```
 */
export type DynamicNumber = DynamicValue<number>;

/**
 * 动态布尔值
 *
 * 可以是布尔字面量或指向布尔值的路径引用
 *
 * @example
 * ```typescript
 * const bool: DynamicBoolean = true;
 * const boolRef: DynamicBoolean = { path: "/isVisible" };
 * ```
 */
export type DynamicBoolean = DynamicValue<boolean>;

/**
 * 动态值的 Zod Schema
 *
 * 用于运行时验证动态值，支持字符串、数字、布尔值、null 和路径引用
 */
export const DynamicValueSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.null(),
  z.object({ path: z.string() }),
]);

/**
 * 动态字符串的 Zod Schema
 */
export const DynamicStringSchema = z.union([
  z.string(),
  z.object({ path: z.string() }),
]);

/**
 * 动态数字的 Zod Schema
 */
export const DynamicNumberSchema = z.union([
  z.number(),
  z.object({ path: z.string() }),
]);

/**
 * 动态布尔值的 Zod Schema
 */
export const DynamicBooleanSchema = z.union([
  z.boolean(),
  z.object({ path: z.string() }),
]);

/**
 * UI 元素结构（v2）
 *
 * 表示 UI 树中的单个元素，使用扁平化结构存储
 *
 * @template T - 组件类型
 * @template P - 组件属性类型
 *
 * @example
 * ```typescript
 * const element: UIElement = {
 *   key: "button-1",
 *   type: "Button",
 *   props: { label: "Click me", disabled: false },
 *   children: [],
 *   parentKey: null,
 *   visible: true
 * };
 * ```
 */
export interface UIElement<
  T extends string = string,
  P = Record<string, unknown>,
> {
  /** 用于协调的唯一键 */
  key: string;
  /** 来自目录的组件类型 */
  type: T;
  /** 组件属性 */
  props: P;
  /** 子元素键列表（扁平结构） */
  children?: string[];
  /** 父元素键（根元素为 null） */
  parentKey?: string | null;
  /** 可见性条件 */
  visible?: VisibilityCondition;
}

/**
 * 可见性条件类型
 *
 * 支持多种条件格式来控制元素的可见性
 *
 * @example
 * ```typescript
 * // 布尔值
 * const cond1: VisibilityCondition = true;
 *
 * // 路径引用
 * const cond2: VisibilityCondition = { path: "/user.isAdmin" };
 *
 * // 认证状态
 * const cond3: VisibilityCondition = { auth: "signedIn" };
 *
 * // 逻辑表达式
 * const cond4: VisibilityCondition = { and: [
 *   { path: "/user.isAdmin" },
 *   { auth: "signedIn" }
 * ]};
 * ```
 */
export type VisibilityCondition =
  | boolean
  | { path: string }
  | { auth: "signedIn" | "signedOut" }
  | LogicExpression;

/**
 * 逻辑表达式
 *
 * 用于构建复杂的条件表达式
 *
 * @example
 * ```typescript
 * // AND 表达式
 * const andExpr: LogicExpression = {
 *   and: [
 *     { path: "/user.isAdmin" },
 *     { eq: [{ path: "/user.status" }, "active"] }
 *   ]
 * };
 *
 * // OR 表达式
 * const orExpr: LogicExpression = {
 *   or: [
 *     { auth: "signedIn" },
 *     { path: "/allowGuest" }
 *   ]
 * };
 *
 * // NOT 表达式
 * const notExpr: LogicExpression = {
 *   not: { path: "/isHidden" }
 * };
 *
 * // 比较表达式
 * const gtExpr: LogicExpression = {
 *   gt: [{ path: "/age" }, 18]
 * };
 * ```
 */
export type LogicExpression =
  | { and: LogicExpression[] }
  | { or: LogicExpression[] }
  | { not: LogicExpression }
  | { path: string }
  | { eq: [DynamicValue, DynamicValue] }
  | { neq: [DynamicValue, DynamicValue] }
  | { gt: [DynamicValue<number>, DynamicValue<number>] }
  | { gte: [DynamicValue<number>, DynamicValue<number>] }
  | { lt: [DynamicValue<number>, DynamicValue<number>] }
  | { lte: [DynamicValue<number>, DynamicValue<number>] };

/**
 * 扁平化 UI 树结构
 *
 * 使用扁平化结构存储 UI 树，优化 LLM 生成和传输
 * 所有元素存储在 elements 对象中，通过 key 引用
 *
 * @example
 * ```typescript
 * const tree: UITree = {
 *   root: "root-1",
 *   elements: {
 *     "root-1": {
 *       key: "root-1",
 *       type: "Container",
 *       props: {},
 *       children: ["button-1", "button-2"]
 *     },
 *     "button-1": {
 *       key: "button-1",
 *       type: "Button",
 *       props: { label: "OK" },
 *       parentKey: "root-1"
 *     }
 *   }
 * };
 * ```
 */
export interface UITree {
  /** 根元素键 */
  root: string;
  /** 按键映射的元素扁平集合 */
  elements: Record<string, UIElement>;
}

/**
 * 认证状态
 *
 * 用于可见性条件评估中的认证检查
 *
 * @example
 * ```typescript
 * const authState: AuthState = {
 *   isSignedIn: true,
 *   user: { id: "123", name: "John" }
 * };
 * ```
 */
export interface AuthState {
  /** 用户是否已登录 */
  isSignedIn: boolean;
  /** 用户信息（可选） */
  user?: Record<string, unknown>;
}

/**
 * 数据模型类型
 *
 * 表示整个应用的数据模型，用于动态值解析
 *
 * @example
 * ```typescript
 * const dataModel: DataModel = {
 *   user: {
 *     name: "John",
 *     age: 30,
 *     isAdmin: true
 *   },
 *   items: [1, 2, 3]
 * };
 * ```
 */
export type DataModel = Record<string, unknown>;

/**
 * 组件 Schema 定义
 *
 * 使用 Zod 定义组件的属性 Schema
 *
 * @example
 * ```typescript
 * const buttonSchema: ComponentSchema = z.object({
 *   label: z.string(),
 *   disabled: z.boolean().optional(),
 *   onClick: z.string().optional()
 * });
 * ```
 */
export type ComponentSchema = z.ZodType<Record<string, unknown>>;

/**
 * 验证模式
 *
 * 控制目录验证的严格程度
 *
 * - strict: 严格模式，所有验证错误都会抛出异常
 * - warn: 警告模式，验证错误只输出警告
 * - ignore: 忽略模式，跳过验证
 */
export type ValidationMode = "strict" | "warn" | "ignore";

/**
 * JSON Patch 操作类型
 *
 * 用于修改数据模型的操作类型
 */
export type PatchOp = "add" | "remove" | "replace" | "set";

/**
 * JSON Patch 操作
 *
 * 表示对数据模型的一个修改操作
 *
 * @example
 * ```typescript
 * const patch: JsonPatch = {
 *   op: "replace",
 *   path: "/user/name",
 *   value: "Jane"
 * };
 * ```
 */
export interface JsonPatch {
  /** 操作类型 */
  op: PatchOp;
  /** 目标路径（JSON Pointer 格式） */
  path: string;
  /** 要设置的值（add/replace/set 操作需要） */
  value?: unknown;
}

/**
 * 解析动态值
 *
 * 根据数据模型解析动态值，如果是路径引用则获取实际值
 *
 * @param value - 要解析的动态值
 * @param dataModel - 数据模型
 * @returns 解析后的值，如果路径不存在则返回 undefined
 *
 * @example
 * ```typescript
 * // 字面值
 * resolveDynamicValue("hello", dataModel); // "hello"
 *
 * // 路径引用
 * resolveDynamicValue({ path: "/user/name" }, { user: { name: "John" } }); // "John"
 *
 * // 不存在的路径
 * resolveDynamicValue({ path: "/missing" }, {}); // undefined
 * ```
 */
export function resolveDynamicValue<T>(
  value: DynamicValue<T>,
  dataModel: DataModel,
): T | undefined {
  // 处理 null 和 undefined
  if (value === null || value === undefined) {
    return undefined;
  }

  // 处理路径引用
  if (typeof value === "object" && "path" in value) {
    return getByPath(dataModel, value.path) as T | undefined;
  }

  // 返回字面值
  return value as T;
}

/**
 * 通过 JSON Pointer 路径获取对象值
 *
 * 支持 JSON Pointer 格式的路径（如 "/user/name"）
 *
 * @param obj - 要查询的对象
 * @param path - JSON Pointer 路径
 * @returns 路径对应的值，如果路径不存在则返回 undefined
 *
 * @example
 * ```typescript
 * const obj = { user: { name: "John", age: 30 } };
 *
 * getByPath(obj, "/user/name"); // "John"
 * getByPath(obj, "/user/age");  // 30
 * getByPath(obj, "/");          // 整个对象
 * getByPath(obj, "/missing");   // undefined
 * ```
 */
export function getByPath(obj: unknown, path: string): unknown {
  // 空路径或根路径返回整个对象
  if (!path || path === "/") {
    return obj;
  }

  // 分割路径为段
  const segments = path.startsWith("/")
    ? path.slice(1).split("/")
    : path.split("/");

  let current: unknown = obj;

  // 遍历路径段
  for (const segment of segments) {
    if (current === null || current === undefined) {
      return undefined;
    }

    if (typeof current === "object") {
      current = (current as Record<string, unknown>)[segment];
    } else {
      return undefined;
    }
  }

  return current;
}

/**
 * 通过 JSON Pointer 路径设置对象值
 *
 * 支持创建中间路径中不存在的对象
 *
 * @param obj - 要修改的对象
 * @param path - JSON Pointer 路径
 * @param value - 要设置的值
 *
 * @example
 * ```typescript
 * const obj = { user: {} };
 *
 * setByPath(obj, "/user/name", "John");
 * // obj = { user: { name: "John" } }
 *
 * setByPath(obj, "/user/profile/age", 30);
 * // obj = { user: { name: "John", profile: { age: 30 } } }
 * ```
 */
export function setByPath(
  obj: Record<string, unknown>,
  path: string,
  value: unknown,
): void {
  // 分割路径为段
  const segments = path.startsWith("/")
    ? path.slice(1).split("/")
    : path.split("/");

  if (segments.length === 0) return;

  let current: Record<string, unknown> = obj;

  // 遍历路径段，创建中间对象
  for (let i = 0; i < segments.length - 1; i++) {
    const segment = segments[i]!;
    if (!(segment in current) || typeof current[segment] !== "object") {
      current[segment] = {};
    }
    current = current[segment] as Record<string, unknown>;
  }

  // 设置最后一个段的值
  const lastSegment = segments[segments.length - 1]!;
  current[lastSegment] = value;
}
