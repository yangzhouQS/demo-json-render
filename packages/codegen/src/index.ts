// ============================================================================
// @json-render/codegen - 代码生成工具包
// ============================================================================
// 本包提供从 UI 树生成代码的工具函数和类型定义
// 主要功能：
// - 遍历和收集 UI 树中的组件、数据路径和动作
// - 序列化属性值为代码字符串
// - 定义代码生成器的接口
//
// 依赖关系：
// - 依赖 @json-render/core 包中的 UITree 和 UIElement 类型
//
// 使用示例：
// ```typescript
// import { traverseTree, collectUsedComponents } from '@json-render/codegen';
// import { serializeProps } from '@json-render/codegen';
// ```

// 从 traverse 模块导出树遍历相关的工具函数和类型
export {
  traverseTree,           // 深度优先遍历 UI 树
  collectUsedComponents,  // 收集树中使用的所有组件类型
  collectDataPaths,       // 收集树中引用的所有数据路径
  collectActions,         // 收集树中使用的所有动作名称
  type TreeVisitor,       // 树访问者函数类型
} from "./traverse";

// 从 serialize 模块导出序列化相关的工具函数和类型
export {
  serializePropValue,     // 序列化单个属性值为代码字符串
  serializeProps,         // 序列化属性对象为 JSX 属性字符串
  escapeString,           // 转义字符串用于代码生成
  type SerializeOptions,  // 序列化选项类型
} from "./serialize";

// 从 types 模块导出代码生成相关的类型定义
export type { GeneratedFile, CodeGenerator } from "./types";
