import type { ElementCode } from "../../shared/style.ts"
import { type ElementAt, elementAt, textOf } from "./elementAt.ts"
import { readChoices } from "./readChoices.ts"

/** Attributes that are for the code or have a place of their own in the panel. */
const hidden = /^(class|className|class:list|style|key|ref|slot|is:.*|set:.*|client:.*|on[A-Z].*)$/

export const isComponent = (name: string): boolean => /^[A-Z]|\./.test(name)

/** What can be changed on the element at `source`, whose `data-slot` on the page is `slot`. */
export function readElement(
  root: string,
  srcDir: string,
  source: string,
  slot: string | null,
): ElementCode | null {
  const element = elementAt(root, source)
  if (!element) return null
  const component = element.wrapper ?? element
  const { options, defaults } =
    slot && isComponent(component.name) ? readChoices(srcDir, slot) : { options: {}, defaults: {} }
  const read = ({ attributes }: ElementAt) =>
    // An attribute without a value is `true`, so not a text either.
    attributes.map((attribute) => ({ name: attribute.name, value: textOf(attribute) }))
  const props = read(element)
  const written = read(component)
  return {
    source,
    name: component.name,
    props: props.filter(({ name }) => !hidden.test(name) && !Object.hasOwn(options, name)),
    choices: Object.entries(options).map(([name, values]) => {
      const own = written.find((prop) => prop.name === name)
      return { name, options: values, chosen: own ? own.value : (defaults[name] ?? null) }
    }),
  }
}
