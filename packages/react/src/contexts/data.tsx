// ============================================================================
// @json-render/react - 数据 Context 模块
// ============================================================================
// 本模块提供数据模型的 React Context 和相关 Hooks
//
// 主要功能：
// - 提供数据模型的状态管理
// - 支持通过路径读取和更新数据
// - 提供批量更新功能
// - 支持数据变化回调
//
// 依赖关系：
// - 依赖 @json-render/core 包中的数据类型和路径操作函数
// - 使用 React Context API 进行状态管理
//
// 使用示例：
// ```typescript
// import { DataProvider, useData, useDataValue, useDataBinding } from '@json-render/react';
//
// // 使用 Provider 包裹应用
// <DataProvider initialData={{ user: { name: "John" } }}>
//   <App />
// </DataProvider>
//
// // 在组件中使用
// function App() {
//   const { data, get, set, update } = useData();
//   const userName = useDataValue<string>("/user/name");
//   const [age, setAge] = useDataBinding<number>("/user/age");
//
//   return <div>{userName}</div>;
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
  getByPath,
  setByPath,
  type DataModel,
  type AuthState,
} from "@json-render/core";

/**
 * 数据 Context 值
 *
 * 提供对数据模型的完整访问
 *
 * @example
 * ```typescript
 * const { data, get, set, update } = useData();
 *
 * // 获取数据
 * const userName = get("/user/name");
 *
 * // 设置数据
 * set("/user/name", "Jane");
 *
 * // 批量更新
 * update({
 *   "/user/name": "Jane",
 *   "/user/age": 25
 * });
 * ```
 */
export interface DataContextValue {
  /** 当前数据模型 */
  data: DataModel;
  /** 用于可见性评估的认证状态 */
  authState?: AuthState;
  /** 通过路径获取值 */
  get: (path: string) => unknown;
  /** 通过路径设置值 */
  set: (path: string, value: unknown) => void;
  /** 一次性更新多个值 */
  update: (updates: Record<string, unknown>) => void;
}

const DataContext = createContext<DataContextValue | null>(null);

/**
 * DataProvider 属性
 *
 * @example
 * ```typescript
 * <DataProvider
 *   initialData={{ user: { name: "John" } }}
 *   authState={{ isSignedIn: true }}
 *   onDataChange={(path, value) => console.log(path, value)}
 * >
 *   <App />
 * </DataProvider>
 * ```
 */
export interface DataProviderProps {
  /** 初始数据模型 */
  initialData?: DataModel;
  /** 认证状态 */
  authState?: AuthState;
  /** 数据变化时的回调 */
  onDataChange?: (path: string, value: unknown) => void;
  children: ReactNode;
}

/**
 * 数据模型 Context 提供者
 *
 * 管理应用的数据模型状态，提供路径访问功能
 *
 * @param initialData - 初始数据模型（默认为空对象）
 * @param authState - 认证状态（用于可见性评估）
 * @param onDataChange - 数据变化回调函数
 * @param children - 子组件
 *
 * @example
 * ```typescript
 * function App() {
 *   return (
 *     <DataProvider
 *       initialData={{
 *         user: { name: "John", age: 30 },
 *         settings: { theme: "dark" }
 *       }}
 *       authState={{ isSignedIn: true, user: { id: "123" } }}
 *       onDataChange={(path, value) => {
 *         console.log(`Data changed at ${path}:`, value);
 *       }}
 *     >
 *       <MyComponent />
 *     </DataProvider>
 *   );
 * }
 * ```
 */
export function DataProvider({
  initialData = {},
  authState,
  onDataChange,
  children,
}: DataProviderProps) {
  // 数据模型状态
  const [data, setData] = useState<DataModel>(initialData);

  // 通过路径获取值的函数
  const get = useCallback((path: string) => getByPath(data, path), [data]);

  // 通过路径设置值的函数
  const set = useCallback(
    (path: string, value: unknown) => {
      setData((prev) => {
        const next = { ...prev };
        setByPath(next, path, value);
        return next;
      });
      onDataChange?.(path, value);
    },
    [onDataChange],
  );

  // 批量更新多个值的函数
  const update = useCallback(
    (updates: Record<string, unknown>) => {
      setData((prev) => {
        const next = { ...prev };
        for (const [path, value] of Object.entries(updates)) {
          setByPath(next, path, value);
          onDataChange?.(path, value);
        }
        return next;
      });
    },
    [onDataChange],
  );

  // Context 值，使用 useMemo 优化性能
  const value = useMemo<DataContextValue>(
    () => ({
      data,
      authState,
      get,
      set,
      update,
    }),
    [data, authState, get, set, update],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

/**
 * 访问数据 Context 的 Hook
 *
 * 必须在 DataProvider 内部使用
 *
 * @returns 数据 Context 值
 *
 * @example
 * ```typescript
 * function MyComponent() {
 *   const { data, get, set, update } = useData();
 *
 *   const userName = get("/user/name");
 *
 *   const handleClick = () => {
 *     set("/user/name", "Jane");
 *   };
 *
 *   return <div onClick={handleClick}>{userName}</div>;
 * }
 * ```
 */
export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error("useData must be used within a DataProvider");
  }
  return ctx;
}

/**
 * 从数据模型获取值的 Hook
 *
 * 提供类型安全的值访问
 *
 * @template T - 值的类型
 * @param path - 数据路径
 * @returns 路径对应的值，如果不存在则返回 undefined
 *
 * @example
 * ```typescript
 * function MyComponent() {
 *   const userName = useDataValue<string>("/user/name");
 *   const userAge = useDataValue<number>("/user/age");
 *
 *   return (
 *     <div>
 *       Name: {userName}
 *       Age: {userAge}
 *     </div>
 *   );
 * }
 * ```
 */
export function useDataValue<T>(path: string): T | undefined {
  const { get } = useData();
  return get(path) as T | undefined;
}

/**
 * 从数据模型获取和设置值的 Hook（类似 useState）
 *
 * 提供双向数据绑定功能
 *
 * @template T - 值的类型
 * @param path - 数据路径
 * @returns 包含值和设置函数的元组
 *
 * @example
 * ```typescript
 * function MyComponent() {
 *   const [userName, setUserName] = useDataBinding<string>("/user/name");
 *   const [userAge, setUserAge] = useDataBinding<number>("/user/age");
 *
 *   return (
 *     <div>
 *       <input
 *         value={userName ?? ""}
 *         onChange={(e) => setUserName(e.target.value)}
 *       />
 *       <input
 *         type="number"
 *         value={userAge ?? 0}
 *         onChange={(e) => setUserAge(Number(e.target.value))}
 *       />
 *     </div>
 *   );
 * }
 * ```
 */
export function useDataBinding<T>(
  path: string,
): [T | undefined, (value: T) => void] {
  const { get, set } = useData();
  const value = get(path) as T | undefined;
  const setValue = useCallback(
    (newValue: T) => set(path, newValue),
    [path, set],
  );
  return [value, setValue];
}
