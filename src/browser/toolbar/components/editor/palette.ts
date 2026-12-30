import {
  AlignLeftIcon,
  AppWindowIcon,
  BellIcon,
  BoxIcon,
  CalendarIcon,
  ChartColumnIcon,
  ChevronDownIcon,
  ChevronsUpDownIcon,
  CircleDotIcon,
  CodeIcon,
  CommandIcon,
  CreditCardIcon,
  EllipsisIcon,
  FileInputIcon,
  FolderClosedIcon,
  GalleryHorizontalIcon,
  GripVerticalIcon,
  IdCardIcon,
  ImageIcon,
  KeyboardIcon,
  KeyRoundIcon,
  LayoutTemplateIcon,
  ListIcon,
  LoaderIcon,
  type LucideIcon,
  MenuIcon,
  MessageCircleIcon,
  MinusIcon,
  MousePointerClickIcon,
  MoveHorizontalIcon,
  NavigationIcon,
  PanelBottomIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PanelTopIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  SquareCheckIcon,
  SquareStackIcon,
  TableIcon,
  TagIcon,
  TextCursorInputIcon,
  ToggleLeftIcon,
  TriangleAlertIcon,
  UserRoundIcon,
} from "lucide-react"
import type { Library } from "../../../../shared/library.ts"
import { matches } from "../../../../shared/setup.ts"

export const groups = [
  "blocks",
  "forms",
  "content",
  "navigation",
  "overlays",
  "feedback",
  "other",
] as const
export type Group = (typeof groups)[number]

const known: Partial<Record<string, [Group, LucideIcon]>> = {
  button: ["forms", MousePointerClickIcon],
  "button-group": ["forms", EllipsisIcon],
  calendar: ["forms", CalendarIcon],
  checkbox: ["forms", SquareCheckIcon],
  combobox: ["forms", SearchIcon],
  date: ["forms", CalendarIcon],
  field: ["forms", FileInputIcon],
  form: ["forms", FileInputIcon],
  input: ["forms", TextCursorInputIcon],
  "input-group": ["forms", TextCursorInputIcon],
  "input-otp": ["forms", KeyRoundIcon],
  label: ["forms", TagIcon],
  "native-select": ["forms", ChevronsUpDownIcon],
  questionnaire: ["forms", ListIcon],
  "radio-group": ["forms", CircleDotIcon],
  select: ["forms", ChevronsUpDownIcon],
  slider: ["forms", SlidersHorizontalIcon],
  switch: ["forms", ToggleLeftIcon],
  textarea: ["forms", AlignLeftIcon],
  toggle: ["forms", ToggleLeftIcon],
  "toggle-group": ["forms", ToggleLeftIcon],
  accordion: ["content", ChevronDownIcon],
  "aspect-ratio": ["content", ImageIcon],
  attachment: ["content", FolderClosedIcon],
  avatar: ["content", UserRoundIcon],
  badge: ["content", TagIcon],
  bubble: ["content", MessageCircleIcon],
  card: ["content", IdCardIcon],
  carousel: ["content", GalleryHorizontalIcon],
  chart: ["content", ChartColumnIcon],
  "code-block": ["content", CodeIcon],
  collapsible: ["content", ChevronDownIcon],
  item: ["content", CreditCardIcon],
  kbd: ["content", KeyboardIcon],
  marquee: ["content", MoveHorizontalIcon],
  message: ["content", MessageCircleIcon],
  resizable: ["content", GripVerticalIcon],
  "scroll-area": ["content", GripVerticalIcon],
  separator: ["content", MinusIcon],
  table: ["content", TableIcon],
  tabs: ["content", SquareStackIcon],
  breadcrumb: ["navigation", NavigationIcon],
  "hamburger-menu": ["navigation", MenuIcon],
  "link-group": ["navigation", ListIcon],
  menubar: ["navigation", PanelTopIcon],
  "navigation-menu": ["navigation", NavigationIcon],
  pagination: ["navigation", EllipsisIcon],
  sidebar: ["navigation", PanelLeftIcon],
  "alert-dialog": ["overlays", TriangleAlertIcon],
  command: ["overlays", CommandIcon],
  "context-menu": ["overlays", MenuIcon],
  dialog: ["overlays", AppWindowIcon],
  drawer: ["overlays", PanelBottomIcon],
  "dropdown-menu": ["overlays", ChevronDownIcon],
  "hover-card": ["overlays", IdCardIcon],
  popover: ["overlays", MessageCircleIcon],
  sheet: ["overlays", PanelRightIcon],
  tooltip: ["overlays", MessageCircleIcon],
  alert: ["feedback", TriangleAlertIcon],
  empty: ["feedback", BoxIcon],
  progress: ["feedback", MinusIcon],
  skeleton: ["feedback", BoxIcon],
  sonner: ["feedback", BellIcon],
  spinner: ["feedback", LoaderIcon],
  toast: ["feedback", BellIcon],
}

/** Whether the site has it, by where the library puts its files. */
export const isInstalled = (library: Library, name: string, files: readonly string[]): boolean => {
  const end =
    library === "shadcn"
      ? new RegExp(`/ui/${name}\\.[jt]sx$`)
      : new RegExp(`/ui/${name}/[^/]+\\.astro$`)
  return files.some((file) => end.test(file))
}

/**
 * The files of the components the site has itself, by name. What a library put in `ui` is not among
 * them; something else in there is.
 */
export const ownComponents = (files: readonly string[]): OwnComponent[] =>
  componentsIn(
    "src/components/**",
    files.filter((file) => {
      const [, part = ""] = /\/ui\/([^/.]+)/.exec(file) ?? []
      return !Object.hasOwn(known, part)
    }),
  )

export type OwnComponent = { name: string; file: string }

/** The files with a component that `pattern` matches, by name. */
export const componentsIn = (pattern: string, files: readonly string[]): OwnComponent[] =>
  files
    .filter(
      (file) =>
        matches(pattern, file) &&
        /\.(astro|[jt]sx)$/.test(file) &&
        !/\.(test|spec|stories)\.\w+$/.test(file),
    )
    .map((file) => ({ name: file.replace(/(\/index)?\.\w+$/, "").replace(/^.*\//, ""), file }))
    .sort((a, b) => a.name.localeCompare(b.name))

export type Item = { name: string; title: string; group: Group; icon: LucideIcon }

/** How a component of a library is shown; one that is new there goes under `other`. */
export function itemOf(name: string): Item {
  const isBlock = /-\d+$/.test(name)
  const [group, icon] =
    known[name] ??
    (isBlock ? (["blocks", LayoutTemplateIcon] as const) : (["other", BoxIcon] as const))
  const words = name.replaceAll("-", " ")
  return { name, title: words.charAt(0).toUpperCase() + words.slice(1), group, icon }
}
