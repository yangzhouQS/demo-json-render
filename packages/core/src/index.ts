// ============================================================================
// @json-render/core - 核心类型和工具函数包
// ============================================================================
// 本包提供 JSON UI 渲染系统的核心类型定义和工具函数
//
// 主要功能模块：
// - types: 动态值、UI 元素、数据模型等核心类型
// - visibility: 可见性条件评估和逻辑表达式
// - actions: 动作定义、解析和执行
// - validation: 验证规则和验证函数
// - catalog: 组件目录和验证
//
// 依赖关系：
// - 使用 zod 进行运行时类型验证
//
// 使用示例：
// ```typescript
// import {
//   createCatalog,
//   evaluateVisibility,
//   resolveDynamicValue,
//   executeAction
// } from '@json-render/core';
// ```

// ============================================================================
// Types 模块 - 核心类型定义
// ============================================================================
// 提供动态值、UI 元素、数据模型等核心类型和工具函数

export type {
  DynamicValue,      // 动态值类型：可以是字面量或数据路径引用
  DynamicString,     // 动态字符串
  DynamicNumber,     // 动态数字
  DynamicBoolean,    // 动态布尔值
  UIElement,         // UI 元素结构
  UITree,            // UI 树结构（扁平化）
  VisibilityCondition, // 可见性条件
  LogicExpression,   // 逻辑表达式
  AuthState,         // 认证状态
  DataModel,         // 数据模型类型
  ComponentSchema,   // 组件 Schema 定义
  ValidationMode,    // 验证模式
  PatchOp,           // JSON Patch 操作类型
  JsonPatch,         // JSON Patch 操作
} from "./types";

export {
  DynamicValueSchema,      // 动态值的 Zod Schema
  DynamicStringSchema,     // 动态字符串的 Zod Schema
  DynamicNumberSchema,     // 动态数字的 Zod Schema
  DynamicBooleanSchema,    // 动态布尔值的 Zod Schema
  resolveDynamicValue,     // 解析动态值为实际值
  getByPath,               // 通过路径获取对象值
  setByPath,               // 通过路径设置对象值
} from "./types";

// ============================================================================
// Visibility 模块 - 可见性条件评估
// ============================================================================
// 提供可见性条件评估和逻辑表达式处理功能

export type { VisibilityContext } from "./visibility";

export {
  VisibilityConditionSchema,  // 可见性条件的 Zod Schema
  LogicExpressionSchema,      // 逻辑表达式的 Zod Schema
  evaluateVisibility,         // 评估可见性条件
  evaluateLogicExpression,    // 评估逻辑表达式
  visibility,                 // 创建可见性条件的辅助函数
} from "./visibility";

// ============================================================================
// Actions 模块 - 动作定义和执行
// ============================================================================
// 提供动作定义、解析和执行功能

export type {
  Action,                      // 动作定义
  ActionConfirm,               // 确认对话框配置
  ActionOnSuccess,             // 成功处理程序
  ActionOnError,              // 错误处理程序
  ActionHandler,               // 动作处理函数类型
  ActionDefinition,            // 目录中的动作定义
  ResolvedAction,              // 已解析的动作
  ActionExecutionContext,      // 动作执行上下文
} from "./actions";

export {
  ActionSchema,                // 动作的 Zod Schema
  ActionConfirmSchema,         // 确认对话框的 Zod Schema
  ActionOnSuccessSchema,       // 成功处理程序的 Zod Schema
  ActionOnErrorSchema,         // 错误处理程序的 Zod Schema
  resolveAction,               // 解析动作中的动态值
  executeAction,               // 执行动作
  interpolateString,           // 插值字符串中的路径表达式
  action,                      // 创建动作的辅助函数
} from "./actions";

// ============================================================================
// Validation 模块 - 验证规则和函数
// ============================================================================
// 提供验证规则定义和验证函数

export type {
  ValidationCheck,             // 验证检查定义
  ValidationConfig,            // 验证配置
  ValidationFunction,          // 验证函数类型
  ValidationFunctionDefinition, // 验证函数定义
  ValidationCheckResult,       // 验证检查结果
  ValidationResult,            // 完整验证结果
  ValidationContext,           // 验证上下文
} from "./validation";

export {
  ValidationCheckSchema,       // 验证检查的 Zod Schema
  ValidationConfigSchema,      // 验证配置的 Zod Schema
  builtInValidationFunctions,  // 内置验证函数
  runValidationCheck,          // 运行单个验证检查
  runValidation,               // 运行所有验证检查
  check,                       // 创建验证检查的辅助函数
} from "./validation";

// ============================================================================
// Catalog 模块 - 组件目录
// ============================================================================
// 提供组件目录管理和验证功能

export type {
  ComponentDefinition,         // 组件定义
  CatalogConfig,               // 目录配置
  Catalog,                     // 目录实例
  InferCatalogComponentProps,  // 推断组件属性的类型助手
} from "./catalog";

export {
  createCatalog,               // 创建目录
  generateCatalogPrompt,       // 生成 AI 提示词
} from "./catalog";
