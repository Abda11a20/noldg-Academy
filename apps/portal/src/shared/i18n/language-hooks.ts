type SupportedLanguage = "ar" | "en";
type BeforeLanguageChangeHook = (language: SupportedLanguage) => Promise<void>;

const beforeLanguageChangeHooks = new Set<BeforeLanguageChangeHook>();

/** Registers an async hook (such as deferred route namespace loading) invoked before switching languages. */
export function registerBeforeLanguageChange(hook: BeforeLanguageChangeHook): void {
  beforeLanguageChangeHooks.add(hook);
}

/** Runs all registered pre-language-change hooks for the target language. */
export async function runBeforeLanguageChange(language: SupportedLanguage): Promise<void> {
  await Promise.all([...beforeLanguageChangeHooks].map((hook) => hook(language)));
}
