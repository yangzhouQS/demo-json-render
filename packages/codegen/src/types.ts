// ============================================================================
// @json-render/codegen - 类型定义模块
// ============================================================================
// 本模块定义了代码生成相关的核心类型接口
//
// 依赖关系：
// - 依赖 @json-render/core 包中的 UITree 类型
//
// 使用示例：
// ```typescript
// import type { GeneratedFile, CodeGenerator } from '@json-render/codegen';
//
// const generator: CodeGenerator = {
//   generate(tree) {
//     return [{ path: 'App.tsx', content: '...' }];
//   }
// };
// ```

import type { UITree } from "@json-render/core";

/**
 * 表示生成的文件
 *
 * 用于存储代码生成器生成的单个文件信息
 *
 * @example
 * ```typescript
 * const file: GeneratedFile = {
 *   path: 'src/components/Button.tsx',
 *   content: 'export const Button = () => <button>Click</button>;'
 * };
 * ```
 */
export interface GeneratedFile {
  /** 文件相对于项目根目录的路径 */
  path: string;
  /** 文件内容 */
  content: string;
}

/**
 * 代码生成器接口
 *
 * 定义了从 UI 树生成代码的接口规范
 * 实现此接口可以创建针对不同框架或语言的代码生成器
 *
 * @example
 * ```typescript
 * const reactGenerator: CodeGenerator = {
 *   generate(tree: UITree): GeneratedFile[] {
 *     // 遍历树并生成 React 组件文件
 *     return [
 *       { path: 'App.tsx', content: generateApp(tree) },
 *       { path: 'components.tsx', content: generateComponents(tree) }
 *     ];
 *   }
 * };
 * ```
 */
export interface CodeGenerator {
  /** 从 UI 树生成文件 */
  generate(tree: UITree): GeneratedFile[];
}
