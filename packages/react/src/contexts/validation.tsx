// ============================================================================
// @json-render/react - 验证 Context 模块
// ============================================================================
// 本模块提供表单验证的 React Context 和相关 Hooks
//
// 主要功能：
// - 提供字段验证状态管理
// - 支持自定义验证函数
// - 提供 touched 和 validated 状态跟踪
// - 支持批量验证所有字段
//
// 依赖关系：
// - 依赖 @json-render/core 包中的验证函数
// - 依赖 data Context 获取数据模型
// - 使用 React Context API 进行状态管理
//
// 使用示例：
// ```typescript
// import { ValidationProvider, useFieldValidation } from '@json-render/react';
// import { check } from '@json-render/core';
//
// // 使用 Provider 包裹应用
// <ValidationProvider customFunctions={{ customCheck: (v) => v !== null }}>
//   <App />
// </ValidationProvider>
//
// // 在组件中使用
// function App() {
//   const { errors, isValid, touch, validate } = useFieldValidation(
//     "/email",
//     { checks: [check.email("Invalid email")] }
//   );
//
//   return (
//     <div>
//       <input onBlur={touch} onChange={validate} />
//       {!isValid && <div>{errors.join(', ')}</div>}
//     </div>
//   );
// }
// ```

"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";
import {
  runValidation,
  type ValidationConfig,
  type ValidationFunction,
  type ValidationResult,
} from "@json-render/core";
import { useData } from "./data";

/**
 * 字段验证状态
 *
 * 跟踪字段的验证状态
 *
 * @example
 * ```typescript
 * const state: FieldValidationState = {
 *   touched: true,      // 用户已交互过该字段
 *   validated: true,    // 已执行过验证
 *   result: {          // 验证结果
 *     valid: false,
 *     errors: ["Invalid email"],
 *     checks: [...]
 *   }
 * };
 * ```
 */
export interface FieldValidationState {
  /** 字段是否已被触摸（用户交互过） */
  touched: boolean;
  /** 字段是否已验证 */
  validated: boolean;
  /** 验证结果 */
  result: ValidationResult | null;
}

/**
 * 验证 Context 值
 *
 * 提供完整的验证功能
 *
 * @example
 * ```typescript
 * const {
 *   customFunctions,
 *   fieldStates,
 *   validate,
 *   touch,
 *   clear,
 *   validateAll,
 *   registerField
 * } = useValidation();
 *
 * // 验证单个字段
 * const result = validate("/email", emailConfig);
 *
 * // 标记字段为已触摸
 * touch("/email");
 *
 * // 清除字段验证
 * clear("/email");
 *
 * // 验证所有字段
 * const allValid = validateAll();
 * ```
 */
export interface ValidationContextValue {
  /** 来自目录的自定义验证函数 */
  customFunctions: Record<string, ValidationFunction>;
  /** 按字段路径的验证状态 */
  fieldStates: Record<string, FieldValidationState>;
  /** 验证字段 */
  validate: (path: string, config: ValidationConfig) => ValidationResult;
  /** 标记字段为已触摸 */
  touch: (path: string) => void;
  /** 清除字段验证 */
  clear: (path: string) => void;
  /** 验证所有字段 */
  validateAll: () => boolean;
  /** 注册字段配置 */
  registerField: (path: string, config: ValidationConfig) => void;
}

const ValidationContext = createContext<ValidationContextValue | null>(null);

/**
 * ValidationProvider 属性
 *
 * @example
 * ```typescript
 * <ValidationProvider
 *   customFunctions={{
 *     customCheck: (value, args) => value !== null
 *   }}
 * >
 *   <App />
 * </ValidationProvider>
 * ```
 */
export interface ValidationProviderProps {
  /** 来自目录的自定义验证函数 */
  customFunctions?: Record<string, ValidationFunction>;
  children: ReactNode;
}

/**
 * 验证 Context 提供者
 *
 * 管理表单验证状态，提供验证功能
 *
 * @param customFunctions - 自定义验证函数（默认为空对象）
 * @param children - 子组件
 *
 * @example
 * ```typescript
 * function App() {
 *   return (
 *     <ValidationProvider
 *       customFunctions={{
 *         passwordStrength: (value) => {
 *           // 自定义密码强度验证
 *           return (value as string).length >= 8;
 *         }
 *       }}
 *     >
 *       <MyForm />
 *     </ValidationProvider>
 *   );
 * }
 * ```
 */
