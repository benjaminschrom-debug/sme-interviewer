'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  smeFormSchema,
  type SMEFormValues,
  expertiseDomainValues,
  expertiseDomainLabels,
  contactChannelValues,
  contactChannelLabels,
} from '@/lib/validations/sme-schema'
import type { SME } from '@/lib/types'

type SMEFormProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: SMEFormValues) => void
  initialData?: SME | null
  isSubmitting?: boolean
}

export function SMEForm({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  isSubmitting = false,
}: SMEFormProps) {
  const form = useForm<SMEFormValues>({
    resolver: zodResolver(smeFormSchema),
    defaultValues: initialData
      ? {
          name: initialData.name,
          email: initialData.email,
          slackUsername: initialData.slackUsername || '',
          teamsUsername: initialData.teamsUsername || '',
          phone: initialData.phone || '',
          role: initialData.role,
          expertiseDescription: initialData.expertiseDescription,
          expertiseDomains: initialData.expertiseDomains,
          preferredChannel: initialData.preferredChannel,
        }
      : {
          name: '',
          email: '',
          slackUsername: '',
          teamsUsername: '',
          phone: '',
          role: '',
          expertiseDescription: '',
          expertiseDomains: [],
          preferredChannel: 'email',
        },
  })

  const handleSubmit = form.handleSubmit((values) => {
    onSubmit(values)
  })

  const watchedDomains = form.watch('expertiseDomains')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>
            {initialData ? 'Edit Subject Matter Expert' : 'Add Subject Matter Expert'}
          </DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-4">
          <form id="sme-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                placeholder="Full name"
                {...form.register('name')}
              />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                placeholder="email@example.com"
                {...form.register('email')}
              />
              {form.formState.errors.email && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="slackUsername">Slack Username</Label>
                <Input
                  id="slackUsername"
                  placeholder="@username"
                  {...form.register('slackUsername')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="teamsUsername">Teams Username</Label>
                <Input
                  id="teamsUsername"
                  placeholder="user@org.com"
                  {...form.register('teamsUsername')}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                placeholder="+1-555-0100"
                {...form.register('phone')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Role *</Label>
              <Input
                id="role"
                placeholder="e.g., Senior Backend Engineer, Product Manager"
                {...form.register('role')}
              />
              {form.formState.errors.role && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.role.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="expertiseDescription">
                Expertise Description *
              </Label>
              <Textarea
                id="expertiseDescription"
                placeholder="Describe what this person knows about the legacy application..."
                className="min-h-[80px]"
                {...form.register('expertiseDescription')}
              />
              {form.formState.errors.expertiseDescription && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.expertiseDescription.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Expertise Domains *</Label>
              <div className="grid grid-cols-2 gap-2">
                {expertiseDomainValues.map((domain) => (
                  <div key={domain} className="flex items-center gap-2">
                    <Checkbox
                      id={`domain-${domain}`}
                      checked={watchedDomains?.includes(domain)}
                      onCheckedChange={(checked) => {
                        const current = form.getValues('expertiseDomains')
                        if (checked) {
                          form.setValue('expertiseDomains', [...current, domain], {
                            shouldValidate: true,
                          })
                        } else {
                          form.setValue(
                            'expertiseDomains',
                            current.filter((d) => d !== domain),
                            { shouldValidate: true }
                          )
                        }
                      }}
                    />
                    <Label
                      htmlFor={`domain-${domain}`}
                      className="text-sm font-normal"
                    >
                      {expertiseDomainLabels[domain]}
                    </Label>
                  </div>
                ))}
              </div>
              {form.formState.errors.expertiseDomains && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.expertiseDomains.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Preferred Contact Channel *</Label>
              <RadioGroup
                value={form.watch('preferredChannel')}
                onValueChange={(value) =>
                  form.setValue(
                    'preferredChannel',
                    value as SMEFormValues['preferredChannel'],
                    { shouldValidate: true }
                  )
                }
              >
                {contactChannelValues.map((channel) => (
                  <div key={channel} className="flex items-center gap-2">
                    <RadioGroupItem value={channel} id={`channel-${channel}`} />
                    <Label
                      htmlFor={`channel-${channel}`}
                      className="text-sm font-normal"
                    >
                      {contactChannelLabels[channel]}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
              {form.formState.errors.preferredChannel && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.preferredChannel.message}
                </p>
              )}
            </div>
          </form>
        </ScrollArea>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="sme-form" disabled={isSubmitting}>
            {isSubmitting
              ? 'Saving...'
              : initialData
                ? 'Update Expert'
                : 'Add Expert'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
