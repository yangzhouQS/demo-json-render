// ============================================================================
// @json-render/react - React 集成包
// ============================================================================
// 本包提供 JSON UI 渲染系统的 React 集成
//
// 主要功能模块：
// - Contexts: 数据、可见性、动作和验证的 React Context
// - Renderer: UI 树渲染器和组件注册表
// - Hooks: 用于流式 UI 生成和工具函数的 React Hooks
//
// 依赖关系：
// - 依赖 @json-render/core 包中的核心类型和函数
// - 使用 React Context API 进行状态管理
//
// 使用示例：
// ```typescript
// import {
//   JSONUIProvider,
//   Renderer,
//   useData,
//   useUIStream
// } from '@json-render/react';
//
// // 使用 Provider 包裹应用
// <JSONUIProvider registry={registry} initialData={{}}>
//   <Renderer tree={tree} registry={registry} />
// </JSONUIProvider>
// ```

// ============================================================================
// Contexts 模块 - React Context 提供者
// ============================================================================

// 数据 Context - 提供数据模型和路径访问功能
export {
  DataProvider,         // 数据模型 Context 提供者
  useData,             // 访问数据模型的 Hook
  useDataValue,        // 获取指定路径值的 Hook
  useDataBinding,      // 双向数据绑定的 Hook（类似 useState）
  type DataContextValue,   // 数据 Context 值类型
  type DataProviderProps,   // 数据 Provider 属性类型
} from "./contexts/data";

// 可见性 Context - 提供可见性条件评估功能
export {
  VisibilityProvider,   // 可见性 Context 提供者
  useVisibility,       // 访问可见性上下文的 Hook
  useIsVisible,        // 检查条件是否可见的 Hook
  type VisibilityContextValue,  // 可见性 Context 值类型
  type VisibilityProviderProps, // 可见性 Provider 属性类型
} from "./contexts/visibility";

// 动作 Context - 提供动作执行和管理功能
export {
  ActionProvider,       // 动作 Context 提供者
  useActions,          // 访问动作上下文的 Hook
  useAction,           // 执行特定动作的 Hook
  ConfirmDialog,       // 确认对话框组件
  type ActionContextValue,     // 动作 Context 值类型
  type ActionProviderProps,     // 动作 Provider 属性类型
  type PendingConfirmation,     // 待确认状态类型
  type ConfirmDialogProps,     // 确认对话框属性类型
} from "./contexts/actions";

// 验证 Context - 提供表单验证功能
export {
  ValidationProvider,  // 验证 Context 提供者
  useValidation,      // 访问验证上下文的 Hook
  useFieldValidation, // 字段验证 Hook
  type ValidationContextValue,  // 验证 Context 值类型
  type ValidationProviderProps,  // 验证 Provider 属性类型
  type FieldValidationState,    // 字段验证状态类型
} from "./contexts/validation";

// ============================================================================
// Renderer 模块 - UI 树渲染器
// ============================================================================

export {
  Renderer,                  // UI 树渲染器组件
  JSONUIProvider,            // 所有 Context 的组合 Provider
  createRendererFromCatalog,  // 从目录创建渲染器的辅助函数
  type ComponentRenderProps,   // 组件渲染器属性类型
  type ComponentRenderer,     // 组件渲染器类型
  type ComponentRegistry,     // 组件注册表类型
  type RendererProps,         // 渲染器属性类型
  type JSONUIProviderProps,    // JSONUI Provider 属性类型
} from "./renderer";

// ============================================================================
// Hooks 模块 - React Hooks
// ============================================================================

export {
  useUIStream,          // 流式 UI 生成的 Hook
  flatToTree,           // 将扁平元素列表转换为 UI 树的工具函数
  type UseUIStreamOptions,  // useUIStream 选项类型
  type UseUIStreamReturn,    // useUIStream 返回值类型
} from "./hooks";
