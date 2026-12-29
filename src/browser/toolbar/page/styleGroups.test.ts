import { expect, test } from "vitest"
import { currentOf, restyle, type StyleName, styleGroups } from "./styleGroups.ts"

const token = (name: string) => ({ name, value: "" })
const groups = styleGroups({
  colors: ["ember", "primary", "primary-foreground"].map(token),
  sizes: ["sm", "lg", "2xl"].map(token),
  weights: ["medium", "bold"].map(token),
  radii: ["lg", ""].map(token),
  shadows: ["sm", ""].map(token),
  screens: ["sm", "md"].map(token),
  variables: [],
})
const group = (name: StyleName) => {
  const found = groups.find((one) => one.name === name)
  if (!found) throw new Error(name)
  return found
}

test("knows which style a class sets", () => {
  const nameOf = (className: string) =>
    groups.filter(({ has }) => has(className)).map(({ name }) => name)
  const styles: Record<string, StyleName[]> = {
    "bg-ember/50": ["background"],
    "bg-red-500": ["background"],
    "bg-cover": [],
    "text-primary": ["color"],
    "text-[#fff]": ["color"],
    "text-2xl": ["size"],
    "text-lg/7": ["size"],
    "text-[14px]": ["size"],
    "text-center": ["align"],
    "text-balance": [],
    "border-ember": ["borderColor"],
    "border-2": [],
    "border-b": [],
    "font-bold": ["weight"],
    "font-heading": [],
    "gap-4": ["gap"],
    "gap-x-4": [],
    rounded: ["radius"],
    "rounded-2xl": ["radius"],
    "rounded-t-lg": [],
    shadow: ["shadow"],
    "shadow-ember": [],
    "hover:bg-ember": [],
  }
  for (const [className, names] of Object.entries(styles)) {
    expect([className, nameOf(className)]).toEqual([className, names])
  }
  for (const { options, has } of groups) {
    expect(options.filter(({ className }) => !has(className))).toEqual([])
  }
})

test("changes the class that counts at the width of the window", () => {
  const classes = ["px-4", "md:px-8", "hover:px-1", "flex"]
  const paddingX = group("paddingX")
  const wide = currentOf(paddingX, classes, ["sm", "md"])
  expect(wide).toEqual({ className: "px-8", screen: "md" })
  expect(restyle(paddingX, classes, wide, "px-6")).toEqual({
    remove: ["md:px-8"],
    add: ["md:px-6"],
  })
  const small = currentOf(paddingX, classes, [])
  expect(small).toEqual({ className: "px-4", screen: "" })
  expect(restyle(paddingX, classes, small, null)).toEqual({ remove: ["px-4"], add: [] })
  const none = currentOf(group("gap"), classes, ["sm"])
  expect(restyle(group("gap"), classes, none, "gap-2")).toEqual({ remove: [], add: ["gap-2"] })
})
