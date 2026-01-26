// ============================================================================
// @json-render/core - 组件目录模块
// ============================================================================
// 本模块提供组件目录管理和验证功能
//
// 主要功能：
// - 定义组件、动作和验证函数的目录结构
// - 创建目录实例并生成验证 Schema
// - 验证 UI 元素和 UI 树
// - 生成 AI 提示词以描述目录
//
// 依赖关系：
// - 依赖 types 模块中的核心类型
// - 依赖 visibility 模块中的可见性条件
// - 依赖 actions 模块中的动作定义
// - 依赖 validation 模块中的验证配置
// - 使用 zod 进行运行时类型验证
//
// 使用示例：
// ```typescript
// import {
//   createCatalog,
//   generateCatalogPrompt
// } from '@json-render/core';
//
// const catalog = createCatalog({
//   name: "My Components",
//   components: {
//     Button: {
//       props: z.object({ label: z.string() }),
//       description: "A clickable button"
//     }
//   }
// });
// ```

import { z } from "zod";
import type {
  ComponentSchema,
  ValidationMode,
  UIElement,
  UITree,
  VisibilityCondition,
} from "./types";
import { VisibilityConditionSchema } from "./visibility";
import { ActionSchema, type ActionDefinition } from "./actions";
import { ValidationConfigSchema, type ValidationFunction } from "./validation";

/**
 * 组件定义
 *
 * 定义目录中的组件及其属性 Schema
 *
 * @template TProps - 组件属性 Schema 类型
 *
 * @example
 * ```typescript
 * const buttonDef: ComponentDefinition = {
 *   props: z.object({
 *     label: z.string(),
 *     disabled: z.boolean().optional(),
 *     onClick: z.string().optional()
 *   }),
 *   hasChildren: false,
 *   description: "A clickable button component"
 * };
 * ```
 */
export interface ComponentDefinition<
  TProps extends ComponentSchema = ComponentSchema,
> {
  /** 组件属性的 Zod Schema */
  props: TProps;
  /** 此组件是否可以包含子组件 */
  hasChildren?: boolean;
  /** 用于 AI 生成的描述 */
  description?: string;
}

/**
 * 目录配置
 *
 * 定义目录的完整配置，包括组件、动作和验证函数
 *
 * @template TComponents - 组件定义类型
 * @template TActions - 动作定义类型
 * @template TFunctions - 验证函数类型
 *
 * @example
 * ```typescript
 * const config: CatalogConfig = {
 *   name: "My App Components",
 *   components: {
 *     Button: { props: z.object({ label: z.string() }) },
 *     Input: { props: z.object({ value: z.string() }) }
 *   },
 *   actions: {
 *     submit: { params: z.object({ data: z.any() }) }
 *   },
 *   functions: {
 *     customCheck: (value) => value !== null
 *   },
 *   validation: "strict"
 * };
 * ```
 */
export interface CatalogConfig<
  TComponents extends Record<string, ComponentDefinition> = Record<
    string,
    ComponentDefinition
  >,
  TActions extends Record<string, ActionDefinition> = Record<
    string,
    ActionDefinition
  >,
  TFunctions extends Record<string, ValidationFunction> = Record<
    string,
    ValidationFunction
  >,
> {
  /** 目录名称 */
  name?: string;
  /** 组件定义 */
  components: TComponents;
  /** 带参数 Schema 的动作定义 */
  actions?: TActions;
  /** 自定义验证函数 */
  functions?: TFunctions;
  /** 验证模式 */
  validation?: ValidationMode;
}

/**
 * 目录实例
 *
 * 创建的目录实例，提供验证和查询功能
 *
 * @template TComponents - 组件定义类型
 * @template TActions - 动作定义类型
 * @template TFunctions - 验证函数类型
 *
 * @example
 * ```typescript
 * const catalog = createCatalog(config);
 *
 * // 检查组件是否存在
 * catalog.hasComponent("Button"); // true
 *
 * // 验证元素
 * const result = catalog.validateElement(element);
 * if (result.success) {
 *   console.log(result.data);
 * } else {
 *   console.error(result.error);
 * }
 * ```
 */
export interface Catalog<
  TComponents extends Record<string, ComponentDefinition> = Record<
    string,
    ComponentDefinition
  >,
  TActions extends Record<string, ActionDefinition> = Record<
    string,
    ActionDefinition
  >,
  TFunctions extends Record<string, ValidationFunction> = Record<
    string,
    ValidationFunction
  >,
