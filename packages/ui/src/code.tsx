// ============================================================================
// @json-render/ui - UI 组件包
// ============================================================================
// 本包提供基础的 React UI 组件
//
// 主要功能：
// - Button: 按钮组件
// - Card: 卡片组件
// - Code: 代码显示组件
//
// 依赖关系：
// - 使用 React 进行组件渲染
// - 使用 "use client" 指令确保客户端渲染
//
// 使用示例：
// ```typescript
// import { Button, Card, Code } from '@json-render/ui';
//
// function App() {
//   return (
//     <div>
//       <Button appName="MyApp">Click me</Button>
//       <Card title="My Card" href="https://example.com">
//         This is a card component
//       </Card>
//       <Code>console.log("Hello");</Code>
//     </div>
//   );
// }
// ```

import { type JSX } from "react";

/**
 * Code 组件属性
 *
 * @example
 * ```typescript
 * const props = {
 *   className: "code-block",
 *   children: "console.log('Hello');"
 * };
 * ```
 */
export function Code({
  children,
  className,
}: {
  /** 代码内容 */
  children: React.ReactNode;
  /** 自定义类名 */
  className?: string;
}): JSX.Element {
  return <code className={className}>{children}</code>;
}
