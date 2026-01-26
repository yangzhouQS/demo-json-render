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

"use client";

import { ReactNode } from "react";

/**
 * Button 组件属性
 *
 * @example
 * ```typescript
 * const props: ButtonProps = {
 *   children: "Click me",
 *   className: "btn-primary",
 *   appName: "MyApp"
 * };
 * ```
 */
interface ButtonProps {
  /** 按钮内容 */
  children: ReactNode;
  /** 自定义类名 */
  className?: string;
  /** 应用名称（用于点击处理） */
  appName: string;
}

/**
 * Button 组件
 *
 * 一个简单的按钮组件，点击时显示欢迎消息
 *
 * @param children - 按钮内容
 * @param className - 自定义类名
 * @param appName - 应用名称
 *
 * @example
 * ```typescript
 * function App() {
 *   return (
 *     <div>
 *       <Button appName="MyApp" className="btn-primary">
 *         Click me
 *       </Button>
 *       <Button appName="MyApp" className="btn-secondary">
 *         Another button
 *       </Button>
 *     </div>
 *   );
 * }
 * ```
 */
export const Button = ({ children, className, appName }: ButtonProps) => {
  return (
    <button
      className={className}
      onClick={() => alert(`Hello from your ${appName} app!`)}
    >
      {children}
    </button>
  );
};
