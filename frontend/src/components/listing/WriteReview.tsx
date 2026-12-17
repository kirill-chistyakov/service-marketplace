import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, FieldError } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { api } from '@/lib/api/client'
import { listingQuery } from '@/lib/api/queries'

const FEW_WORDS = 'Write a few words.'

export function WriteReview({ listingId, specialistName }: { listingId: string; specialistName: string }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [fieldError, setFieldError] = useState<string>()
  const [forbidden, setForbidden] = useState(false)

  const send = useMutation({
    mutationFn: async (text: string) => {
      const { data, response } = await api.POST('/v1/listings/{listingId}/reviews', {
        params: { path: { listingId } },
        body: { text },
      })
      return { data, status: response.status }
    },
    onSuccess: ({ data, status }) => {
      if (data) {
        // The newest review goes first.
        queryClient.setQueryData(listingQuery(listingId).queryKey, (old) =>
          old ? { ...old, reviews: [data, ...old.reviews] } : old,
        )
        setText('')
        setOpen(false)
      } else if (status === 403) {
        setForbidden(true)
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
    <div className="flex flex-col items-end gap-1">
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          setFieldError(undefined)
          setForbidden(false)
        }}
      >
        <DialogTrigger render={<Button variant="outline" />}>Write a review</DialogTrigger>
        <DialogContent>
          <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Write a review</DialogTitle>
            </DialogHeader>
            <Field data-invalid={!!fieldError}>
              <Textarea
                aria-label="Review"
                placeholder="What was the work like?"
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
      {forbidden && (
        <p role="alert" className="text-sm text-destructive">
          Write to {specialistName} first.
        </p>
      )}
    </div>
  )
}
