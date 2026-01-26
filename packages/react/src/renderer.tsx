// ============================================================================
// @json-render/react - 渲染器模块
// ============================================================================
// 本模块提供 UI 树渲染器和组件注册功能
//
// 主要功能：
// - Renderer: UI 树渲染器组件
// - JSONUIProvider: 所有 Context 的组合 Provider
// - createRendererFromCatalog: 从目录创建渲染器的辅助函数
// - ElementRenderer: 递归渲染单个元素的内部组件
//
// 依赖关系：
// - 依赖 @json-render/core 包中的核心类型
// - 依赖 contexts 模块中的 Context
// - 使用 React 组件和 Hooks
//
// 使用示例：
// ```typescript
// import {
//   Renderer,
//   JSONUIProvider,
//   createRendererFromCatalog
// } from '@json-render/react';
//
// // 创建组件注册表
// const registry = {
//   Button: ({ element, children, onAction }) => (
//     <button onClick={() => onAction?.({ name: "click" })}>
//       {children}
//     </button>
//   ),
//   Input: ({ element }) => (
//     <input {...element.props} />
//   )
// };
//
// // 使用渲染器
// <Renderer tree={tree} registry={registry} />
//
// // 或使用 Provider
// <JSONUIProvider registry={registry} initialData={{}}>
//   <Renderer tree={tree} />
// </JSONUIProvider>
// ```

"use client";

import React, { type ComponentType, type ReactNode, useMemo } from "react";
import type {
  UIElement,
  UITree,
  Action,
  Catalog,
  ComponentDefinition,
} from "@json-render/core";
import { useIsVisible } from "./contexts/visibility";
import { useActions } from "./contexts/actions";
import { useData } from "./contexts/data";

/**
 * 组件渲染器属性
 *
 * 传递给组件渲染器的属性
 *
 * @template P - 组件属性类型
 * @example
 * ```typescript
 * function MyButton({ element, children, onAction, loading }: ComponentRenderProps) {
 *   const handleClick = () => {
 *     onAction?.({ name: "click", params: { buttonId: element.key } });
 *   };
 *
 *   return (
 *     <button onClick={handleClick} disabled={loading}>
 *       {children}
 *     </button>
 *   );
 * }
 * ```
 */
export interface ComponentRenderProps<P = Record<string, unknown>> {
  /** 正在渲染的元素 */
  element: UIElement<string, P>;
  /** 渲染的子元素 */
  children?: ReactNode;
  /** 执行动作 */
  onAction?: (action: Action) => void;
  /** 父元素是否正在加载 */
  loading?: boolean;
}

/**
 * 组件渲染器类型
 *
 * 接收 ComponentRenderProps 的 React 组件
 *
 * @template P - 组件属性类型
 * @example
 * ```typescript
 * const ButtonRenderer: ComponentRenderer<{ label: string; disabled?: boolean }> = ({
 *   element,
 *   children,
 *   onAction,
 *   loading
 * }) => {
 *   const { label, disabled } = element.props;
 *
 *   return (
 *     <button
 *       disabled={disabled || loading}
 *       onClick={() => onAction?.({ name: "click" })}
 *     >
 *       {children || label}
 *     </button>
 *   );
 * };
 * ```
 */
export type ComponentRenderer<P = Record<string, unknown>> = ComponentType<
  ComponentRenderProps<P>
>;

/**
 * 组件注册表
 *
 * 将组件类型映射到渲染器组件
 *
 * @example
 * ```typescript
 * const registry: ComponentRegistry = {
 *   Button: ButtonRenderer,
 *   Input: InputRenderer,
 *   Container: ContainerRenderer,
 *   Card: CardRenderer
 * };
 * ```
 */
export type ComponentRegistry = Record<string, ComponentRenderer<any>>;

/**
 * Renderer 组件属性
 *
 * @example
 * ```typescript
 * <Renderer
 *   tree={uiTree}
 *   registry={componentRegistry}
 *   loading={isStreaming}
 *   fallback={FallbackComponent}
 * />
 * ```
 */
export interface RendererProps {
  /** 要渲染的 UI 树 */
  tree: UITree | null;
  /** 组件注册表 */
  registry: ComponentRegistry;
  /** 树是否正在加载/流式生成 */
  loading?: boolean;
  /** 未知类型的后备组件 */
  fallback?: ComponentRenderer;
}

