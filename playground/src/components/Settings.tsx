import { Dialog } from "radix-ui"
import { Button } from "@/components/ui/button"

export default function Settings() {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button>Settings</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          className="fixed top-10 left-10 z-50 bg-white p-6"
          aria-describedby={undefined}
        >
          <Dialog.Title>Your settings</Dialog.Title>
          <Dialog.Close>Close</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
