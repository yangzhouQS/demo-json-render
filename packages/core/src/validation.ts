// ============================================================================
// @json-render/core - 验证规则和函数模块
// ============================================================================
// 本模块提供验证规则定义和验证函数
//
// 主要功能：
// - 定义验证检查和验证配置
// - 提供内置验证函数（required、email、minLength 等）
// - 支持自定义验证函数
// - 运行验证检查并返回结果
// - 提供创建验证检查的辅助函数
//
// 依赖关系：
// - 依赖 types 模块中的 DynamicValue 和 DataModel 类型
// - 依赖 visibility 模块中的逻辑表达式
// - 使用 zod 进行运行时类型验证
//
// 使用示例：
// ```typescript
// import {
//   runValidation,
//   runValidationCheck,
//   check,
//   builtInValidationFunctions
// } from '@json-render/core';
//
// // 运行验证
// const result = runValidation(config, {
//   value: "test@example.com",
//   dataModel: {}
// });
//
// // 创建验证检查
// const emailCheck = check.email("Invalid email");
// const lengthCheck = check.minLength(5, "Too short");
// ```

import { z } from "zod";
import type { DynamicValue, DataModel, LogicExpression } from "./types";
import { DynamicValueSchema, resolveDynamicValue } from "./types";
import { LogicExpressionSchema, evaluateLogicExpression } from "./visibility";

/**
 * 验证检查定义
 *
 * 定义单个验证检查的配置
 *
 * @example
 * ```typescript
 * const emailCheck: ValidationCheck = {
 *   fn: "email",
 *   message: "Please enter a valid email address"
 * };
 *
 * const lengthCheck: ValidationCheck = {
 *   fn: "minLength",
 *   args: { min: 5 },
 *   message: "Must be at least 5 characters"
 * };
 * ```
 */
export interface ValidationCheck {
  /** 函数名称（内置或来自目录） */
  fn: string;
  /** 函数的额外参数（支持动态值） */
  args?: Record<string, DynamicValue>;
  /** 检查失败时显示的错误消息 */
  message: string;
}

/**
 * 字段的验证配置
 *
 * 定义字段的完整验证配置
 *
 * @example
 * ```typescript
 * const config: ValidationConfig = {
 *   checks: [
 *     { fn: "required", message: "This field is required" },
 *     { fn: "email", message: "Invalid email" }
 *   ],
 *   validateOn: "blur",
 *   enabled: { path: "/showValidation" }
 * };
 * ```
 */
export interface ValidationConfig {
  /** 要运行的检查数组 */
  checks?: ValidationCheck[];
  /** 何时运行验证 */
  validateOn?: "change" | "blur" | "submit";
  /** 验证启用的条件 */
  enabled?: LogicExpression;
}

/**
 * 验证检查的 Zod Schema
 */
export const ValidationCheckSchema = z.object({
  fn: z.string(),
  args: z.record(z.string(), DynamicValueSchema).optional(),
  message: z.string(),
});

/**
 * 验证配置的 Zod Schema
 */
export const ValidationConfigSchema = z.object({
  checks: z.array(ValidationCheckSchema).optional(),
  validateOn: z.enum(["change", "blur", "submit"]).optional(),
  enabled: LogicExpressionSchema.optional(),
});

/**
 * 验证函数类型
 *
 * 定义验证函数的签名
 *
 * @param value - 要验证的值
 * @param args - 验证函数的参数
 * @returns 是否通过验证
 *
 * @example
 * ```typescript
 * const customCheck: ValidationFunction = (value, args) => {
 *   return value !== null && value !== undefined;
 * };
 * ```
 */
export type ValidationFunction = (
  value: unknown,
  args?: Record<string, unknown>,
) => boolean;

/**
 * 目录中的验证函数定义
 *
 * 定义目录中可用的自定义验证函数
 *
 * @example
 * ```typescript
 * const customFunction: ValidationFunctionDefinition = {
 *   validate: (value) => value !== null,
 *   description: "Check if value is not null"
 * };
 * ```
 */
export interface ValidationFunctionDefinition {
  /** 验证函数 */
  validate: ValidationFunction;
  /** AI 生成时使用的描述 */
  description?: string;
}

/**
 * 内置验证函数
 *
 * 提供常用的验证函数
 *
 * @example
 * ```typescript
 * // 必填验证
 * builtInValidationFunctions.required("test"); // true
 * builtInValidationFunctions.required(""); // false
 *
 * // 邮箱验证
 * builtInValidationFunctions.email("test@example.com"); // true
 * builtInValidationFunctions.email("invalid"); // false
 *
 * // 最小长度验证
 * builtInValidationFunctions.minLength("hello", { min: 3 }); // true
 * builtInValidationFunctions.minLength("hi", { min: 3 }); // false
 * ```
 */
