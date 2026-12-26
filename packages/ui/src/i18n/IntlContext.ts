import { createContext, useContext } from "react";
import type { Locale, LocalePreference } from "@zcode/shared";

// 入口控件只依赖上下文，工作区的语言包随 Provider 加载。
/** 简易 intl 工具：根据 id 查找翻译，支持 {key} 占位符替换 */
export interface IntlInstance {
  formatMessage(descriptor: { id: string }, values?: Record<string, string | number>): string;
}

export interface IntlContextValue {
  intl: IntlInstance;
  locale: Locale;
  localePreference: LocalePreference;
  /**
   * 语言是否已确定：有 settingService 时要等持久化设置读完（或用户/其他窗口显式切换）才为 true。
   * 之前 locale 只是占位初值，不能同步给 Main / 用作发往服务端的语言。
   */
  localeResolved: boolean;
  setLocale: (locale: Locale) => void;
  setLocalePreference: (localePreference: LocalePreference) => void;
}

export const IntlContext = createContext<IntlContextValue | null>(null);

/** 获取 intl 上下文 */
export function useZCodeIntl(): IntlContextValue {
  const ctx = useContext(IntlContext);
  if (!ctx) {
    throw new Error("useZCodeIntl 必须在 ZCodeIntlProvider 内使用");
  }
  return ctx;
}
