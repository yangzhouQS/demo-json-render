// ============================================================================
// @json-render/react - React Hooks 模块
// ============================================================================
// 本模块提供用于流式 UI 生成和工具函数的 React Hooks
//
// 主要功能：
// - useUIStream: 流式 UI 生成的 Hook
// - flatToTree: 将扁平元素列表转换为 UI 树的工具函数
// - JSON Patch 应用和解析
//
// 依赖关系：
// - 依赖 @json-render/core 包中的 UI 树类型
// - 使用 React Hooks 进行状态管理
//
// 使用示例：
// ```typescript
// import { useUIStream, flatToTree } from '@json-render/react';
//
// // 流式生成 UI
// function App() {
//   const { tree, isStreaming, send, clear } = useUIStream({
//     api: "/api/generate",
//     onComplete: (tree) => console.log("Generated:", tree)
//   });
//
//   return (
//     <div>
//       <button onClick={() => send("Create a form")}>
//         Generate UI
//       </button>
//       {isStreaming && <div>Generating...</div>}
//       <button onClick={clear}>Clear</button>
//     </div>
//   );
// }
//
// // 转换扁平列表为树
// const tree = flatToTree([
//   { key: "root", type: "Container", parentKey: null },
//   { key: "btn", type: "Button", parentKey: "root" }
// ]);
// ```

"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import type { UITree, UIElement, JsonPatch } from "@json-render/core";
import { setByPath } from "@json-render/core";

/**
 * 解析单个 JSON Patch 行
 *
 * 从流式响应中解析 JSON Patch 操作
 * 跳过空行和注释行（以 // 开头）
 *
 * @param line - 要解析的行
 * @returns 解析后的 JsonPatch 对象，如果无效则返回 null
 *
 * @example
 * ```typescript
 * parsePatchLine('{"op":"add","path":"/elements/btn","value":{...}}');
 * // { op: "add", path: "/elements/btn", value: {...} }
 *
 * parsePatchLine('// comment');
 * // null
 *
 * parsePatchLine('');
 * // null
 * ```
 */
function parsePatchLine(line: string): JsonPatch | null {
  try {
    const trimmed = line.trim();
    // 跳过空行和注释
    if (!trimmed || trimmed.startsWith("//")) {
      return null;
    }
    return JSON.parse(trimmed) as JsonPatch;
  } catch {
    return null;
  }
}

/**
 * 应用 JSON Patch 到当前树
 *
 * 根据 Patch 操作类型更新 UI 树
 * 支持 set、add、replace 和 remove 操作
 *
 * @param tree - 当前 UI 树
 * @param patch - 要应用的 JSON Patch
 * @returns 更新后的 UI 树
 *
 * @example
 * ```typescript
 * // 设置根元素
 * const tree1 = applyPatch(tree, {
 *   op: "set",
 *   path: "/root",
 *   value: "new-root"
 * });
 *
 * // 添加元素
 * const tree2 = applyPatch(tree, {
 *   op: "add",
 *   path: "/elements/button-1",
 *   value: { key: "button-1", type: "Button", props: {} }
 * });
 *
 * // 更新元素属性
 * const tree3 = applyPatch(tree, {
 *   op: "replace",
 *   path: "/elements/button-1/props/label",
 *   value: "New Label"
 * });
 *
 * // 删除元素
 * const tree4 = applyPatch(tree, {
 *   op: "remove",
 *   path: "/elements/button-1"
 * });
 * ```
 */
function applyPatch(tree: UITree, patch: JsonPatch): UITree {
  const newTree = { ...tree, elements: { ...tree.elements } };

  switch (patch.op) {
    case "set":
    case "add":
    case "replace": {
      // 处理根路径
      if (patch.path === "/root") {
        newTree.root = patch.value as string;
        return newTree;
      }

      // 处理元素路径
      if (patch.path.startsWith("/elements/")) {
        const pathParts = patch.path.slice("/elements/".length).split("/");
        const elementKey = pathParts[0];

        if (!elementKey) return newTree;

        if (pathParts.length === 1) {
          // 设置整个元素
          newTree.elements[elementKey] = patch.value as UIElement;
        } else {
          // 设置元素的属性
          const element = newTree.elements[elementKey];
          if (element) {
            const propPath = "/" + pathParts.slice(1).join("/");
            const newElement = { ...element };
            setByPath(
              newElement as unknown as Record<string, unknown>,
              propPath,
              patch.value,
            );
            newTree.elements[elementKey] = newElement;
          }
        }
      }
      break;
    }
    case "remove": {
      // 删除元素
      if (patch.path.startsWith("/elements/")) {
        const elementKey = patch.path.slice("/elements/".length).split("/")[0];
        if (elementKey) {
          const { [elementKey]: _, ...rest } = newTree.elements;
          newTree.elements = rest;
        }
      }
      break;
    }
  }

  return newTree;
}