/**
 * 元素渲染器组件（内部）
 *
 * 递归渲染单个 UI 元素及其子元素
 * 处理可见性检查和组件查找
 *
 * @param element - 要渲染的元素
 * @param tree - UI 树（用于查找子元素）
 * @param registry - 组件注册表
 * @param loading - 加载状态
 * @param fallback - 后备组件
 */
function ElementRenderer({
  element,
  tree,
  registry,
  loading,
  fallback,
}: {
  element: UIElement;
  tree: UITree;
  registry: ComponentRegistry;
  loading?: boolean;
  fallback?: ComponentRenderer;
}) {
  // 检查元素是否可见
  const isVisible = useIsVisible(element.visible);
  const { execute } = useActions();

  // 如果不可见，不渲染
  if (!isVisible) {
    return null;
  }

  // 获取组件渲染器
  const Component = registry[element.type] ?? fallback;

  // 如果找不到渲染器，输出警告
  if (!Component) {
    console.warn(`No renderer for component type: ${element.type}`);
    return null;
  }

  // 渲染子元素
  const children = element.children?.map((childKey) => {
    const childElement = tree.elements[childKey];
    if (!childElement) {
      return null;
    }
    return (
      <ElementRenderer
        key={childKey}
        element={childElement}
        tree={tree}
        registry={registry}
        loading={loading}
        fallback={fallback}
      />
    );
  });

  // 渲染当前元素
  return (
    <Component element={element} onAction={execute} loading={loading}>
      {children}
    </Component>
  );
}

/**
 * 主渲染器组件
 *
 * 从根元素开始渲染整个 UI 树
 *
 * @param tree - UI 树
 * @param registry - 组件注册表
 * @param loading - 加载状态
 * @param fallback - 后备组件
 *
 * @example
 * ```typescript
 * function App() {
 *   const [tree, setTree] = useState<UITree | null>(null);
 *
 *   return (
 *     <div>
 *       <Renderer
 *         tree={tree}
 *         registry={{
 *           Button: ({ element, children, onAction }) => (
 *             <button onClick={() => onAction?.({ name: "click" })}>
 *               {children}
 *             </button>
 *           ),
 *           Input: ({ element }) => (
 *             <input {...element.props} />
 *           )
 *         }}
 *         loading={isGenerating}
 *       />
 *     </div>
 *   );
 * }
 * ```
 */
export function Renderer({ tree, registry, loading, fallback }: RendererProps) {
  // 检查树是否存在
  if (!tree || !tree.root) {
    return null;
  }

  // 获取根元素
  const rootElement = tree.elements[tree.root];
  if (!rootElement) {
    return null;
  }

  // 渲染根元素
  return (
    <ElementRenderer
      element={rootElement}
      tree={tree}
      registry={registry}
      loading={loading}
      fallback={fallback}
    />
  );
}

/**
 * JSONUIProvider 属性
 *
 * @example
 * ```typescript
 * <JSONUIProvider
 *   registry={componentRegistry}
 *   initialData={{ user: { name: "John" } }}
 *   authState={{ isSignedIn: true }}
 *   actionHandlers={{
 *     submit: async (params) => { await api.submit(params); },
 *     delete: async (params) => { await api.delete(params); }
 *   }}
 *   navigate={(path) => router.push(path)}
 *   validationFunctions={{
 *     customCheck: (value) => value !== null
 *   }}
 *   onDataChange={(path, value) => console.log(path, value)}
 * >
 *   <App />
 * </JSONUIProvider>
 * ```
 */
export interface JSONUIProviderProps {
  /** 组件注册表 */
  registry: ComponentRegistry;
  /** 初始数据模型 */
  initialData?: Record<string, unknown>;
  /** 认证状态 */
  authState?: { isSignedIn: boolean; user?: Record<string, unknown> };
  /** 动作处理程序 */
  actionHandlers?: Record<
    string,
    (params: Record<string, unknown>) => Promise<unknown> | unknown
  >;
  /** 导航函数 */
  navigate?: (path: string) => void;
  /** 自定义验证函数 */
  validationFunctions?: Record<
    string,
    (value: unknown, args?: Record<string, unknown>) => boolean
  >;
  /** 数据变化回调 */
  onDataChange?: (path: string, value: unknown) => void;
  children: ReactNode;
}

// 导入 Provider 组件
import { DataProvider } from "./contexts/data";
import { VisibilityProvider } from "./contexts/visibility";
import { ActionProvider } from "./contexts/actions";
import { ValidationProvider } from "./contexts/validation";
import { ConfirmDialog } from "./contexts/actions";

