// ============================================================================
// @json-render/core - 动作定义和执行模块
// ============================================================================
// 本模块提供动作定义、解析和执行功能
//
// 主要功能：
// - 定义动作的结构和验证 Schema
// - 解析动作中的动态值
// - 执行动作并处理成功/错误回调
// - 提供创建动作的辅助函数
//
// 依赖关系：
// - 依赖 types 模块中的 DynamicValue 和 DataModel 类型
// - 使用 zod 进行运行时类型验证
//
// 使用示例：
// ```typescript
// import {
//   resolveAction,
//   executeAction,
//   action,
//   interpolateString
// } from '@json-render/core';
//
// // 创建动作
// const myAction = action.simple('submit', { userId: { path: '/user/id' } });
//
// // 解析动作
// const resolved = resolveAction(myAction, dataModel);
//
// // 执行动作
// await executeAction({
//   action: resolved,
//   handler: async (params) => { /* ... */ },
//   setData: (path, value) => { /* ... */ }
// });
// ```

import { z } from "zod";
import type { DynamicValue, DataModel } from "./types";
import { DynamicValueSchema, resolveDynamicValue } from "./types";

/**
 * 确认对话框配置
 *
 * 用于在执行危险操作前显示确认对话框
 *
 * @example
 * ```typescript
 * const confirm: ActionConfirm = {
 *   title: "Delete Item",
 *   message: "Are you sure you want to delete this item?",
 *   confirmLabel: "Delete",
 *   cancelLabel: "Cancel",
 *   variant: "danger"
 * };
 * ```
 */
export interface ActionConfirm {
  /** 对话框标题 */
  title: string;
  /** 对话框消息 */
  message: string;
  /** 确认按钮文本 */
  confirmLabel?: string;
  /** 取消按钮文本 */
  cancelLabel?: string;
  /** 对话框变体：默认或危险 */
  variant?: "default" | "danger";
}

/**
 * 动作成功处理程序
 *
 * 定义动作执行成功后的处理方式
 *
 * @example
 * ```typescript
 * // 导航到新页面
 * const onSuccess1: ActionOnSuccess = { navigate: "/dashboard" };
 *
 * // 更新数据模型
 * const onSuccess2: ActionOnSuccess = { set: { "/message": "Success!" } };
 *
 * // 执行另一个动作
 * const onSuccess3: ActionOnSuccess = { action: "refresh" };
 * ```
 */
export type ActionOnSuccess =
  | { navigate: string }
  | { set: Record<string, unknown> }
  | { action: string };

/**
 * 动作错误处理程序
 *
 * 定义动作执行失败后的处理方式
 *
 * @example
 * ```typescript
 * // 更新数据模型显示错误
 * const onError1: ActionOnError = { set: { "/error": "$error.message" } };
 *
 * // 执行错误处理动作
 * const onError2: ActionOnError = { action: "showError" };
 * ```
 */
export type ActionOnError =
  | { set: Record<string, unknown> }
  | { action: string };

/**
 * 动作定义
 *
 * 完整的动作定义，包含参数、确认对话框和回调处理
 *
 * @example
 * ```typescript
 * const deleteAction: Action = {
 *   name: "deleteItem",
 *   params: { itemId: { path: "/selectedItem/id" } },
 *   confirm: {
 *     title: "Delete Item",
 *     message: "Are you sure?",
 *     variant: "danger"
 *   },
 *   onSuccess: { navigate: "/items" },
 *   onError: { set: { "/error": "$error.message" } }
 * };
 * ```
 */
export interface Action {
  /** 动作名称（必须在目录中） */
  name: string;
  /** 传递给动作处理程序的参数（支持动态值） */
  params?: Record<string, DynamicValue>;
  /** 执行前的确认对话框 */
  confirm?: ActionConfirm;
  /** 执行成功后的处理程序 */
  onSuccess?: ActionOnSuccess;
  /** 执行失败后的处理程序 */
  onError?: ActionOnError;
}

/**
 * 确认对话框的 Zod Schema
 */
export const ActionConfirmSchema = z.object({
  title: z.string(),
  message: z.string(),
  confirmLabel: z.string().optional(),
  cancelLabel: z.string().optional(),
  variant: z.enum(["default", "danger"]).optional(),
});

/**
 * 成功处理程序的 Zod Schema
 */
export const ActionOnSuccessSchema = z.union([
  z.object({ navigate: z.string() }),
  z.object({ set: z.record(z.string(), z.unknown()) }),
  z.object({ action: z.string() }),
]);

