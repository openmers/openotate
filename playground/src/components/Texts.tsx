import { useState } from "react"
import { Button } from "@/components/ui/button"

const plans = [
  { name: "Small", action: "Pick" },
  { name: "Large", action: "Pick" },
]

export default function Texts() {
  const [clicks, setClicks] = useState(0)
  return (
    <main>
      <Button onClick={() => setClicks(clicks + 1)}>Order now</Button>
      <p>Clicked {clicks} times</p>
      {plans.map((plan) => (
        <section key={plan.name}>
          <h2>{plan.name}</h2>
          <a href="/">{plan.action}</a>
        </section>
      ))}
    </main>
  )
}
