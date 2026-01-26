// ============================================================================
// @json-render/core - 可见性条件评估模块
// ============================================================================
// 本模块提供可见性条件评估和逻辑表达式处理功能
//
// 主要功能：
// - 定义可见性条件和逻辑表达式的类型
// - 评估逻辑表达式（AND、OR、NOT、比较运算）
// - 评估可见性条件（布尔值、路径引用、认证状态）
// - 提供创建可见性条件的辅助函数
//
// 依赖关系：
// - 依赖 types 模块中的核心类型
// - 使用 zod 进行运行时类型验证
//
// 使用示例：
// ```typescript
// import {
//   evaluateVisibility,
//   evaluateLogicExpression,
//   visibility
// } from '@json-render/core';
//
// // 评估可见性
// const isVisible = evaluateVisibility(
//   { path: "/user.isAdmin" },
//   { dataModel: { user: { isAdmin: true } } }
// );
//
// // 创建可见性条件
// const condition = visibility.and(
//   visibility.signedIn,
 *   visibility.eq({ path: "/role" }, "admin")
// );
// ```

import { z } from "zod";
import type {
  VisibilityCondition,
  LogicExpression,
  DataModel,
  AuthState,
  DynamicValue,
} from "./types";
import { resolveDynamicValue, DynamicValueSchema } from "./types";

// 用于比较的动态值 Schema（数字类型）
const DynamicNumberValueSchema = z.union([
  z.number(),
  z.object({ path: z.string() }),
]);

/**
 * 逻辑表达式的 Zod Schema（递归）
 *
 * 使用更宽松的 Schema 以与运行时行为保持一致
 *
 * @example
 * ```typescript
 * // AND 表达式
 * { and: [{ path: "/a" }, { path: "/b" }] }
 *
 * // OR 表达式
 * { or: [{ path: "/a" }, { path: "/b" }] }
 *
 * // NOT 表达式
 * { not: { path: "/a" } }
 *
 * // 比较表达式
 * { eq: [{ path: "/a" }, "value"] }
 * { gt: [{ path: "/age" }, 18] }
 * ```
 */
export const LogicExpressionSchema: z.ZodType<LogicExpression> = z.lazy(() =>
  z.union([
    z.object({ and: z.array(LogicExpressionSchema) }),
    z.object({ or: z.array(LogicExpressionSchema) }),
    z.object({ not: LogicExpressionSchema }),
    z.object({ path: z.string() }),
    z.object({ eq: z.tuple([DynamicValueSchema, DynamicValueSchema]) }),
    z.object({ neq: z.tuple([DynamicValueSchema, DynamicValueSchema]) }),
    z.object({
      gt: z.tuple([DynamicNumberValueSchema, DynamicNumberValueSchema]),
    }),
    z.object({
      gte: z.tuple([DynamicNumberValueSchema, DynamicNumberValueSchema]),
    }),
    z.object({
      lt: z.tuple([DynamicNumberValueSchema, DynamicNumberValueSchema]),
    }),
    z.object({
      lte: z.tuple([DynamicNumberValueSchema, DynamicNumberValueSchema]),
    }),
  ]),
) as z.ZodType<LogicExpression>;

/**
 * 可见性条件的 Zod Schema
 *
 * 支持多种条件格式
 *
 * @example
 * ```typescript
 * // 布尔值
 * true
 * false
 *
 * // 路径引用
 * { path: "/user.isAdmin" }
 *
 * // 认证状态
 * { auth: "signedIn" }
 * { auth: "signedOut" }
 *
 * // 逻辑表达式
 * { and: [...] }
 * { or: [...] }
 * { not: {...} }
 * { eq: [...] }
 * ```
 */
export const VisibilityConditionSchema: z.ZodType<VisibilityCondition> =
  z.union([
    z.boolean(),
    z.object({ path: z.string() }),
    z.object({ auth: z.enum(["signedIn", "signedOut"]) }),
    LogicExpressionSchema,
  ]);

/**
 * 评估可见性的上下文
 *
 * 提供评估可见性条件所需的所有信息
 *
 * @example
 * ```typescript
 * const ctx: VisibilityContext = {
 *   dataModel: { user: { isAdmin: true, role: "admin" } },
 *   authState: { isSignedIn: true, user: { id: "123" } }
 * };
 * ```
 */
export interface VisibilityContext {
  /** 数据模型 */
  dataModel: DataModel;
  /** 认证状态（可选） */
  authState?: AuthState;
}

