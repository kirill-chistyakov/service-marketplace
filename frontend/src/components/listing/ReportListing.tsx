import { useMutation } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, FieldError } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { api } from '@/lib/api/client'

const FEW_WORDS = 'Write a few words.'

export function ReportListing({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [fieldError, setFieldError] = useState<string>()

  const send = useMutation({
    mutationFn: async (text: string) => {
      const { response } = await api.POST('/v1/listings/{listingId}/reports', {
        params: { path: { listingId } },
        body: { text },
      })
      return response.status
    },
    onSuccess: (status) => {
      if (status === 201) {
        toast.success('The report is sent.')
        setText('')
        setOpen(false)
      } else {
        setFieldError(FEW_WORDS)
      }
    },
  })

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!text.trim()) return setFieldError(FEW_WORDS)
    send.mutate(text.trim())
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        setFieldError(undefined)
      }}
    >
      <DialogTrigger render={<Button variant="link" className="h-auto p-0 text-muted-foreground" />}>
        Report this listing
      </DialogTrigger>
      <DialogContent>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Report this listing</DialogTitle>
            <DialogDescription>Tell the moderator what happened.</DialogDescription>
          </DialogHeader>
          <Field data-invalid={!!fieldError}>
            <Textarea
              aria-label="Report"
              placeholder="What happened?"
              maxLength={2000}
              value={text}
              aria-invalid={!!fieldError}
              onChange={(event) => {
                setText(event.target.value)
                setFieldError(undefined)
              }}
            />
            <FieldError>{fieldError}</FieldError>
          </Field>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={send.isPending}>
              Send
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
