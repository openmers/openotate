import { Button } from "@/components/ui/button"

export default function Layers() {
  return (
    <main>
      <Button>Choose me</Button>
      {["One", "Two"].map((name) => (
        <a key={name} href="/">
          {name}
        </a>
      ))}
    </main>
  )
}
