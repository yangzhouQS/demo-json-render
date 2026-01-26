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
 * Card 组件属性
 *
 * @example
 * ```typescript
 * const props = {
 *   className: "card-custom",
 *   title: "My Card",
 *   href: "https://example.com",
 *   children: "This is the card content"
 * };
 * ```
 */
export function Card({
  className,
  title,
  children,
  href,
}: {
  /** 自定义类名 */
  className?: string;
  /** 卡片标题 */
  title: string;
  /** 卡片内容 */
  children: React.ReactNode;
  /** 链接地址 */
  href: string;
}): JSX.Element {
  return (
    <a
      className={className}
      href={`${href}?utm_source=create-turbo&utm_medium=basic&utm_campaign=create-turbo"`}
      rel="noopener noreferrer"
      target="_blank"
    >
      <h2>
        {title} <span>-></span>
      </h2>
      <p>{children}</p>
    </a>
  );
}