/**
 * 错误处理程序的 Zod Schema
 */
export const ActionOnErrorSchema = z.union([
  z.object({ set: z.record(z.string(), z.unknown()) }),
  z.object({ action: z.string() }),
]);

/**
 * 完整动作的 Zod Schema
 */
export const ActionSchema = z.object({
  name: z.string(),
  params: z.record(z.string(), DynamicValueSchema).optional(),
  confirm: ActionConfirmSchema.optional(),
  onSuccess: ActionOnSuccessSchema.optional(),
  onError: ActionOnErrorSchema.optional(),
});

/**
 * 动作处理函数类型
 *
 * 定义动作处理程序的函数签名
 *
 * @template TParams - 参数类型
 * @template TResult - 返回值类型
 *
 * @example
 * ```typescript
 * const handler: ActionHandler<{ id: string }, void> = async (params) => {
 *   await api.deleteItem(params.id);
 * };
 * ```
 */
export type ActionHandler<
  TParams = Record<string, unknown>,
  TResult = unknown,
> = (params: TParams) => Promise<TResult> | TResult;

/**
 * 目录中的动作定义
 *
 * 定义目录中可用的动作及其参数验证
 *
 * @template TParams - 参数类型
 *
 * @example
 * ```typescript
 * const deleteItemAction: ActionDefinition<{ id: string }> = {
 *   params: z.object({ id: z.string() }),
 *   description: "Delete an item by ID"
 * };
 * ```
 */
export interface ActionDefinition<TParams = Record<string, unknown>> {
  /** 用于参数验证的 Zod Schema */
  params?: z.ZodType<TParams>;
  /** AI 生成时使用的描述 */
  description?: string;
}

/**
 * 已解析的动作
 *
 * 所有动态值都已解析为实际值的动作
 *
 * @example
 * ```typescript
 * const resolved: ResolvedAction = {
 *   name: "submit",
 *   params: { userId: "123", data: { name: "John" } },
 *   confirm: { title: "Confirm", message: "Submit?" },
 *   onSuccess: { navigate: "/success" },
 *   onError: { set: { "/error": "Failed" } }
 * };
 * ```
 */
export interface ResolvedAction {
  /** 动作名称 */
  name: string;
  /** 已解析的参数（所有动态值已解析） */
  params: Record<string, unknown>;
  /** 确认对话框（已插值） */
  confirm?: ActionConfirm;
  /** 成功处理程序 */
  onSuccess?: ActionOnSuccess;
  /** 错误处理程序 */
  onError?: ActionOnError;
}

/**
 * 解析动作中的所有动态值
 *
 * 将动作中的动态值路径引用解析为实际值
 * 同时对确认对话框消息进行插值处理
 *
 * @param action - 要解析的动作
 * @param dataModel - 数据模型
 * @returns 已解析的动作
 *
 * @example
 * ```typescript
 * const action: Action = {
 *   name: "submit",
 *   params: { userId: { path: "/user/id" } },
 *   confirm: {
 *     title: "Submit for ${/user/name}",
 *     message: "Are you sure?"
 *   }
 * };
 *
 * const resolved = resolveAction(action, { user: { id: "123", name: "John" } });
 * // resolved = {
 * //   name: "submit",
 * //   params: { userId: "123" },
 * //   confirm: { title: "Submit for John", message: "Are you sure?" }
 * // }
 * ```
 */
export function resolveAction(
  action: Action,
  dataModel: DataModel,
): ResolvedAction {
  const resolvedParams: Record<string, unknown> = {};

  // 解析参数中的动态值
  if (action.params) {
    for (const [key, value] of Object.entries(action.params)) {
      resolvedParams[key] = resolveDynamicValue(value, dataModel);
    }
  }

  // 如果存在确认对话框，对消息进行插值
  let confirm = action.confirm;
  if (confirm) {
    confirm = {
      ...confirm,
      message: interpolateString(confirm.message, dataModel),
      title: interpolateString(confirm.title, dataModel),
    };
  }

  return {
    name: action.name,
    params: resolvedParams,
    confirm,
    onSuccess: action.onSuccess,
    onError: action.onError,
  };
}

/**
 * 插值字符串中的路径表达式
 *
 * 将字符串中的 `${path}` 表达式替换为实际值
 *
 * @param template - 包含插值表达式的模板字符串
 * @param dataModel - 数据模型
 * @returns 插值后的字符串
 *
 * @example
 * ```typescript
 * const template = "Hello, ${/user/name}!";
 * const dataModel = { user: { name: "John" } };
 * interpolateString(template, dataModel); // "Hello, John!"
 * ```
 */
