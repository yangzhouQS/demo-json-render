// ============================================================================
// @json-render/codegen - 序列化模块
// ============================================================================
// 本模块提供将属性值序列化为代码字符串的工具函数
//
// 主要功能：
// - 转义字符串用于代码生成
// - 序列化各种类型的属性值为代码字符串
// - 将属性对象转换为 JSX 属性字符串
//
// 使用示例：
// ```typescript
// import { serializeProps, serializePropValue, escapeString } from '@json-render/codegen';
//
// // 序列化属性对象
// const props = { disabled: true, value: "hello", count: 42 };
// const jsxProps = serializeProps(props);
// // 结果: 'disabled value="hello" count={42}'
//
// // 序列化单个值
// const { value, needsBraces } = serializePropValue({ path: "user.name" });
// // 结果: { value: '{ path: "user.name" }', needsBraces: true }
// ```

/**
 * 序列化选项
 */
export interface SerializeOptions {
  /** 字符串引号样式：单引号或双引号 */
  quotes?: "single" | "double";
  /** 对象和数组的缩进空格数 */
  indent?: number;
}

/**
 * 默认序列化选项
 */
const DEFAULT_OPTIONS: Required<SerializeOptions> = {
  quotes: "double",
  indent: 2,
};

/**
 * 转义字符串用于代码生成
 *
 * 处理特殊字符（反斜杠、换行符、回车符、制表符、引号）
 * 使字符串可以安全地嵌入到生成的代码中
 *
 * @param str - 要转义的字符串
 * @param quotes - 引号样式（默认为双引号）
 * @returns 转义后的字符串
 *
 * @example
 * ```typescript
 * escapeString('Hello "World"'); // 'Hello \\"World\\"'
 * escapeString("Line1\nLine2");   // 'Line1\\nLine2'
 * escapeString("It's", "single"); // 'It\\'s'
 * ```
 */
export function escapeString(
  str: string,
  quotes: "single" | "double" = "double",
): string {
  const quoteChar = quotes === "single" ? "'" : '"';
  const escaped = str
    .replace(/\\/g, "\\\\")   // 转义反斜杠
    .replace(/\n/g, "\\n")    // 转义换行符
    .replace(/\r/g, "\\r")    // 转义回车符
    .replace(/\t/g, "\\t");   // 转义制表符

  if (quotes === "single") {
    return escaped.replace(/'/g, "\\'");  // 转义单引号
  }
  return escaped.replace(/"/g, '\\"');    // 转义双引号
}

/**
 * 序列化单个属性值为代码字符串
 *
 * 支持的类型：
 * - null: 返回 "null"
 * - undefined: 返回 "undefined"
 * - string: 返回带引号的字符串
 * - number: 返回数字字符串
 * - boolean: true 可以简写，false 需要大括号
 * - array: 返回数组字面量
 * - object: 返回对象字面量，特殊处理 path 引用
 *
 * @param value - 要序列化的值
 * @param options - 序列化选项
 * @returns 包含序列化字符串和是否需要大括号的对象
 *
 * @example
 * ```typescript
 * // 字符串
 * serializePropValue("hello");
// // { value: '"hello"', needsBraces: false }
 *
 * // 数字
 * serializePropValue(42);
// // { value: '42', needsBraces: true }
 *
 * // 布尔值
 * serializePropValue(true);
// // { value: 'true', needsBraces: false }
 *
 * // 对象
 * serializePropValue({ path: "user.name" });
// // { value: '{ path: "user.name" }', needsBraces: true }
 *
 * // 数组
 * serializePropValue([1, 2, 3]);
// // { value: '[1, 2, 3]', needsBraces: true }
 * ```
 */
export function serializePropValue(
  value: unknown,
  options: SerializeOptions = {},
): { value: string; needsBraces: boolean } {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const q = opts.quotes === "single" ? "'" : '"';

  // 处理 null 值
  if (value === null) {
    return { value: "null", needsBraces: true };
  }

  // 处理 undefined 值
  if (value === undefined) {
    return { value: "undefined", needsBraces: true };
  }

  // 处理字符串类型
  if (typeof value === "string") {
    return {
      value: `${q}${escapeString(value, opts.quotes)}${q}`,
      needsBraces: false,  // 字符串可以直接作为 JSX 属性值
    };
  }

  // 处理数字类型
  if (typeof value === "number") {
    return { value: String(value), needsBraces: true };
  }

  // 处理布尔类型
  if (typeof value === "boolean") {
    if (value === true) {
      return { value: "true", needsBraces: false };  // true 可以使用简写形式
    }
    return { value: "false", needsBraces: true };    // false 需要大括号
  }

  // 处理数组类型
  if (Array.isArray(value)) {
    const items = value.map((v) => serializePropValue(v, opts).value);
    return { value: `[${items.join(", ")}]`, needsBraces: true };
  }

  // 处理对象类型
  if (typeof value === "object") {
    // 特殊处理：检查是否为路径引用对象
    if (
      "path" in value &&
      typeof (value as { path: unknown }).path === "string"
    ) {
      return {
        value: `{ path: ${q}${escapeString((value as { path: string }).path, opts.quotes)}${q} }`,
        needsBraces: true,
      };
    }

    // 处理普通对象
    const entries = Object.entries(value)
      .filter(([, v]) => v !== undefined)  // 过滤掉 undefined 值
      .map(([k, v]) => {
        const serialized = serializePropValue(v, opts).value;
        return `${k}: ${serialized}`;
      });

    return { value: `{ ${entries.join(", ")} }`, needsBraces: true };
  }

  // 兜底处理：转换为字符串
  return { value: String(value), needsBraces: true };
}

/**
 * 序列化属性对象为 JSX 属性字符串
 *
 * 将属性对象转换为可以在 JSX 中使用的属性字符串
 * 自动处理不同类型的值，选择最合适的表示方式
 *
 * @param props - 要序列化的属性对象
 * @param options - 序列化选项
 * @returns JSX 属性字符串
 *
 * @example
 * ```typescript
 * // 基本用法
 * serializeProps({ disabled: true, value: "hello", count: 42 });
// // 'disabled value="hello" count={42}'
 *
 * // 嵌套对象
 * serializeProps({ style: { color: "red" } });
// // 'style={{ color: "red" }}'
 *
 * // 路径引用
 * serializeProps({ value: { path: "user.name" } });
// // 'value={{ path: "user.name" }}'
 * ```
 */
export function serializeProps(
  props: Record<string, unknown>,
  options: SerializeOptions = {},
): string {
  const parts: string[] = [];

  for (const [key, value] of Object.entries(props)) {
    // 跳过 undefined 和 null 值
    if (value === undefined || value === null) continue;

    const serialized = serializePropValue(value, options);

    // 布尔值 true 可以使用简写形式（如 disabled 而不是 disabled={true}）
    if (typeof value === "boolean" && value === true) {
      parts.push(key);
    } else if (serialized.needsBraces) {
      // 需要大括号的值（对象、数组、数字等）
      parts.push(`${key}={${serialized.value}}`);
    } else {
      // 不需要大括号的值（字符串）
      parts.push(`${key}=${serialized.value}`);
    }
  }

  return parts.join(" ");
}