/**
 * useUIStream 选项
 *
 * @example
 * ```typescript
 * const options: UseUIStreamOptions = {
 *   api: "/api/generate",
 *   onComplete: (tree) => console.log("Done:", tree),
 *   onError: (error) => console.error("Error:", error)
 * };
 * ```
 */
export interface UseUIStreamOptions {
  /** API 端点 */
  api: string;
  /** 完成时的回调 */
  onComplete?: (tree: UITree) => void;
  /** 错误时的回调 */
  onError?: (error: Error) => void;
}

/**
 * useUIStream 返回值
 *
 * @example
 * ```typescript
 * const { tree, isStreaming, error, send, clear } = useUIStream({
 *   api: "/api/generate"
 * });
 *
 * // tree: 当前 UI 树（可为 null）
 * // isStreaming: 是否正在流式生成
 * // error: 错误对象（可为 null）
 * // send: 发送提示词生成 UI 的函数
 * // clear: 清除当前树的函数
 * ```
 */
export interface UseUIStreamReturn {
  /** 当前 UI 树 */
  tree: UITree | null;
  /** 是否正在流式生成 */
  isStreaming: boolean;
  /** 错误（如果有） */
  error: Error | null;
  /** 发送提示词生成 UI */
  send: (prompt: string, context?: Record<string, unknown>) => Promise<void>;
  /** 清除当前树 */
  clear: () => void;
}

/**
 * 流式 UI 生成的 Hook
 *
 * 通过流式 API 生成 UI 树，实时应用 JSON Patch 更新
 * 支持取消请求、错误处理和完成回调
 *
 * @param api - API 端点
 * @param onComplete - 完成回调
 * @param onError - 错误回调
 * @returns UI 流式生成 Hook 返回值
 *
 * @example
 * ```typescript
 * function App() {
 *   const { tree, isStreaming, error, send, clear } = useUIStream({
 *     api: "/api/generate",
 *     onComplete: (tree) => {
 *       console.log("UI generation completed:", tree);
 *     },
 *     onError: (error) => {
 *       console.error("UI generation failed:", error);
 *     }
 *   });
 *
 *   const handleGenerate = async () => {
 *     await send("Create a login form with email and password fields", {
 *       previousTree: tree,  // 可选：传入之前的树以进行增量更新
 *       style: "modern"     // 可选：额外的上下文
 *     });
 *   };
 *
 *   return (
 *     <div>
 *       <textarea
 *         placeholder="Enter your prompt..."
 *         id="prompt"
 *       />
 *       <button onClick={() => {
 *         const prompt = document.getElementById('prompt')?.value;
 *         if (prompt) handleGenerate();
 *       }} disabled={isStreaming}>
 *         {isStreaming ? "Generating..." : "Generate UI"}
 *       </button>
 *       <button onClick={clear} disabled={isStreaming}>
 *         Clear
 *       </button>
 *       {error && <div className="error">{error.message}</div>}
 *       {tree && <div>Generated {Object.keys(tree.elements).length} elements</div>}
 *     </div>
 *   );
 * }
 * ```
 */
