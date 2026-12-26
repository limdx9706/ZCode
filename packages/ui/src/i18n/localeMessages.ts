import { use } from "react";
import type { Locale } from "@zcode/shared";
import { logger } from "@/logger.js";
import zhCN from "./locales/zh-CN.js";

type Messages = Record<string, string>;
type ExtraLocale = Exclude<Locale, "zh-CN">;
const imports = {
  "en-US": () => import("./locales/en-US.js"),
  "ja-JP": () => import("./locales/ja-JP.js"),
  "ru-RU": () => import("./locales/ru-RU.js"),
  "ko-KR": () => import("./locales/ko-KR.js"),
};
const catalogs: Partial<Record<Locale, Messages>> = { "zh-CN": zhCN };
const requests = new Map<ExtraLocale, Promise<Messages>>();

// 错误边界同步使用已加载的翻译，启动时默认中文。
export function availableMessages(locale: Locale): Messages {
  return catalogs[locale] ?? catalogs["en-US"] ?? zhCN;
}

async function readCatalog(locale: ExtraLocale) {
  try {
    return (await imports[locale]()).default;
  } catch (error) {
    logger.warn("[i18n] Language pack unavailable", locale, error);
  }
}

// 日、俄、韩与其英文缺词表并行下载。React 重试渲染时复用同一个 Promise。
async function loadCatalog(locale: ExtraLocale) {
  const [english, translated] = await Promise.all([
    readCatalog("en-US"),
    locale === "en-US" ? undefined : readCatalog(locale),
  ]);
  const base = english ?? zhCN;
  catalogs["en-US"] = base;
  const messages = translated ? { ...base, ...translated } : base;
  catalogs[locale] = messages;
  return messages;
}

export function useLocaleMessages(locale: Locale): Messages {
  if (locale === "zh-CN") return zhCN;
  let request = requests.get(locale);
  if (!request) {
    request = loadCatalog(locale);
    requests.set(locale, request);
  }
  return use(request);
}
