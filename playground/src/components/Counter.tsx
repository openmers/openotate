import { useState } from "react"
import { Button } from "@/components/ui/button"
export default function Counter({ label }: { label: string }) {
  const [n, setN] = useState(0)
  return (
    <div className="flex gap-2" id={label}>
      <Button variant="outline" onClick={() => setN(n + 1)}>
        {label} {n}
      </Button>
    </div>
  )
}