/**
 * 根据数据和认证状态评估逻辑表达式
 *
 * 递归评估逻辑表达式，支持 AND、OR、NOT 和各种比较运算
 *
 * @param expr - 逻辑表达式
 * @param ctx - 可见性上下文
 * @returns 表达式的布尔值
 *
 * @example
 * ```typescript
 * // AND 表达式
 * evaluateLogicExpression(
 *   { and: [{ path: "/isAdmin" }, { path: "/active" }] },
 *   { dataModel: { isAdmin: true, active: true } }
 * ); // true
 *
 * // OR 表达式
 * evaluateLogicExpression(
 *   { or: [{ path: "/isAdmin" }, { path: "/isModerator" }] },
 *   { dataModel: { isAdmin: false, isModerator: true } }
 * ); // true
 *
 * // NOT 表达式
 * evaluateLogicExpression(
 *   { not: { path: "/hidden" } },
 *   { dataModel: { hidden: true } }
 * ); // false
 *
 * // 比较表达式
 * evaluateLogicExpression(
 *   { eq: [{ path: "/role" }, "admin"] },
 *   { dataModel: { role: "admin" } }
 * ); // true
 *
 * evaluateLogicExpression(
 *   { gt: [{ path: "/age" }, 18] },
 *   { dataModel: { age: 25 } }
 * ); // true
 * ```
 */
export function evaluateLogicExpression(
  expr: LogicExpression,
  ctx: VisibilityContext,
): boolean {
  const { dataModel } = ctx;

  // AND 表达式：所有子表达式都必须为 true
  if ("and" in expr) {
    return expr.and.every((subExpr) => evaluateLogicExpression(subExpr, ctx));
  }

  // OR 表达式：至少一个子表达式为 true
  if ("or" in expr) {
    return expr.or.some((subExpr) => evaluateLogicExpression(subExpr, ctx));
  }

  // NOT 表达式：取反
  if ("not" in expr) {
    return !evaluateLogicExpression(expr.not, ctx);
  }

  // 路径表达式：解析为布尔值
  if ("path" in expr) {
    const value = resolveDynamicValue({ path: expr.path }, dataModel);
    return Boolean(value);
  }

  // 相等比较
  if ("eq" in expr) {
    const [left, right] = expr.eq;
    const leftValue = resolveDynamicValue(left, dataModel);
    const rightValue = resolveDynamicValue(right, dataModel);
    return leftValue === rightValue;
  }

  // 不相等比较
  if ("neq" in expr) {
    const [left, right] = expr.neq;
    const leftValue = resolveDynamicValue(left, dataModel);
    const rightValue = resolveDynamicValue(right, dataModel);
    return leftValue !== rightValue;
  }

  // 大于比较
  if ("gt" in expr) {
    const [left, right] = expr.gt;
    const leftValue = resolveDynamicValue(
      left as DynamicValue<number>,
      dataModel,
    );
    const rightValue = resolveDynamicValue(
      right as DynamicValue<number>,
      dataModel,
    );
    if (typeof leftValue === "number" && typeof rightValue === "number") {
      return leftValue > rightValue;
    }
    return false;
  }

  // 大于等于比较
  if ("gte" in expr) {
    const [left, right] = expr.gte;
    const leftValue = resolveDynamicValue(
      left as DynamicValue<number>,
      dataModel,
    );
    const rightValue = resolveDynamicValue(
      right as DynamicValue<number>,
      dataModel,
    );
    if (typeof leftValue === "number" && typeof rightValue === "number") {
      return leftValue >= rightValue;
    }
    return false;
  }

  // 小于比较
  if ("lt" in expr) {
    const [left, right] = expr.lt;
    const leftValue = resolveDynamicValue(
      left as DynamicValue<number>,
      dataModel,
    );
    const rightValue = resolveDynamicValue(
      right as DynamicValue<number>,
      dataModel,
    );
    if (typeof leftValue === "number" && typeof rightValue === "number") {
      return leftValue < rightValue;
    }
    return false;
  }

  // 小于等于比较
  if ("lte" in expr) {
    const [left, right] = expr.lte;
    const leftValue = resolveDynamicValue(
      left as DynamicValue<number>,
      dataModel,
    );
    const rightValue = resolveDynamicValue(
      right as DynamicValue<number>,
      dataModel,
    );
    if (typeof leftValue === "number" && typeof rightValue === "number") {
      return leftValue <= rightValue;
    }
    return false;
  }

  return false;
}