export const builtInValidationFunctions: Record<string, ValidationFunction> = {
  /**
   * 检查值是否为 null、undefined 或空字符串
   *
   * @param value - 要验证的值
   * @returns 是否通过验证
   */
  required: (value: unknown) => {
    if (value === null || value === undefined) return false;
    if (typeof value === "string") return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0;
    return true;
  },

  /**
   * 检查值是否为有效的邮箱地址
   *
   * @param value - 要验证的值
   * @returns 是否通过验证
   */
  email: (value: unknown) => {
    if (typeof value !== "string") return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  },

  /**
   * 检查字符串的最小长度
   *
   * @param value - 要验证的值
   * @param args - 参数对象，包含 min 属性
   * @returns 是否通过验证
   */
  minLength: (value: unknown, args?: Record<string, unknown>) => {
    if (typeof value !== "string") return false;
    const min = args?.min;
    if (typeof min !== "number") return false;
    return value.length >= min;
  },

  /**
   * 检查字符串的最大长度
   *
   * @param value - 要验证的值
   * @param args - 参数对象，包含 max 属性
   * @returns 是否通过验证
   */
  maxLength: (value: unknown, args?: Record<string, unknown>) => {
    if (typeof value !== "string") return false;
    const max = args?.max;
    if (typeof max !== "number") return false;
    return value.length <= max;
  },

  /**
   * 检查字符串是否匹配正则表达式模式
   *
   * @param value - 要验证的值
   * @param args - 参数对象，包含 pattern 属性
   * @returns 是否通过验证
   */
  pattern: (value: unknown, args?: Record<string, unknown>) => {
    if (typeof value !== "string") return false;
    const pattern = args?.pattern;
    if (typeof pattern !== "string") return false;
    try {
      return new RegExp(pattern).test(value);
    } catch {
      return false;
    }
  },

  /**
   * 检查数字的最小值
   *
   * @param value - 要验证的值
   * @param args - 参数对象，包含 min 属性
   * @returns 是否通过验证
   */
  min: (value: unknown, args?: Record<string, unknown>) => {
    if (typeof value !== "number") return false;
    const min = args?.min;
    if (typeof min !== "number") return false;
    return value >= min;
  },

  /**
   * 检查数字的最大值
   *
   * @param value - 要验证的值
   * @param args - 参数对象，包含 max 属性
   * @returns 是否通过验证
   */
  max: (value: unknown, args?: Record<string, unknown>) => {
    if (typeof value !== "number") return false;
    const max = args?.max;
    if (typeof max !== "number") return false;
    return value <= max;
  },

  /**
   * 检查值是否为数字
   *
   * @param value - 要验证的值
   * @returns 是否通过验证
   */
  numeric: (value: unknown) => {
    if (typeof value === "number") return !isNaN(value);
    if (typeof value === "string") return !isNaN(parseFloat(value));
    return false;
  },

  /**
   * 检查值是否为有效的 URL
   *
   * @param value - 要验证的值
   * @returns 是否通过验证
   */
  url: (value: unknown) => {
    if (typeof value !== "string") return false;
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * 检查值是否匹配另一个字段
   *
   * @param value - 要验证的值
   * @param args - 参数对象，包含 other 属性
   * @returns 是否通过验证
   */
  matches: (value: unknown, args?: Record<string, unknown>) => {
    const other = args?.other;
    return value === other;
  },
};

/**
 * 单个验证检查的结果
 *
 * @example
 * ```typescript
 * const result: ValidationCheckResult = {
 *   fn: "email",
 *   valid: true,
 *   message: "Invalid email address"
 * };
 * ```
 */
export interface ValidationCheckResult {
  /** 验证函数名称 */
  fn: string;
  /** 是否通过验证 */
  valid: boolean;
  /** 错误消息 */
  message: string;
}

/**
 * 字段的完整验证结果
 *
 * @example
 * ```typescript
 * const result: ValidationResult = {
 *   valid: false,
 *   errors: ["Invalid email", "Too short"],
 *   checks: [
 *     { fn: "email", valid: false, message: "Invalid email" },
 *     { fn: "minLength", valid: false, message: "Too short" }
 *   ]
 * };
 * ```
 */
export interface ValidationResult {
  /** 是否全部通过验证 */
  valid: boolean;
  /** 错误消息列表 */
  errors: string[];
  /** 所有检查的结果 */
  checks: ValidationCheckResult[];
}

/**
 * 运行验证的上下文
 *
 * 提供运行验证所需的所有信息
 *
 * @example
 * ```typescript
 * const ctx: ValidationContext = {
 *   value: "test@example.com",
 *   dataModel: { user: { email: "test@example.com" } },
 *   customFunctions: {
 *     customCheck: (value) => value !== null
 *   }
 * };
 * ```
 */
export interface ValidationContext {
  /** 当前要验证的值 */
  value: unknown;
  /** 用于解析路径的完整数据模型 */
  dataModel: DataModel;
  /** 来自目录的自定义验证函数 */
  customFunctions?: Record<string, ValidationFunction>;
}

/**
 * 运行单个验证检查
 *
 * 解析参数中的动态值，查找验证函数并执行验证
 *
 * @param check - 验证检查定义
 * @param ctx - 验证上下文
 * @returns 验证检查结果
 *
 * @example
 * ```typescript
 * const result = runValidationCheck({
 *   fn: "email",
 *   message: "Invalid email"
 * }, {
 *   value: "test@example.com",
 *   dataModel: {}
 * });
 * // result = { fn: "email", valid: true, message: "Invalid email" }
 * ```
 */
export function runValidationCheck(
  check: ValidationCheck,
  ctx: ValidationContext,
): ValidationCheckResult {
  const { value, dataModel, customFunctions } = ctx;

  // 解析参数中的动态值
  const resolvedArgs: Record<string, unknown> = {};
  if (check.args) {
    for (const [key, argValue] of Object.entries(check.args)) {
      resolvedArgs[key] = resolveDynamicValue(argValue, dataModel);
    }
  }

  // 查找验证函数（优先使用自定义函数）
  const fn =
    builtInValidationFunctions[check.fn] ?? customFunctions?.[check.fn];

  // 如果找不到函数，输出警告但不失败
  if (!fn) {
    console.warn(`Unknown validation function: ${check.fn}`);
    return {
      fn: check.fn,
      valid: true, // 未知函数不导致失败
      message: check.message,
    };
  }

  // 执行验证函数
  const valid = fn(value, resolvedArgs);

  return {
    fn: check.fn,
    valid,
    message: check.message,
  };
}

/**
 * 运行字段的所有验证检查
 *
 * 检查验证是否启用，然后运行所有验证检查
 *
 * @param config - 验证配置
 * @param ctx - 验证上下文（可选包含认证状态）
 * @returns 完整验证结果
 *
 * @example
 * ```typescript
 * const result = runValidation({
 *   checks: [
 *     { fn: "required", message: "Required" },
 *     { fn: "email", message: "Invalid email" }
 *   ],
 *   validateOn: "blur"
 * }, {
 *   value: "test@example.com",
 *   dataModel: {},
 *   authState: { isSignedIn: true }
 * });
 * ```
 */
export function runValidation(
  config: ValidationConfig,
  ctx: ValidationContext & { authState?: { isSignedIn: boolean } },
): ValidationResult {
  const checks: ValidationCheckResult[] = [];
  const errors: string[] = [];

  // 检查验证是否启用
  if (config.enabled) {
    const enabled = evaluateLogicExpression(config.enabled, {
      dataModel: ctx.dataModel,
      authState: ctx.authState,
    });
    if (!enabled) {
      return { valid: true, errors: [], checks: [] };
    }
  }

  // 运行每个检查
  if (config.checks) {
    for (const check of config.checks) {
      const result = runValidationCheck(check, ctx);
      checks.push(result);
      if (!result.valid) {
        errors.push(result.message);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    checks,
  };
}

/**
 * 创建验证检查的辅助函数
 *
 * 提供便捷的方法来创建各种类型的验证检查
 *
 * @example
 * ```typescript
 * // 必填检查
 * const required = check.required("This field is required");
 *
 * // 邮箱检查
 * const email = check.email("Invalid email address");
 *
 * // 最小长度检查
 * const minLength = check.minLength(5, "Too short");
 *
 * // 模式检查
 * const pattern = check.pattern("^[A-Z]+$", "Must be uppercase");
 *
 * // 匹配检查
 * const matches = check.matches("/password", "Passwords must match");
 * ```
 */
export const check = {
  /** 创建必填检查 */
  required: (message = "This field is required"): ValidationCheck => ({
    fn: "required",
    message,
  }),

  /** 创建邮箱检查 */
  email: (message = "Invalid email address"): ValidationCheck => ({
    fn: "email",
    message,
  }),

  /** 创建最小长度检查 */
  minLength: (min: number, message?: string): ValidationCheck => ({
    fn: "minLength",
    args: { min },
    message: message ?? `Must be at least ${min} characters`,
  }),

  /** 创建最大长度检查 */
  maxLength: (max: number, message?: string): ValidationCheck => ({
    fn: "maxLength",
    args: { max },
    message: message ?? `Must be at most ${max} characters`,
  }),

  /** 创建模式检查 */
  pattern: (pattern: string, message = "Invalid format"): ValidationCheck => ({
    fn: "pattern",
    args: { pattern },
    message,
  }),

  /** 创建最小值检查 */
  min: (min: number, message?: string): ValidationCheck => ({
    fn: "min",
    args: { min },
    message: message ?? `Must be at least ${min}`,
  }),

  /** 创建最大值检查 */
  max: (max: number, message?: string): ValidationCheck => ({
    fn: "max",
    args: { max },
    message: message ?? `Must be at most ${max}`,
  }),

  /** 创建 URL 检查 */
  url: (message = "Invalid URL"): ValidationCheck => ({
    fn: "url",
    message,
  }),

  /** 创建匹配检查 */
  matches: (
    otherPath: string,
    message = "Fields must match",
  ): ValidationCheck => ({
    fn: "matches",
    args: { other: { path: otherPath } },
    message,
  }),
};