/**
 * 所有 JSONUI Context 的组合 Provider
 *
 * 将所有 Context Provider 组合成一个组件，简化使用
 *
 * @param registry - 组件注册表
 * @param initialData - 初始数据模型
 * @param authState - 认证状态
 * @param actionHandlers - 动作处理程序
 * @param navigate - 导航函数
 * @param validationFunctions - 自定义验证函数
 * @param onDataChange - 数据变化回调
 * @param children - 子组件
 *
 * @example
 * ```typescript
 * function App() {
 *   const registry = {
 *     Button: ({ element, children, onAction }) => (
 *       <button onClick={() => onAction?.({ name: "click" })}>
 *         {children}
 *       </button>
 *     ),
 *     Input: ({ element }) => (
 *       <input {...element.props} />
 *     )
 *   };
 *
 *   return (
 *     <JSONUIProvider
 *       registry={registry}
 *       initialData={{ user: { name: "John" } }}
 *       authState={{ isSignedIn: true, user: { id: "123" } }}
 *       actionHandlers={{
 *         submit: async (params) => {
 *           const result = await api.submitForm(params);
 *           return result;
 *         },
 *         delete: async (params) => {
 *           await api.deleteItem(params.id);
 *         }
 *       }}
 *       navigate={(path) => router.push(path)}
 *       validationFunctions={{
 *         passwordStrength: (value) => {
 *           return (value as string).length >= 8;
 *         }
 *       }}
 *       onDataChange={(path, value) => {
 *         console.log(`Data changed at ${path}:`, value);
 *       }}
 *     >
 *       <MyComponent />
 *     </JSONUIProvider>
 *   );
 * }
 * ```
 */
export function JSONUIProvider({
  registry,
  initialData,
  authState,
  actionHandlers,
  navigate,
  validationFunctions,
  onDataChange,
  children,
}: JSONUIProviderProps) {
  return (
    <DataProvider
      initialData={initialData}
      authState={authState}
      onDataChange={onDataChange}
    >
      <VisibilityProvider>
        <ActionProvider handlers={actionHandlers} navigate={navigate}>
          <ValidationProvider customFunctions={validationFunctions}>
            {children}
            <ConfirmationDialogManager />
          </ValidationProvider>
        </ActionProvider>
      </VisibilityProvider>
    </DataProvider>
  );
}

/**
 * 确认对话框管理器（内部组件）
 *
 * 当有待确认的动作时显示确认对话框
 */
function ConfirmationDialogManager() {
  const { pendingConfirmation, confirm, cancel } = useActions();

  // 如果没有待确认的动作，不渲染
  if (!pendingConfirmation?.action.confirm) {
    return null;
  }

  return (
    <ConfirmDialog
      confirm={pendingConfirmation.action.confirm}
      onConfirm={confirm}
      onCancel={cancel}
    />
  );
}

/**
 * 从目录创建渲染器的辅助函数
 *
 * 创建一个预配置的渲染器组件，简化从目录创建渲染器的过程
 *
 * @template C - 目录类型
 * @param _catalog - 目录实例（用于类型推断）
 * @param registry - 组件注册表
 * @returns 渲染器组件
 *
 * @example
 * ```typescript
 * import { createCatalog } from '@json-render/core';
 * import { createRendererFromCatalog } from '@json-render/react';
 *
 * // 创建目录
 * const catalog = createCatalog({
 *   name: "My Components",
 *   components: {
 *     Button: {
 *       props: z.object({ label: z.string() }),
 *       description: "A clickable button"
 *     },
 *     Input: {
 *       props: z.object({ value: z.string() }),
 *       description: "A text input"
 *     }
 *   }
 * });
 *
 * // 创建组件注册表
 * const registry = {
 *   Button: ({ element, children, onAction }) => (
 *     <button onClick={() => onAction?.({ name: "click" })}>
 *       {children}
 *     </button>
 *   ),
 *   Input: ({ element }) => (
 *     <input {...element.props} />
 *   )
 * };
 *
 * // 从目录创建渲染器
 * const MyRenderer = createRendererFromCatalog(catalog, registry);
 *
 * // 使用渲染器
 * function App() {
 *   return (
 *     <MyRenderer tree={uiTree} loading={isStreaming} />
 *   );
 * }
 * ```
 */
export function createRendererFromCatalog<
  C extends Catalog<Record<string, ComponentDefinition>>,
>(
  _catalog: C,
  registry: ComponentRegistry,
): ComponentType<Omit<RendererProps, "registry">> {
  return function CatalogRenderer(props: Omit<RendererProps, "registry">) {
    return <Renderer {...props} registry={registry} />;
  };
}