/**
 * 评估可见性条件
 *
 * 根据条件类型评估元素是否应该可见
 *
 * @param condition - 可见性条件（undefined 表示始终可见）
 * @param ctx - 可见性上下文
 * @returns 元素是否可见
 *
 * @example
 * ```typescript
 * // 无条件（始终可见）
 * evaluateVisibility(undefined, { dataModel: {} }); // true
 *
 * // 布尔值
 * evaluateVisibility(true, { dataModel: {} }); // true
 * evaluateVisibility(false, { dataModel: {} }); // false
 *
 * // 路径引用
 * evaluateVisibility(
 *   { path: "/user.isAdmin" },
 *   { dataModel: { user: { isAdmin: true } } }
 * ); // true
 *
 * // 认证状态
 * evaluateVisibility(
 *   { auth: "signedIn" },
 *   { dataModel: {}, authState: { isSignedIn: true } }
 * ); // true
 *
 * // 逻辑表达式
 * evaluateVisibility(
 *   { and: [{ path: "/isAdmin" }, { path: "/active" }] },
 *   { dataModel: { isAdmin: true, active: true } }
 * ); // true
 * ```
 */
export function evaluateVisibility(
  condition: VisibilityCondition | undefined,
  ctx: VisibilityContext,
): boolean {
  // 无条件 = 可见
  if (condition === undefined) {
    return true;
  }

  // 布尔字面量
  if (typeof condition === "boolean") {
    return condition;
  }

  // 路径引用（确保不是逻辑表达式）
  if ("path" in condition && !("and" in condition) && !("or" in condition)) {
    const value = resolveDynamicValue({ path: condition.path }, ctx.dataModel);
    return Boolean(value);
  }

  // 认证条件
  if ("auth" in condition) {
    const isSignedIn = ctx.authState?.isSignedIn ?? false;
    if (condition.auth === "signedIn") {
      return isSignedIn;
    }
    if (condition.auth === "signedOut") {
      return !isSignedIn;
    }
    return false;
  }

  // 逻辑表达式
  return evaluateLogicExpression(condition as LogicExpression, ctx);
}

/**
 * 创建可见性条件的辅助函数
 *
 * 提供便捷的方法来创建各种类型的可见性条件
 *
 * @example
 * ```typescript
 * // 基本条件
 * visibility.always; // true
 * visibility.never; // false
 * visibility.when("/user.isAdmin"); // { path: "/user.isAdmin" }
 * visibility.signedIn; // { auth: "signedIn" }
 * visibility.signedOut; // { auth: "signedOut" }
 *
 * // 逻辑运算
 * visibility.and(
 *   visibility.signedIn,
 *   visibility.eq({ path: "/role" }, "admin")
 * );
 *
 * visibility.or(
 *   visibility.signedIn,
 *   visibility.when("/allowGuest")
 * );
 *
 * visibility.not(visibility.when("/hidden"));
 *
 * // 比较运算
 * visibility.eq({ path: "/role" }, "admin");
 * visibility.neq({ path: "/status" }, "deleted");
 * visibility.gt({ path: "/age" }, 18);
 * visibility.gte({ path: "/score" }, 60);
 * visibility.lt({ path: "/count" }, 100);
 * visibility.lte({ path: "/limit" }, 50);
 * ```
 */
export const visibility = {
  /** 始终可见 */
  always: true as const,

  /** 永不可见 */
  never: false as const,

  /** 当路径为真值时可见 */
  when: (path: string): VisibilityCondition => ({ path }),

  /** 已登录时可见 */
  signedIn: { auth: "signedIn" } as const,

  /** 未登录时可见 */
  signedOut: { auth: "signedOut" } as const,

  /** AND 多个条件（所有条件都必须为 true） */
  and: (...conditions: LogicExpression[]): LogicExpression => ({
    and: conditions,
  }),

  /** OR 多个条件（至少一个条件为 true） */
  or: (...conditions: LogicExpression[]): LogicExpression => ({
    or: conditions,
  }),

  /** NOT 条件（取反） */
  not: (condition: LogicExpression): LogicExpression => ({ not: condition }),

  /** 相等检查 */
  eq: (left: DynamicValue, right: DynamicValue): LogicExpression => ({
    eq: [left, right],
  }),

  /** 不相等检查 */
  neq: (left: DynamicValue, right: DynamicValue): LogicExpression => ({
    neq: [left, right],
  }),

  /** 大于检查 */
  gt: (
    left: DynamicValue<number>,
    right: DynamicValue<number>,
  ): LogicExpression => ({ gt: [left, right] }),

  /** 大于等于检查 */
  gte: (
    left: DynamicValue<number>,
    right: DynamicValue<number>,
  ): LogicExpression => ({ gte: [left, right] }),

  /** 小于检查 */
  lt: (
    left: DynamicValue<number>,
    right: DynamicValue<number>,
  ): LogicExpression => ({ lt: [left, right] }),

  /** 小于等于检查 */
  lte: (
    left: DynamicValue<number>,
    right: DynamicValue<number>,
  ): LogicExpression => ({ lte: [left, right] }),
};
