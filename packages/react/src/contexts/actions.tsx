// ============================================================================
// @json-render/react - 动作 Context 模块
// ============================================================================
// 本模块提供动作执行和管理的 React Context
//
// 主要功能：
// - 提供动作注册和执行功能
// - 支持动作确认对话框
// - 跟踪动作加载状态
// - 支持动作成功/错误回调
//
// 依赖关系：
// - 依赖 @json-render/core 包中的动作函数
// - 依赖 data Context 获取数据模型
// - 使用 React Context API 进行状态管理
//
// 使用示例：
// ```typescript
// import { ActionProvider, useActions, useAction } from '@json-render/react';
//
// // 使用 Provider 包裹应用
// <ActionProvider
//   handlers={{
//     submit: async (params) => { /* ... */ },
//     delete: async (params) => { /* ... */ }
//   }}
//   navigate={(path) => router.push(path)}
// >
//   <App />
// </ActionProvider>
//
// // 在组件中使用
// function MyComponent() {
//   const { execute, loadingActions } = useActions();
//   const { execute: handleSubmit, isLoading } = useAction({
//     name: "submit",
//     params: { data: { path: "/formData" } }
//   });
//
//   return <button onClick={handleSubmit} disabled={isLoading}>Submit</button>;
// }
// ```

"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";
import {
  resolveAction,
  executeAction,
  type Action,
  type ActionHandler,
  type ActionConfirm,
  type ResolvedAction,
} from "@json-render/core";
import { useData } from "./data";