> {
  /** 目录名称 */
  readonly name: string;
  /** 组件名称列表 */
  readonly componentNames: (keyof TComponents)[];
  /** 动作名称列表 */
  readonly actionNames: (keyof TActions)[];
  /** 函数名称列表 */
  readonly functionNames: (keyof TFunctions)[];
  /** 验证模式 */
  readonly validation: ValidationMode;
  /** 组件定义 */
  readonly components: TComponents;
  /** 动作定义 */
  readonly actions: TActions;
  /** 自定义验证函数 */
  readonly functions: TFunctions;
  /** 用于 AI 生成的完整元素 Schema */
  readonly elementSchema: z.ZodType<UIElement>;
  /** 完整的 UI 树 Schema */
  readonly treeSchema: z.ZodType<UITree>;
  /** 检查组件是否存在 */
  hasComponent(type: string): boolean;
  /** 检查动作是否存在 */
  hasAction(name: string): boolean;
  /** 检查函数是否存在 */
  hasFunction(name: string): boolean;
  /** 验证元素 */
  validateElement(element: unknown): {
    success: boolean;
    data?: UIElement;
    error?: z.ZodError;
  };
  /** 验证 UI 树 */
  validateTree(tree: unknown): {
    success: boolean;
    data?: UITree;
    error?: z.ZodError;
  };
}

/**
 * 创建 v2 目录（支持可见性、动作和验证）
 *
 * 根据配置创建目录实例，自动生成验证 Schema
 *
 * @template TComponents - 组件定义类型
 * @template TActions - 动作定义类型
 * @template TFunctions - 验证函数类型
 * @param config - 目录配置
 * @returns 目录实例
 *
 * @example
 * ```typescript
 * const catalog = createCatalog({
 *   name: "My Components",
 *   components: {
 *     Button: {
 *       props: z.object({
 *         label: z.string(),
 *         disabled: z.boolean().optional()
 *       }),
 *       hasChildren: false,
 *       description: "A clickable button"
 *     }
 *   },
 *   actions: {
 *     click: {
 *       params: z.object({ buttonId: z.string() }),
 *       description: "Handle button click"
 *     }
 *   },
 *   validation: "strict"
 * });
 * ```
 */
export function createCatalog<
  TComponents extends Record<string, ComponentDefinition>,
  TActions extends Record<string, ActionDefinition> = Record<
    string,
    ActionDefinition
  >,
  TFunctions extends Record<string, ValidationFunction> = Record<
    string,
    ValidationFunction
  >,
>(
  config: CatalogConfig<TComponents, TActions, TFunctions>,
): Catalog<TComponents, TActions, TFunctions> {
  const {
    name = "unnamed",
    components,
    actions = {} as TActions,
    functions = {} as TFunctions,
    validation = "strict",
  } = config;

  const componentNames = Object.keys(components) as (keyof TComponents)[];
  const actionNames = Object.keys(actions) as (keyof TActions)[];
  const functionNames = Object.keys(functions) as (keyof TFunctions)[];

  // 为每个组件类型创建元素 Schema
  const componentSchemas = componentNames.map((componentName) => {
    const def = components[componentName]!;

    return z.object({
      key: z.string(),
      type: z.literal(componentName as string),
      props: def.props,
      children: z.array(z.string()).optional(),
      parentKey: z.string().nullable().optional(),
      visible: VisibilityConditionSchema.optional(),
    });
  });

  // 创建所有组件的联合 Schema
  let elementSchema: z.ZodType<UIElement>;

  if (componentSchemas.length === 0) {
    // 没有组件时使用通用 Schema
    elementSchema = z.object({
      key: z.string(),
      type: z.string(),
      props: z.record(z.string(), z.unknown()),
      children: z.array(z.string()).optional(),
      parentKey: z.string().nullable().optional(),
      visible: VisibilityConditionSchema.optional(),
    }) as unknown as z.ZodType<UIElement>;
  } else if (componentSchemas.length === 1) {
    // 只有一个组件时直接使用
    elementSchema = componentSchemas[0] as unknown as z.ZodType<UIElement>;
  } else {
    // 多个组件时使用区分联合
    elementSchema = z.discriminatedUnion("type", [
      componentSchemas[0] as z.ZodObject<any>,
      componentSchemas[1] as z.ZodObject<any>,
      ...(componentSchemas.slice(2) as z.ZodObject<any>[]),
    ]) as unknown as z.ZodType<UIElement>;
  }

  // 创建树 Schema
  const treeSchema = z.object({
    root: z.string(),
    elements: z.record(z.string(), elementSchema),
  }) as unknown as z.ZodType<UITree>;

  return {
    name,
    componentNames,
    actionNames,
    functionNames,
    validation,
    components,
    actions,
    functions,
    elementSchema,
    treeSchema,

    hasComponent(type: string) {
      return type in components;
    },

    hasAction(name: string) {
      return name in actions;
    },

    hasFunction(name: string) {
      return name in functions;
    },

    validateElement(element: unknown) {
      const result = elementSchema.safeParse(element);
      if (result.success) {
        return { success: true, data: result.data };
      }
      return { success: false, error: result.error };
    },

    validateTree(tree: unknown) {
      const result = treeSchema.safeParse(tree);
      if (result.success) {
        return { success: true, data: result.data };
      }
      return { success: false, error: result.error };
    },
  };
}

