// ============================================================================
// @json-render/react - 可见性 Context 模块
// ============================================================================
// 本模块提供可见性条件评估的 React Context
//
// 主要功能：
// - 提供可见性条件评估功能
// - 集成数据模型和认证状态
// - 提供 useIsVisible Hook 简化使用
//
// 依赖关系：
// - 依赖 @json-render/core 包中的可见性评估函数
// - 依赖 data Context 获取数据模型
// - 使用 React Context API 进行状态管理
//
// 使用示例：
// ```typescript
// import { VisibilityProvider, useIsVisible } from '@json-render/react';
//
// // 使用 Provider 包裹应用
// <VisibilityProvider>
//   <App />
// </VisibilityProvider>
//
// // 在组件中使用
// function App() {
//   const isVisible = useIsVisible({ path: "/user.isAdmin" });
//
//   return isVisible ? <AdminPanel /> : null;
// }
// ```

"use client";

import React, {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import {
  evaluateVisibility,
  type VisibilityCondition,
  type VisibilityContext as CoreVisibilityContext,
} from "@json-render/core";
import { useData } from "./data";

/**
 * 可见性 Context 值
 *
 * 提供可见性条件评估功能
 *
 * @example
 * ```typescript
 * const { isVisible, ctx } = useVisibility();
 *
 * // 检查条件是否可见
 * const visible = isVisible({ path: "/user.isAdmin" });
 * ```
 */
export interface VisibilityContextValue {
  /** 评估可见性条件 */
  isVisible: (condition: VisibilityCondition | undefined) => boolean;
  /** 底层的可见性上下文 */
  ctx: CoreVisibilityContext;
}

const VisibilityContext = createContext<VisibilityContextValue | null>(null);

/**
 * VisibilityProvider 属性
 */
export interface VisibilityProviderProps {
  children: ReactNode;
}

/**
 * 可见性评估 Context 提供者
 *
 * 集成数据模型和认证状态，提供可见性条件评估功能
 *
 * @param children - 子组件
 *
 * @example
 * ```typescript
 * function App() {
 *   return (
 *     <VisibilityProvider>
 *       <MyComponent />
 *     </VisibilityProvider>
 *   );
 * }
 * ```
 */
export function VisibilityProvider({ children }: VisibilityProviderProps) {
  // 从数据 Context 获取数据模型和认证状态
  const { data, authState } = useData();

  // 创建可见性上下文
  const ctx: CoreVisibilityContext = useMemo(
    () => ({
      dataModel: data,
      authState,
    }),
    [data, authState],
  );

  // 创建可见性评估函数
  const isVisible = useMemo(
    () => (condition: VisibilityCondition | undefined) =>
      evaluateVisibility(condition, ctx),
    [ctx],
  );

  // Context 值，使用 useMemo 优化性能
  const value = useMemo<VisibilityContextValue>(
    () => ({ isVisible, ctx }),
    [isVisible, ctx],
  );

  return (
    <VisibilityContext.Provider value={value}>
      {children}
    </VisibilityContext.Provider>
  );
}

/**
 * 访问可见性 Context 的 Hook
 *
 * 必须在 VisibilityProvider 内部使用
 *
 * @returns 可见性 Context 值
 *
 * @example
 * ```typescript
 * function MyComponent() {
 *   const { isVisible, ctx } = useVisibility();
 *
 *   const checkVisibility = () => {
 *     const visible = isVisible({ path: "/user.isAdmin" });
 *     console.log('Visible:', visible);
 *   };
 *
 *   return <button onClick={checkVisibility}>Check</button>;
 * }
 * ```
 */
export function useVisibility(): VisibilityContextValue {
  const ctx = useContext(VisibilityContext);
  if (!ctx) {
    throw new Error("useVisibility must be used within a VisibilityProvider");
  }
  return ctx;
}

/**
 * 检查条件是否可见的 Hook
 *
 * 简化的 Hook，直接返回条件的可见性
 *
 * @param condition - 可见性条件
 * @returns 是否可见
 *
 * @example
 * ```typescript
 * function AdminPanel() {
 *   const isVisible = useIsVisible({ path: "/user.isAdmin" });
 *
 *   if (!isVisible) {
 *     return <div>Access denied</div>;
 *   }
 *
 *   return <div>Admin content</div>;
 * }
 *
 * function ConditionalComponent() {
 *   const isVisible = useIsVisible(
 *     visibility.and(
 *       visibility.signedIn,
 *       visibility.eq({ path: "/user.role" }, "admin")
 *     )
 *   );
 *
 *   return isVisible ? <AdminPanel /> : <GuestPanel />;
 * }
 * ```
 */
export function useIsVisible(
  condition: VisibilityCondition | undefined,
): boolean {
  const { isVisible } = useVisibility();
  return isVisible(condition);
}