/**
 * 待确认状态
 *
 * 表示等待用户确认的动作
 *
 * @example
 * ```typescript
 * const pending: PendingConfirmation = {
 *   action: {
 *     name: "delete",
 *     params: { id: "123" },
 *     confirm: { title: "Delete", message: "Are you sure?" }
 *   },
 *   handler: async (params) => { /* ... */ },
 *   resolve: () => { /* 确认后执行 */ },
 *   reject: () => { /* 取消后执行 */ }
 * };
 * ```
 */
export interface PendingConfirmation {
  /** 已解析的动作 */
  action: ResolvedAction;
  /** 动作处理程序 */
  handler: ActionHandler;
  /** 确认回调 */
  resolve: () => void;
  /** 取消回调 */
  reject: () => void;
}

/**
 * 动作 Context 值
 *
 * 提供完整的动作管理功能
 *
 * @example
 * ```typescript
 * const {
 *   handlers,
 *   loadingActions,
 *   pendingConfirmation,
 *   execute,
 *   confirm,
 *   cancel,
 *   registerHandler
 * } = useActions();
 *
 * // 执行动作
 * execute({ name: "submit", params: { data: "..." } });
 *
 * // 注册动作处理程序
 * registerHandler("customAction", async (params) => { /* ... */ });
 * ```
 */
export interface ActionContextValue {
  /** 已注册的动作处理程序 */
  handlers: Record<string, ActionHandler>;
  /** 当前正在加载的动作名称集合 */
  loadingActions: Set<string>;
  /** 待确认对话框 */
  pendingConfirmation: PendingConfirmation | null;
  /** 执行动作 */
  execute: (action: Action) => Promise<void>;
  /** 确认待处理的动作 */
  confirm: () => void;
  /** 取消待处理的动作 */
  cancel: () => void;
  /** 注册动作处理程序 */
  registerHandler: (name: string, handler: ActionHandler) => void;
}

const ActionContext = createContext<ActionContextValue | null>(null);

/**
 * ActionProvider 属性
 *
 * @example
 * ```typescript
 * <ActionProvider
 *   handlers={{
 *     submit: async (params) => { await api.submit(params); },
 *     delete: async (params) => { await api.delete(params); }
 *   }}
 *   navigate={(path) => router.push(path)}
 * >
 *   <App />
 * </ActionProvider>
 * ```
 */
export interface ActionProviderProps {
  /** 初始动作处理程序 */
  handlers?: Record<string, ActionHandler>;
  /** 导航函数 */
  navigate?: (path: string) => void;
  children: ReactNode;
}

/**
 * 动作执行 Context 提供者
 *
 * 管理动作的注册、执行和状态跟踪
 *
 * @param handlers - 初始动作处理程序（默认为空对象）
 * @param navigate - 导航函数（用于 onSuccess 导航）
 * @param children - 子组件
 *
 * @example
 * ```typescript
 * function App() {
 *   return (
 *     <ActionProvider
 *       handlers={{
 *         // 注册动作处理程序
 *         submit: async (params) => {
 *           const result = await api.submitForm(params);
 *           return result;
 *         },
 *         delete: async (params) => {
 *           await api.deleteItem(params.id);
 *         },
 *         navigate: async (params) => {
 *           router.push(params.path);
 *         }
 *       }}
 *       navigate={(path) => router.push(path)}
 *     >
 *       <MyComponent />
 *     </ActionProvider>
 *   );
 * }
 * ```
 */
export function ActionProvider({
  handlers: initialHandlers = {},
  navigate,
  children,
}: ActionProviderProps) {
  // 从数据 Context 获取数据模型和设置函数
  const { data, set } = useData();

  // 动作处理程序状态
  const [handlers, setHandlers] =
    useState<Record<string, ActionHandler>>(initialHandlers);

  // 加载中的动作集合
  const [loadingActions, setLoadingActions] = useState<Set<string>>(new Set());

  // 待确认对话框状态
  const [pendingConfirmation, setPendingConfirmation] =
    useState<PendingConfirmation | null>(null);

  // 注册动作处理程序
  const registerHandler = useCallback(
    (name: string, handler: ActionHandler) => {
      setHandlers((prev) => ({ ...prev, [name]: handler }));
    },
    [],
  );

  // 执行动作
  const execute = useCallback(
    async (action: Action) => {
      // 解析动作中的动态值
      const resolved = resolveAction(action, data);
      const handler = handlers[resolved.name];

      // 检查处理程序是否存在
      if (!handler) {
        console.warn(`No handler registered for action: ${resolved.name}`);
        return;
      }

      // 如果需要确认，显示对话框
      if (resolved.confirm) {
        return new Promise<void>((resolve, reject) => {
          setPendingConfirmation({
            action: resolved,
            handler,
            resolve: () => {
              setPendingConfirmation(null);
              resolve();
            },
            reject: () => {
              setPendingConfirmation(null);
              reject(new Error("Action cancelled"));
            },
          });
        }).then(async () => {
          // 确认后执行动作
          setLoadingActions((prev) => new Set(prev).add(resolved.name));
          try {
            await executeAction({
              action: resolved,
              handler,
              setData: set,
              navigate,
              executeAction: async (name) => {
                const subAction: Action = { name };
                await execute(subAction);
              },
            });
          } finally {
            setLoadingActions((prev) => {
              const next = new Set(prev);
              next.delete(resolved.name);
              return next;
            });
          }
        });
      }

      // 立即执行动作（无需确认）
      setLoadingActions((prev) => new Set(prev).add(resolved.name));
      try {
        await executeAction({
          action: resolved,
          handler,
          setData: set,
          navigate,
          executeAction: async (name) => {
            const subAction: Action = { name };
            await execute(subAction);
          },
        });
      } finally {
        setLoadingActions((prev) => {
          const next = new Set(prev);
          next.delete(resolved.name);
          return next;
        });
      }
    },
    [data, handlers, set, navigate],
  );

  // 确认待处理的动作
  const confirm = useCallback(() => {
    pendingConfirmation?.resolve();
  }, [pendingConfirmation]);

  // 取消待处理的动作
  const cancel = useCallback(() => {
    pendingConfirmation?.reject();
  }, [pendingConfirmation]);

  // Context 值，使用 useMemo 优化性能
  const value = useMemo<ActionContextValue>(
    () => ({
      handlers,
      loadingActions,
      pendingConfirmation,
      execute,
      confirm,
      cancel,
      registerHandler,
    }),
    [
      handlers,
      loadingActions,
      pendingConfirmation,
      execute,
      confirm,
      cancel,
      registerHandler,
    ],
  );

  return (
    <ActionContext.Provider value={value}>{children}</ActionContext.Provider>
  );
}

/**
 * 访问动作 Context 的 Hook
 *
 * 必须在 ActionProvider 内部使用
 *
 * @returns 动作 Context 值
 *
 * @example
 * ```typescript
 * function MyComponent() {
 *   const { execute, loadingActions, pendingConfirmation } = useActions();
 *
 *   const handleDelete = () => {
 *     execute({
 *       name: "delete",
 *       params: { id: "123" },
 *       confirm: {
 *         title: "Delete Item",
 *         message: "Are you sure you want to delete this item?",
 *         variant: "danger"
 *       }
 *     });
 *   };
 *
 *   return (
 *     <button onClick={handleDelete}>
 *       Delete
 *     </button>
 *   );
 * }
 * ```
 */
export function useActions(): ActionContextValue {
  const ctx = useContext(ActionContext);
  if (!ctx) {
    throw new Error("useActions must be used within an ActionProvider");
  }
  return ctx;
}

/**
 * 执行特定动作的 Hook
 *
 * 简化的 Hook，用于执行特定动作
 *
 * @param action - 要执行的动作
 * @returns 执行函数和加载状态
 *
 * @example
 * ```typescript
 * function MyComponent() {
 *   const { execute, isLoading } = useAction({
 *     name: "submit",
 *     params: { data: { path: "/formData" } },
 *     onSuccess: { navigate: "/success" }
 *   });
 *
 *   return (
 *     <button onClick={execute} disabled={isLoading}>
 *       {isLoading ? "Submitting..." : "Submit"}
 *     </button>
 *   );
 * }
 * ```
 */
export function useAction(action: Action): {
  execute: () => Promise<void>;
  isLoading: boolean;
} {
  const { execute, loadingActions } = useActions();
  const isLoading = loadingActions.has(action.name);

  const executeAction = useCallback(() => execute(action), [execute, action]);

  return { execute: executeAction, isLoading };
}

/**
 * 确认对话框属性
 *
 * @example
 * ```typescript
 * <ConfirmDialog
 *   confirm={{
 *     title: "Delete Item",
 *     message: "Are you sure?",
 *     confirmLabel: "Delete",
 *     cancelLabel: "Cancel",
 *     variant: "danger"
 *   }}
 *   onConfirm={() => { /* 确认 */ }}
 *   onCancel={() => { /* 取消 */ }}
 * />
 * ```
 */
export interface ConfirmDialogProps {
  /** 确认配置 */
  confirm: ActionConfirm;
  /** 确认时调用 */
  onConfirm: () => void;
  /** 取消时调用 */
  onCancel: () => void;
}

/**
 * 默认确认对话框组件
 *
 * 提供一个简单的确认对话框 UI
 *
 * @param confirm - 确认配置
 * @param onConfirm - 确认回调
 * @param onCancel - 取消回调
 *
 * @example
 * ```typescript
 * // 在 JSONUIProvider 中自动渲染
 * // 也可以单独使用
 * function MyComponent() {
 *   const [showConfirm, setShowConfirm] = useState(false);
 *
 *   return (
 *     <>
 *       <button onClick={() => setShowConfirm(true)}>
 *         Delete
 *       </button>
 *       {showConfirm && (
 *         <ConfirmDialog
 *           confirm={{
 *             title: "Delete Item",
 *             message: "Are you sure you want to delete this item?",
 *             confirmLabel: "Delete",
 *             cancelLabel: "Cancel",
 *             variant: "danger"
 *           }}
 *           onConfirm={() => {
 *             // 执行删除操作
 *             setShowConfirm(false);
 *           }}
 *           onCancel={() => setShowConfirm(false)}
 *         />
 *       )}
 *     </>
 *   );
 * }
 * ```
 */
export function ConfirmDialog({
  confirm,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const isDanger = confirm.variant === "danger";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
      }}
      onClick={onCancel}
    >
      <div
        style={{
          backgroundColor: "white",
          borderRadius: "8px",
          padding: "24px",
          maxWidth: "400px",
          width: "100%",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3
          style={{
            margin: "0 0 8px 0",
            fontSize: "18px",
            fontWeight: 600,
          }}
        >
          {confirm.title}
        </h3>
        <p
          style={{
            margin: "0 0 24px 0",
            color: "#6b7280",
          }}
        >
          {confirm.message}
        </p>
        <div
          style={{
            display: "flex",
            gap: "12px",
            justifyContent: "flex-end",
          }}
        >
          <button
            onClick={onCancel}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              border: "1px solid #d1d5db",
              backgroundColor: "white",
              cursor: "pointer",
            }}
          >
            {confirm.cancelLabel ?? "Cancel"}
          </button>
          <button
            onClick={onConfirm}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              border: "none",
              backgroundColor: isDanger ? "#dc2626" : "#3b82f6",
              color: "white",
              cursor: "pointer",
            }}
          >
            {confirm.confirmLabel ?? "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}
