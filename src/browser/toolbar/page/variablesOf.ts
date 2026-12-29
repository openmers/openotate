/**
 * The CSS variables in the rules for the classes of the element, with the values they have there. Only the
 * browser knows these: a shadcn theme sets them in `:root` and again in `.dark`.
 */
export function variablesOf(element: Element): Record<string, string> {
  const style = getComputedStyle(element)
  const selectors = [...element.classList].map((name) => `.${CSS.escape(name)}`)
  const variables: Record<string, string> = {}
  for (const sheet of document.styleSheets) {
    for (const rule of rulesFor(selectors, sheet)) {
      for (const [, name = ""] of rule.cssText.matchAll(/var\((--[\w-]+)/g)) {
        const value = style.getPropertyValue(name).trim()
        // Tailwind's own `--tw-` variables are not names to use in code.
        if (value && !name.startsWith("--tw-")) variables[name] = value
      }
    }
  }
  return variables
}

/** The style rules that name a class, also those for a state the element is not in, like `:hover`. */
function* rulesFor(selectors: string[], parent: CSSStyleSheet | CSSRule): Generator<CSSRule> {
  if (parent instanceof CSSStyleRule) {
    if (selectors.some((selector) => parent.selectorText.includes(selector))) yield parent
    return
  }
  for (const rule of rulesIn(parent)) yield* rulesFor(selectors, rule)
}

function rulesIn(parent: CSSStyleSheet | CSSRule): Iterable<CSSRule> {
  try {
    return "cssRules" in parent ? (parent.cssRules as CSSRuleList) : []
  } catch {
    // A style sheet of another site does not show its rules.
    return []
  }
}