export function useUIStream({
  api,
  onComplete,
  onError,
}: UseUIStreamOptions): UseUIStreamReturn {
  // UI 树状态
  const [tree, setTree] = useState<UITree | null>(null);
  // 流式生成状态
  const [isStreaming, setIsStreaming] = useState(false);
  // 错误状态
  const [error, setError] = useState<Error | null>(null);
  // AbortController 引用（用于取消请求）
  const abortControllerRef = useRef<AbortController | null>(null);

  // 清除函数
  const clear = useCallback(() => {
    setTree(null);
    setError(null);
  }, []);

  // 发送提示词生成 UI
  const send = useCallback(
    async (prompt: string, context?: Record<string, unknown>) => {
      // 取消任何现有请求
      abortControllerRef.current?.abort();
      abortControllerRef.current = new AbortController();

      setIsStreaming(true);
      setError(null);

      // 从上下文获取之前的树，否则使用空树
      const previousTree = context?.previousTree as UITree | undefined;
      let currentTree: UITree =
        previousTree && previousTree.root
          ? { ...previousTree, elements: { ...previousTree.elements } }
          : { root: "", elements: {} };
      setTree(currentTree);

      try {
        // 发送 POST 请求到 API
        const response = await fetch(api, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt,
            context,
            currentTree,
          }),
          signal: abortControllerRef.current.signal,
        });

        // 处理 HTTP 错误
        if (!response.ok) {
          // 尝试解析 JSON 错误响应以获得更好的错误消息
          let errorMessage = `HTTP error: ${response.status}`;
          try {
            const errorData = await response.json();
            if (errorData.message) {
              errorMessage = errorData.message;
            } else if (errorData.error) {
              errorMessage = errorData.error;
            }
          } catch {
            // 忽略 JSON 解析错误，使用默认消息
          }
          throw new Error(errorMessage);
        }

        // 获取响应流
        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error("No response body");
        }

        // 流式处理响应
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          // 处理完整的行
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const patch = parsePatchLine(line);
            if (patch) {
              currentTree = applyPatch(currentTree, patch);
              setTree({ ...currentTree });
            }
          }
        }

        // 处理剩余的缓冲区
        if (buffer.trim()) {
          const patch = parsePatchLine(buffer);
          if (patch) {
            currentTree = applyPatch(currentTree, patch);
            setTree({ ...currentTree });
          }
        }

        // 调用完成回调
        onComplete?.(currentTree);
      } catch (err) {
        // 处理取消错误
        if ((err as Error).name === "AbortError") {
          return;
        }
        const error = err instanceof Error ? err : new Error(String(err));
        setError(error);
        onError?.(error);
      } finally {
        setIsStreaming(false);
      }
    },
    [api, onComplete, onError],
  );

  // 组件卸载时取消请求
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  return {
    tree,
    isStreaming,
    error,
    send,
    clear,
  };
}

/**
 * 将扁平元素列表转换为 UITree
 *
 * 从包含父子关系的扁平元素列表构建 UI 树结构
 * 用于将序列化的元素列表转换为 UI 树
 *
 * @param elements - 扁平的元素列表（包含 parentKey）
 * @returns UI 树结构
 *
 * @example
 * ```typescript
 * const tree = flatToTree([
 *   {
 *     key: "root",
 *     type: "Container",
 *     props: {},
 *     parentKey: null
 *   },
 *   {
 *     key: "button-1",
 *     type: "Button",
 *     props: { label: "OK" },
 *     parentKey: "root"
 *   },
 *   {
 *     key: "button-2",
 *     type: "Button",
 *     props: { label: "Cancel" },
 *     parentKey: "root"
 *   }
 * ]);
 *
 * // tree = {
 * //   root: "root",
 * //   elements: {
 * //     root: {
 * //       key: "root",
 * //       type: "Container",
 * //       props: {},
 * //       children: ["button-1", "button-2"]
 * //     },
 * //     "button-1": {
 * //       key: "button-1",
 * //       type: "Button",
 * //       props: { label: "OK" }
 * //     },
 * //     "button-2": {
 * //       key: "button-2",
 * //       type: "Button",
 * //       props: { label: "Cancel" }
 * //     }
 * //   }
 * // }
 * ```
 */
export function flatToTree(
  elements: Array<UIElement & { parentKey?: string | null }>,
): UITree {
  // 元素映射
  const elementMap: Record<string, UIElement> = {};
  let root = "";

  // 第一遍：将所有元素添加到映射中
  for (const element of elements) {
    elementMap[element.key] = {
      key: element.key,
      type: element.type,
      props: element.props,
      children: [],
      visible: element.visible,
    };
  }

  // 第二遍：构建父子关系
  for (const element of elements) {
    if (element.parentKey) {
      // 添加到父元素的 children 数组
      const parent = elementMap[element.parentKey];
      if (parent) {
        if (!parent.children) {
          parent.children = [];
        }
        parent.children.push(element.key);
      }
    } else {
      // 根元素
      root = element.key;
    }
  }

  return { root, elements: elementMap };
}
