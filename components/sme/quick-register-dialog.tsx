'use client'

import { useState } from 'react'
import { UserPlus, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  smeFormSchema,
  type SMEFormValues,
  expertiseDomainValues,
  expertiseDomainLabels,
  contactChannelValues,
  contactChannelLabels,
} from '@/lib/validations/sme-schema'
import type { SME, ExpertiseDomain } from '@/lib/types'

type QuickRegisterDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onRegister: (values: SMEFormValues) => Promise<SME | null>
  onRegistered: (sme: SME) => void
}

export function QuickRegisterDialog({
  open,
  onOpenChange,
  onRegister,
  onRegistered,
}: QuickRegisterDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm<SMEFormValues>({
    resolver: zodResolver(smeFormSchema),
    defaultValues: {
      name: '',
      email: '',
      role: '',
      expertiseDescription: '',
      expertiseDomains: [],
      preferredChannel: 'email',
    },
  })

  const selectedDomains = watch('expertiseDomains') || []

  const toggleDomain = (domain: ExpertiseDomain) => {
    const current = selectedDomains
    if (current.includes(domain)) {
      setValue(
        'expertiseDomains',
        current.filter((d) => d !== domain),
        { shouldValidate: true }
      )
    } else {
      setValue('expertiseDomains', [...current, domain], {
        shouldValidate: true,
      })
    }
  }

  const onSubmit = async (values: SMEFormValues) => {
    setIsSubmitting(true)
    const sme = await onRegister(values)
    setIsSubmitting(false)

    if (sme) {
      reset()
      onRegistered(sme)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Register as Expert
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex-1 overflow-y-auto space-y-4 min-h-0 pr-1"
        >
          {/* Name + Email */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="qr-name" className="text-xs">
                Name *
              </Label>
              <Input
                id="qr-name"
                placeholder="Your full name"
                className="h-8 text-sm"
                {...register('name')}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label htmlFor="qr-email" className="text-xs">
                Email *
              </Label>
              <Input
                id="qr-email"
                placeholder="you@company.com"
                type="email"
                className="h-8 text-sm"
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>
          </div>

          {/* Role */}
          <div className="space-y-1">
            <Label htmlFor="qr-role" className="text-xs">
              Role *
            </Label>
            <Input
              id="qr-role"
              placeholder="e.g. Senior Backend Engineer"
              className="h-8 text-sm"
              {...register('role')}
            />
            {errors.role && (
              <p className="text-xs text-destructive">{errors.role.message}</p>
            )}
          </div>

          {/* Expertise Description */}
          <div className="space-y-1">
            <Label htmlFor="qr-expertise" className="text-xs">
              What do you know about this system? *
            </Label>
            <Textarea
              id="qr-expertise"
              placeholder="Describe your relevant expertise..."
              className="min-h-[60px] text-sm"
              {...register('expertiseDescription')}
            />
            {errors.expertiseDescription && (
              <p className="text-xs text-destructive">
                {errors.expertiseDescription.message}
              </p>
            )}
          </div>

          {/* Expertise Domains */}
          <div className="space-y-2">
            <Label className="text-xs">Expertise Domains *</Label>
            <div className="grid grid-cols-2 gap-2">
              {expertiseDomainValues.map((domain) => (
                <div key={domain} className="flex items-center gap-2">
                  <Checkbox
                    id={`qr-domain-${domain}`}
                    checked={selectedDomains.includes(domain)}
                    onCheckedChange={() => toggleDomain(domain as ExpertiseDomain)}
                  />
                  <Label
                    htmlFor={`qr-domain-${domain}`}
                    className="text-xs font-normal"
                  >
                    {expertiseDomainLabels[domain]}
                  </Label>
                </div>
              ))}
            </div>
            {errors.expertiseDomains && (
              <p className="text-xs text-destructive">
                {errors.expertiseDomains.message}
              </p>
            )}
          </div>

          {/* Preferred Channel */}
          <div className="space-y-1">
            <Label className="text-xs">Preferred Contact Channel *</Label>
            <Select
              value={watch('preferredChannel')}
              onValueChange={(v) =>
                setValue('preferredChannel', v as SMEFormValues['preferredChannel'], {
                  shouldValidate: true,
                })
              }
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {contactChannelValues.map((ch) => (
                  <SelectItem key={ch} value={ch}>
                    {contactChannelLabels[ch]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="gap-2">
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Registering...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Register & Continue
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
