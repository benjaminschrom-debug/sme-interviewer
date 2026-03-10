'use client'

import { useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import type { TechStack } from '@/lib/types'

type TechStackSelectorProps = {
  onComplete: (stack: TechStack) => void
}

const frontendOptions = [
  { value: 'Next.js 16', label: 'Next.js 16', description: 'React framework with App Router' },
  { value: 'React 19', label: 'React 19', description: 'Latest React with new features' },
  { value: 'Vue 3', label: 'Vue 3', description: 'Progressive JavaScript framework' },
  { value: 'Angular 18', label: 'Angular 18', description: 'TypeScript-based web framework' },
]

const backendOptions = [
  { value: 'Next.js API Routes', label: 'Next.js API Routes', description: 'Built-in API support' },
  { value: 'Node.js + Express', label: 'Node.js + Express', description: 'Flexible backend framework' },
  { value: 'NestJS', label: 'NestJS', description: 'Progressive Node.js framework' },
  { value: 'Fastify', label: 'Fastify', description: 'Fast and low overhead' },
]

const databaseOptions = [
  { value: 'PostgreSQL', label: 'PostgreSQL', description: 'Open source relational database' },
  { value: 'MySQL', label: 'MySQL', description: 'Popular relational database' },
  { value: 'MongoDB', label: 'MongoDB', description: 'NoSQL document database' },
  { value: 'Supabase', label: 'Supabase', description: 'PostgreSQL with built-in features' },
]

const authOptions = [
  { value: 'NextAuth.js', label: 'NextAuth.js', description: 'Authentication for Next.js' },
  { value: 'Auth0', label: 'Auth0', description: 'Enterprise authentication service' },
  { value: 'Clerk', label: 'Clerk', description: 'Complete user management' },
  { value: 'Custom', label: 'Custom', description: 'Build your own solution' },
]

export function TechStackSelector({ onComplete }: TechStackSelectorProps) {
  const [frontend, setFrontend] = useState('Next.js 16')
  const [backend, setBackend] = useState('Next.js API Routes')
  const [database, setDatabase] = useState('PostgreSQL')
  const [auth, setAuth] = useState('NextAuth.js')
  const [isGenerating, setIsGenerating] = useState(false)

  const handleGenerate = async () => {
    setIsGenerating(true)
    
    // Simulate spec generation
    await new Promise(resolve => setTimeout(resolve, 3000))
    
    onComplete({
      frontend,
      backend,
      database,
      other: [auth, 'Redis'],
    })
  }

  if (isGenerating) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-6 p-12">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="h-20 w-20 rounded-full border-4 border-muted" />
            <Loader2 className="absolute inset-0 m-auto h-20 w-20 animate-spin text-primary" />
          </div>
          <div className="text-center">
            <h3 className="text-xl font-semibold">Generating Modern Specifications</h3>
            <p className="text-sm text-muted-foreground mt-2">
              Analyzing legacy code and creating modernized specs based on your tech stack...
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-primary" />
            <span>Analyzing legacy architecture</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-primary" />
            <span>Mapping to modern patterns</span>
          </div>
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Generating specifications...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full items-center justify-center p-12">
      <div className="w-full max-w-4xl">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold">Choose Your Tech Stack</h2>
          <p className="text-muted-foreground mt-2">
            Select the technologies you want to use for your modern rewrite. This will guide the specification generation.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Frontend Framework</CardTitle>
              <CardDescription>Choose your frontend technology</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup value={frontend} onValueChange={setFrontend}>
                <div className="space-y-3">
                  {frontendOptions.map((option) => (
                    <div key={option.value} className="flex items-start space-x-3">
                      <RadioGroupItem value={option.value} id={`frontend-${option.value}`} className="mt-1" />
                      <Label htmlFor={`frontend-${option.value}`} className="flex-1 cursor-pointer">
                        <div className="font-medium">{option.label}</div>
                        <div className="text-sm text-muted-foreground">{option.description}</div>
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Backend Framework</CardTitle>
              <CardDescription>Choose your backend technology</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup value={backend} onValueChange={setBackend}>
                <div className="space-y-3">
                  {backendOptions.map((option) => (
                    <div key={option.value} className="flex items-start space-x-3">
                      <RadioGroupItem value={option.value} id={`backend-${option.value}`} className="mt-1" />
                      <Label htmlFor={`backend-${option.value}`} className="flex-1 cursor-pointer">
                        <div className="font-medium">{option.label}</div>
                        <div className="text-sm text-muted-foreground">{option.description}</div>
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Database</CardTitle>
              <CardDescription>Choose your data storage solution</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup value={database} onValueChange={setDatabase}>
                <div className="space-y-3">
                  {databaseOptions.map((option) => (
                    <div key={option.value} className="flex items-start space-x-3">
                      <RadioGroupItem value={option.value} id={`database-${option.value}`} className="mt-1" />
                      <Label htmlFor={`database-${option.value}`} className="flex-1 cursor-pointer">
                        <div className="font-medium">{option.label}</div>
                        <div className="text-sm text-muted-foreground">{option.description}</div>
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Authentication</CardTitle>
              <CardDescription>Choose your auth solution</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup value={auth} onValueChange={setAuth}>
                <div className="space-y-3">
                  {authOptions.map((option) => (
                    <div key={option.value} className="flex items-start space-x-3">
                      <RadioGroupItem value={option.value} id={`auth-${option.value}`} className="mt-1" />
                      <Label htmlFor={`auth-${option.value}`} className="flex-1 cursor-pointer">
                        <div className="font-medium">{option.label}</div>
                        <div className="text-sm text-muted-foreground">{option.description}</div>
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 flex justify-center">
          <Button onClick={handleGenerate} size="lg" className="w-full max-w-md">
            Generate Modern Specifications
          </Button>
        </div>
      </div>
    </div>
  )
}