export function ValidationProvider({
  customFunctions = {},
  children,
}: ValidationProviderProps) {
  // 从数据 Context 获取数据模型和认证状态
  const { data, authState } = useData();

  // 字段验证状态
  const [fieldStates, setFieldStates] = useState<
    Record<string, FieldValidationState>
  >({});

  // 字段验证配置
  const [fieldConfigs, setFieldConfigs] = useState<
    Record<string, ValidationConfig>
  >({});

  // 注册字段配置
  const registerField = useCallback(
    (path: string, config: ValidationConfig) => {
      setFieldConfigs((prev) => ({ ...prev, [path]: config }));
    },
    [],
  );

  // 验证字段
  const validate = useCallback(
    (path: string, config: ValidationConfig): ValidationResult => {
      // 从数据模型获取字段值
      const value = data[path.split("/").filter(Boolean).join(".")];
      
      // 运行验证
      const result = runValidation(config, {
        value,
        dataModel: data,
        customFunctions,
        authState,
      });

      // 更新字段状态
      setFieldStates((prev) => ({
        ...prev,
        [path]: {
          touched: prev[path]?.touched ?? true,
          validated: true,
          result,
        },
      }));

      return result;
    },
    [data, customFunctions, authState],
  );

  // 标记字段为已触摸
  const touch = useCallback((path: string) => {
    setFieldStates((prev) => ({
      ...prev,
      [path]: {
        ...prev[path],
        touched: true,
        validated: prev[path]?.validated ?? false,
        result: prev[path]?.result ?? null,
      },
    }));
  }, []);

  // 清除字段验证
  const clear = useCallback((path: string) => {
    setFieldStates((prev) => {
      const { [path]: _, ...rest } = prev;
      return rest;
    });
  }, []);

  // 验证所有字段
  const validateAll = useCallback(() => {
    let allValid = true;

    // 遍历所有已注册的字段
    for (const [path, config] of Object.entries(fieldConfigs)) {
      const result = validate(path, config);
      if (!result.valid) {
        allValid = false;
      }
    }

    return allValid;
  }, [fieldConfigs, validate]);

  // Context 值，使用 useMemo 优化性能
  const value = useMemo<ValidationContextValue>(
    () => ({
      customFunctions,
      fieldStates,
      validate,
      touch,
      clear,
      validateAll,
      registerField,
    }),
    [
      customFunctions,
      fieldStates,
      validate,
      touch,
      clear,
      validateAll,
      registerField,
    ],
  );

  return (
    <ValidationContext.Provider value={value}>
      {children}
    </ValidationContext.Provider>
  );
}

/**
 * 访问验证 Context 的 Hook
 *
 * 必须在 ValidationProvider 内部使用
 *
 * @returns 验证 Context 值
 *
 * @example
 * ```typescript
 * function MyComponent() {
 *   const { fieldStates, validate, touch, validateAll } = useValidation();
 *
 *   const handleValidateAll = () => {
 *     const allValid = validateAll();
 *     console.log('All valid:', allValid);
 *   };
 *
 *   return <button onClick={handleValidateAll}>Validate All</button>;
 * }
 * ```
 */
export function useValidation(): ValidationContextValue {
  const ctx = useContext(ValidationContext);
  if (!ctx) {
    throw new Error("useValidation must be used within a ValidationProvider");
  }
  return ctx;
}

/**
 * 获取字段验证状态的 Hook
 *
 * 提供简化的字段验证 API
 *
 * @param path - 字段路径
 * @param config - 验证配置（可选）
 * @returns 字段验证状态和操作
 *
 * @example
 * ```typescript
 * function EmailInput() {
 *   const {
 *     state,
 *     validate,
 *     touch,
 *     clear,
 *     errors,
 *     isValid
 *   } = useFieldValidation(
 *     "/email",
 *     {
 *       checks: [
 *         check.required("Email is required"),
 *         check.email("Invalid email address")
 *       ],
 *       validateOn: "blur"
 *     }
 *   );
 *
 *   return (
 *     <div>
 *       <input
 *         type="email"
 *         onBlur={touch}
 *         onChange={validate}
 *       />
 *       {state.touched && !isValid && (
 *         <div className="error">{errors.join(', ')}</div>
 *       )}
 *       <button onClick={clear}>Clear</button>
 *     </div>
 *   );
 * }
 *
 * function Form() {
 *   const { validateAll } = useValidation();
 *
 *   const handleSubmit = () => {
 *     if (validateAll()) {
 *       // 提交表单
 *     }
 *   };
 *
 *   return (
 *     <form onSubmit={handleSubmit}>
 *       <EmailInput />
 *       <button type="submit">Submit</button>
 *     </form>
 *   );
 * }
 * ```
 */
export function useFieldValidation(
  path: string,
  config?: ValidationConfig,
): {
  state: FieldValidationState;
  validate: () => ValidationResult;
  touch: () => void;
  clear: () => void;
  errors: string[];
  isValid: boolean;
} {
  const {
    fieldStates,
    validate: validateField,
    touch: touchField,
    clear: clearField,
    registerField,
  } = useValidation();

  // 组件挂载时注册字段配置
  React.useEffect(() => {
    if (config) {
      registerField(path, config);
    }
  }, [path, config, registerField]);

  // 获取字段状态
  const state = fieldStates[path] ?? {
    touched: false,
    validated: false,
    result: null,
  };

  // 创建验证函数
  const validate = useCallback(
    () => validateField(path, config ?? { checks: [] }),
    [path, config, validateField],
  );

  // 创建触摸函数
  const touch = useCallback(() => touchField(path), [path, touchField]);

  // 创建清除函数
  const clear = useCallback(() => clearField(path), [path, clearField]);

  return {
    state,
    validate,
    touch,
    clear,
    errors: state.result?.errors ?? [],
    isValid: state.result?.valid ?? true,
  };
}