export function interpolateString(
  template: string,
  dataModel: DataModel,
): string {
  return template.replace(/\$\{([^}]+)\}/g, (_, path) => {
    const value = resolveDynamicValue({ path }, dataModel);
    return String(value ?? "");
  });
}

/**
 * 动作执行上下文
 *
 * 提供执行动作所需的所有上下文信息
 *
 * @example
 * ```typescript
 * const ctx: ActionExecutionContext = {
 *   action: resolvedAction,
 *   handler: async (params) => { /* ... */ },
 *   setData: (path, value) => { /* ... */ },
 *   navigate: (path) => { /* ... */ },
 *   executeAction: async (name) => { /* ... */ }
 * };
 * ```
 */
export interface ActionExecutionContext {
  /** 已解析的动作 */
  action: ResolvedAction;
  /** 来自宿主的动作处理程序 */
  handler: ActionHandler;
  /** 更新数据模型的函数 */
  setData: (path: string, value: unknown) => void;
  /** 导航函数（可选） */
  navigate?: (path: string) => void;
  /** 执行另一个动作的函数（可选） */
  executeAction?: (name: string) => Promise<void>;
}

/**
 * 执行动作并处理所有回调
 *
 * 执行动作处理程序，并根据结果调用相应的回调
 *
 * @param ctx - 动作执行上下文
 * @throws 如果动作执行失败且没有错误处理程序，则抛出异常
 *
 * @example
 * ```typescript
 * await executeAction({
 *   action: resolvedAction,
 *   handler: async (params) => {
 *     // 执行动作逻辑
 *     return await api.submit(params);
 *   },
 *   setData: (path, value) => {
 *     // 更新数据模型
 *   },
 *   navigate: (path) => {
 *     // 导航到新页面
 *   },
 *   executeAction: async (name) => {
 *     // 执行另一个动作
 *   }
 * });
 * ```
 */
export async function executeAction(
  ctx: ActionExecutionContext,
): Promise<void> {
  const { action, handler, setData, navigate, executeAction } = ctx;

  try {
    // 执行动作处理程序
    await handler(action.params);

    // 处理成功回调
    if (action.onSuccess) {
      if ("navigate" in action.onSuccess && navigate) {
        // 导航到指定路径
        navigate(action.onSuccess.navigate);
      } else if ("set" in action.onSuccess) {
        // 更新数据模型
        for (const [path, value] of Object.entries(action.onSuccess.set)) {
          setData(path, value);
        }
      } else if ("action" in action.onSuccess && executeAction) {
        // 执行另一个动作
        await executeAction(action.onSuccess.action);
      }
    }
  } catch (error) {
    // 处理错误回调
    if (action.onError) {
      if ("set" in action.onError) {
        // 更新数据模型显示错误
        for (const [path, value] of Object.entries(action.onError.set)) {
          // 将 $error.message 替换为实际错误消息
          const resolvedValue =
            typeof value === "string" && value === "$error.message"
              ? (error as Error).message
              : value;
          setData(path, resolvedValue);
        }
      } else if ("action" in action.onError && executeAction) {
        // 执行错误处理动作
        await executeAction(action.onError.action);
      }
    } else {
      // 没有错误处理程序，重新抛出异常
      throw error;
    }
  }
}

/**
 * 创建动作的辅助函数
 *
 * 提供便捷的方法来创建各种类型的动作
 *
 * @example
 * ```typescript
 * // 创建简单动作
 * const simple = action.simple('submit', { data: { path: '/formData' } });
 *
 * // 创建带确认的动作
 * const withConfirm = action.withConfirm('delete', {
 *   title: "Delete",
 *   message: "Are you sure?",
 *   variant: "danger"
 * });
 *
 * // 创建带成功处理的动作
 * const withSuccess = action.withSuccess('save', {
 *   navigate: '/success'
 * });
 * ```
 */
export const action = {
  /** 创建简单动作 */
  simple: (name: string, params?: Record<string, DynamicValue>): Action => ({
    name,
    params,
  }),

  /** 创建带确认对话框的动作 */
  withConfirm: (
    name: string,
    confirm: ActionConfirm,
    params?: Record<string, DynamicValue>,
  ): Action => ({
    name,
    params,
    confirm,
  }),

  /** 创建带成功处理程序的动作 */
  withSuccess: (
    name: string,
    onSuccess: ActionOnSuccess,
    params?: Record<string, DynamicValue>,
  ): Action => ({
    name,
    params,
    onSuccess,
  }),
};