/**
 * 生成 AI 提示词以描述目录
 *
 * 生成 Markdown 格式的提示词，描述目录中的组件、动作和验证函数
 *
 * @template TComponents - 组件定义类型
 * @template TActions - 动作定义类型
 * @template TFunctions - 验证函数类型
 * @param catalog - 目录实例
 * @returns Markdown 格式的提示词
 *
 * @example
 * ```typescript
 * const catalog = createCatalog({
 *   name: "My App",
 *   components: {
 *     Button: { props: z.object({ label: z.string() }) }
 *   }
 * });
 *
 * const prompt = generateCatalogPrompt(catalog);
 * console.log(prompt);
 * // # My App Component Catalog
 * //
 * // ## Available Components
 * //
 * // ### Button
 * // ...
// ```
 */
export function generateCatalogPrompt<
  TComponents extends Record<string, ComponentDefinition>,
  TActions extends Record<string, ActionDefinition>,
  TFunctions extends Record<string, ValidationFunction>,
>(catalog: Catalog<TComponents, TActions, TFunctions>): string {
  const lines: string[] = [
    `# ${catalog.name} Component Catalog`,
    "",
    "## Available Components",
    "",
  ];

  // 组件列表
  for (const name of catalog.componentNames) {
    const def = catalog.components[name]!;
    lines.push(`### ${String(name)}`);
    if (def.description) {
      lines.push(def.description);
    }
    lines.push("");
  }

  // 动作列表
  if (catalog.actionNames.length > 0) {
    lines.push("## Available Actions");
    lines.push("");
    for (const name of catalog.actionNames) {
      const def = catalog.actions[name]!;
      lines.push(
        `- \`${String(name)}\`${def.description ? `: ${def.description}` : ""}`,
      );
    }
    lines.push("");
  }

  // 可见性条件
  lines.push("## Visibility Conditions");
  lines.push("");
  lines.push("Components can have a `visible` property:");
  lines.push("- `true` / `false` - Always visible/hidden");
  lines.push('- `{ "path": "/data/path" }` - Visible when path is truthy');
  lines.push('- `{ "auth": "signedIn" }` - Visible when user is signed in');
  lines.push('- `{ "and": [...] }` - All conditions must be true');
  lines.push('- `{ "or": [...] }` - Any condition must be true');
  lines.push('- `{ "not": {...} }` - Negates a condition');
  lines.push('- `{ "eq": [a, b] }` - Equality check');
  lines.push("");

  // 验证函数
  lines.push("## Validation Functions");
  lines.push("");
  lines.push(
    "Built-in: `required`, `email`, `minLength`, `maxLength`, `pattern`, `min`, `max`, `url`",
  );
  if (catalog.functionNames.length > 0) {
    lines.push(`Custom: ${catalog.functionNames.map(String).join(", ")}`);
  }
  lines.push("");

  return lines.join("\n");
}

/**
 * 从目录推断组件属性的类型助手
 *
 * 推断目录中每个组件的属性类型
 *
 * @template C - 目录类型
 *
 * @example
 * ```typescript
 * const catalog = createCatalog({
 *   components: {
 *     Button: { props: z.object({ label: z.string() }) },
 *     Input: { props: z.object({ value: z.string() }) }
 *   }
 * });
 *
 * type Props = InferCatalogComponentProps<typeof catalog>;
 * // Props = {
 * //   Button: { label: string },
 * //   Input: { value: string }
 * // }
 * ```
 */
export type InferCatalogComponentProps<
  C extends Catalog<Record<string, ComponentDefinition>>,
> = {
  [K in keyof C["components"]]: z.infer<C["components"][K]["props"]>;
};
