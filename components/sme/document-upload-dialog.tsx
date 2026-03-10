'use client'

import { useState, useRef } from 'react'
import { Upload, FileText, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import type { ClarificationQuestion, DocumentExtractedAnswer } from '@/lib/types'

type DocumentUploadDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  pendingQuestions: ClarificationQuestion[]
  smeId: string
  onUpload: (params: {
    file: File
    smeId: string
    questionIds: string[]
  }) => Promise<{ id: string } | null>
  onExtract: (documentId: string) => Promise<DocumentExtractedAnswer[] | null>
  onExtractComplete: (documentId: string, extractedAnswers: DocumentExtractedAnswer[]) => void
  singleQuestionMode?: boolean
  preSelectedQuestionIds?: string[]
}

export function DocumentUploadDialog({
  open,
  onOpenChange,
  pendingQuestions,
  smeId,
  onUpload,
  onExtract,
  onExtractComplete,
  singleQuestionMode = false,
  preSelectedQuestionIds,
}: DocumentUploadDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>(
    preSelectedQuestionIds || []
  )
  const [isUploading, setIsUploading] = useState(false)
  const [isExtracting, setIsExtracting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
    }
  }

  const toggleQuestion = (qId: string) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(qId)
        ? prev.filter((id) => id !== qId)
        : [...prev, qId]
    )
  }

  const handleUploadAndExtract = async () => {
    if (!selectedFile || selectedQuestionIds.length === 0) return

    setIsUploading(true)
    const doc = await onUpload({
      file: selectedFile,
      smeId,
      questionIds: selectedQuestionIds,
    })
    setIsUploading(false)

    if (doc) {
      setIsExtracting(true)
      const extracted = await onExtract(doc.id)
      setIsExtracting(false)
      if (extracted && extracted.length > 0) {
        onExtractComplete(doc.id, extracted)
      }
      onOpenChange(false)
    }
  }

  const acceptedTypes = '.txt,.md,.pdf,.docx'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {singleQuestionMode
              ? 'Upload Document as Answer'
              : 'Upload Document for Answer Extraction'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* File input */}
          <div className="space-y-2">
            <Label>Select Document</Label>
            <div
              className="flex cursor-pointer items-center justify-center rounded-md border-2 border-dashed p-6 transition-colors hover:border-primary/50"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={acceptedTypes}
                className="hidden"
                onChange={handleFileChange}
              />
              {selectedFile ? (
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{selectedFile.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(selectedFile.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <Upload className="h-8 w-8" />
                  <p className="text-sm">Click to select a document</p>
                  <p className="text-xs">.txt, .md, .pdf, .docx</p>
                </div>
              )}
            </div>
          </div>

          {/* Question selection (hidden in single-question mode) */}
          {!singleQuestionMode && (
            <div className="space-y-2">
              <Label>
                Select questions this document may answer ({selectedQuestionIds.length}{' '}
                selected)
              </Label>
              <ScrollArea className="max-h-48 rounded-md border p-3">
                <div className="space-y-2">
                  {pendingQuestions.map((q) => (
                    <div key={q.id} className="flex items-start gap-2">
                      <Checkbox
                        id={`doc-q-${q.id}`}
                        checked={selectedQuestionIds.includes(q.id)}
                        onCheckedChange={() => toggleQuestion(q.id)}
                      />
                      <Label
                        htmlFor={`doc-q-${q.id}`}
                        className="text-sm font-normal leading-snug"
                      >
                        {q.questionText}
                      </Label>
                    </div>
                  ))}
                  {pendingQuestions.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      No pending questions available.
                    </p>
                  )}
                </div>
              </ScrollArea>
            </div>
          )}
          {singleQuestionMode && pendingQuestions.length > 0 && (
            <div className="rounded-md bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground mb-1">
                This document will be analyzed to answer:
              </p>
              <p className="text-sm font-medium">
                {pendingQuestions[0].questionText}
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleUploadAndExtract}
            disabled={
              !selectedFile ||
              selectedQuestionIds.length === 0 ||
              isUploading ||
              isExtracting
            }
            className="gap-2"
          >
            {isUploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : isExtracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Extracting answers...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Upload & Extract
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
