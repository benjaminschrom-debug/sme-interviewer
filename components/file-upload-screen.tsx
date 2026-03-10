'use client'

import React from "react"

import { useState, useCallback } from 'react'
import { Upload, FileArchive, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type FileUploadScreenProps = {
  onGenerateSpec: () => void
}

export function FileUploadScreen({ onGenerateSpec }: FileUploadScreenProps) {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const files = Array.from(e.dataTransfer.files)
    const zipFile = files.find((file) => file.name.endsWith('.zip'))

    if (zipFile) {
      setUploadedFile(zipFile)
    }
  }, [])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.name.endsWith('.zip')) {
      setUploadedFile(file)
    }
  }, [])

  return (
    <div className="flex h-full items-center justify-center bg-muted/30 p-8">
      <div className="w-full max-w-2xl">
        <div className="mb-8 text-center">
          <h2 className="mb-2 text-3xl font-bold">Analyze Your Legacy Codebase</h2>
          <p className="text-balance text-muted-foreground">
            Upload your codebase as a ZIP file to begin the analysis and generate comprehensive specifications
          </p>
        </div>

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'relative rounded-lg border-2 border-dashed bg-card p-12 transition-colors',
            isDragging && 'border-primary bg-primary/5',
            !uploadedFile && 'hover:border-primary/50 hover:bg-accent/50'
          )}
        >
          {uploadedFile ? (
            <div className="flex flex-col items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <CheckCircle2 className="h-8 w-8 text-primary" />
              </div>
              <div className="text-center">
                <div className="mb-1 flex items-center justify-center gap-2">
                  <FileArchive className="h-5 w-5 text-muted-foreground" />
                  <span className="font-medium">{uploadedFile.name}</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setUploadedFile(null)}
                className="mt-2"
              >
                Remove File
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Upload className="h-8 w-8 text-primary" />
              </div>
              <div className="text-center">
                <p className="mb-1 text-lg font-medium">
                  Drop your ZIP file here
                </p>
                <p className="text-sm text-muted-foreground">
                  or click to browse
                </p>
              </div>
              <input
                type="file"
                accept=".zip"
                onChange={handleFileSelect}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </div>
          )}
        </div>

        <div className="mt-8 flex justify-center">
          <Button
            size="lg"
            disabled={!uploadedFile}
            onClick={onGenerateSpec}
            className="min-w-48"
          >
            Generate Specifications
          </Button>
        </div>

        <div className="mt-8 rounded-lg border bg-card p-6">
          <h3 className="mb-3 text-sm font-semibold">What happens next?</h3>
          <ol className="space-y-2 text-sm text-muted-foreground">
            <li className="flex gap-2">
              <span className="font-medium text-foreground">1.</span>
              <span>We analyze your codebase structure and dependencies</span>
            </li>
            <li className="flex gap-2">
              <span className="font-medium text-foreground">2.</span>
              <span>Generate comprehensive product and technical specifications</span>
            </li>
            <li className="flex gap-2">
              <span className="font-medium text-foreground">3.</span>
              <span>Review specs and provide clarifications to refine the analysis</span>
            </li>
            <li className="flex gap-2">
              <span className="font-medium text-foreground">4.</span>
              <span>Create a modernization plan with your chosen tech stack</span>
            </li>
          </ol>
        </div>
      </div>
    </div>
  )
}
