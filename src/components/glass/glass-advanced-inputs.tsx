import * as React from 'react'
import {
  AlertCircle,
  Check,
  ChevronsUpDown,
  Copy,
  Eye,
  EyeOff,
  File as FileIcon,
  Search,
  Upload,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { GlassButton } from './glass-surfaces'
import { GlassPopover, GlassPopoverContent, GlassPopoverTrigger } from './glass-overlays'

export interface ComboboxOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
}

export interface GlassComboboxProps {
  options: ComboboxOption[]
  value?: string
  onValueChange: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyLabel?: string
  clearable?: boolean
  disabled?: boolean
  className?: string
  id?: string
}

export function GlassCombobox({
  options,
  value,
  onValueChange,
  placeholder = 'Pilih opsi...',
  searchPlaceholder = 'Cari opsi...',
  emptyLabel = 'Tidak ada opsi cocok',
  clearable = false,
  disabled = false,
  className,
  id,
}: GlassComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState('')
  const [highlighted, setHighlighted] = React.useState(0)

  const selected = options.find((opt) => opt.value === value)

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q) ||
        opt.description?.toLowerCase().includes(q),
    )
  }, [options, query])

  React.useEffect(() => {
    if (!open) {
      setQuery('')
      setHighlighted(0)
    }
  }, [open])

  React.useEffect(() => {
    setHighlighted(0)
  }, [query])

  const selectOption = (opt: ComboboxOption) => {
    if (opt.disabled) return
    onValueChange(opt.value)
    setOpen(false)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (filtered.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlighted((prev) => (prev + 1) % filtered.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlighted((prev) => (prev - 1 + filtered.length) % filtered.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const target = filtered[highlighted]
      if (target) selectOption(target)
    }
  }

  return (
    <GlassPopover open={open} onOpenChange={setOpen}>
      <GlassPopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            'glass-input flex h-9.5 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer',
            className,
          )}
        >
          <span
            className={cn(
              'truncate',
              selected ? 'text-[var(--foreground)]' : 'text-[var(--subtle-foreground)]',
            )}
          >
            {selected ? selected.label : placeholder}
          </span>
          <span className="flex shrink-0 items-center gap-1">
            {clearable && selected && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Hapus pilihan"
                onClick={(e) => {
                  e.stopPropagation()
                  onValueChange('')
                }}
                className="rounded p-0.5 text-[var(--muted-foreground)] hover:bg-[var(--surface-hover)] hover:text-[var(--foreground)]"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            )}
            <ChevronsUpDown className="h-4 w-4 text-[var(--muted-foreground)]" />
          </span>
        </button>
      </GlassPopoverTrigger>

      <GlassPopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-[220px] p-1.5"
      >
        <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-2.5 pb-2 pt-1">
          <Search className="h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full bg-transparent text-xs text-[var(--foreground)] placeholder:text-[var(--subtle-foreground)] focus:outline-none"
          />
        </div>

        <div className="mt-1 max-h-60 space-y-0.5 overflow-y-auto" role="listbox">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-[var(--muted-foreground)]">
              {emptyLabel}
            </p>
          ) : (
            filtered.map((opt, idx) => {
              const isSelected = opt.value === value
              const isHighlighted = idx === highlighted
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onMouseEnter={() => setHighlighted(idx)}
                  onClick={() => selectOption(opt)}
                  className={cn(
                    'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-45',
                    isHighlighted
                      ? 'bg-[var(--surface-hover)] text-[var(--foreground)]'
                      : 'text-[var(--foreground)] hover:bg-[var(--surface-hover)]',
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{opt.label}</span>
                    {opt.description ? (
                      <span className="block truncate text-[11px] text-[var(--muted-foreground)]">
                        {opt.description}
                      </span>
                    ) : null}
                  </span>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-[var(--primary)]" />}
                </button>
              )
            })
          )}
        </div>
      </GlassPopoverContent>
    </GlassPopover>
  )
}

export interface GlassCopyFieldProps {
  value: string
  label?: string
  secret?: boolean
  copyMessage?: string
  className?: string
}

export function GlassCopyField({
  value,
  label,
  secret = false,
  copyMessage = 'Disalin ke clipboard',
  className,
}: GlassCopyFieldProps) {
  const [revealed, setRevealed] = React.useState(!secret)
  const [copied, setCopied] = React.useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      toast.success(copyMessage)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error('Gagal menyalin ke clipboard')
    }
  }

  const displayValue = revealed ? value : '•'.repeat(Math.min(Math.max(value.length, 12), 28))

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-2.5',
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        {label ? (
          <p className="mb-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">{label}</p>
        ) : null}
        <p className="truncate font-mono text-xs font-medium text-[var(--foreground)] select-all">
          {displayValue}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {secret && (
          <GlassButton
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={revealed ? 'Sembunyikan nilai' : 'Tampilkan nilai'}
            onClick={() => setRevealed((v) => !v)}
          >
            {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </GlassButton>
        )}
        <GlassButton
          type="button"
          variant="glass"
          size="icon-sm"
          aria-label="Salin nilai"
          onClick={handleCopy}
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-[var(--success)]" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </GlassButton>
      </div>
    </div>
  )
}

export interface GlassFileDropzoneProps {
  files: File[]
  onFilesChange: (files: File[]) => void
  accept?: string
  multiple?: boolean
  maxSizeMb?: number
  title?: string
  description?: string
  className?: string
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function GlassFileDropzone({
  files,
  onFilesChange,
  accept,
  multiple = true,
  maxSizeMb = 10,
  title = 'Tarik file ke sini atau klik untuk unggah',
  description = 'Mendukung PNG, JPG, PDF, atau CSV',
  className,
}: GlassFileDropzoneProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = React.useState(false)

  const acceptFiles = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return
    const maxBytes = maxSizeMb * 1024 * 1024
    const valid: File[] = []

    Array.from(incoming).forEach((file) => {
      if (file.size > maxBytes) {
        toast.error(`"${file.name}" melebihi batas ${maxSizeMb} MB.`)
        return
      }
      valid.push(file)
    })

    if (valid.length === 0) return
    onFilesChange(multiple ? [...files, ...valid] : [valid[0]])
  }

  return (
    <div className={cn('space-y-3', className)}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          acceptFiles(e.dataTransfer.files)
        }}
        className={cn(
          'flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all cursor-pointer',
          dragging
            ? 'border-[var(--primary)] bg-[color-mix(in_srgb,var(--primary)_10%,transparent)]'
            : 'border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:border-[var(--primary)] hover:bg-[var(--surface-hover)]',
        )}
      >
        <div className="glass-medallion flex h-11 w-11 items-center justify-center rounded-full text-[var(--primary)]">
          <Upload className="h-5 w-5" />
        </div>
        <p className="mt-3 text-sm font-semibold text-[var(--foreground)]">{title}</p>
        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
          {description} · Maks {maxSizeMb} MB
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            acceptFiles(e.target.files)
            e.target.value = ''
          }}
          className="sr-only"
        />
      </div>

      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <FileIcon className="h-4 w-4 shrink-0 text-[var(--primary)]" />
                <span className="truncate font-medium text-[var(--foreground)]">{file.name}</span>
                <span className="shrink-0 font-mono text-[11px] text-[var(--muted-foreground)] tabular-nums">
                  {formatFileSize(file.size)}
                </span>
              </span>
              <GlassButton
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Hapus ${file.name}`}
                onClick={() => onFilesChange(files.filter((_, i) => i !== idx))}
              >
                <X className="h-3.5 w-3.5" />
              </GlassButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export type StepStatus = 'completed' | 'current' | 'upcoming' | 'error'

export interface StepItem {
  id: string
  title: string
  description?: string
  status: StepStatus
}

export interface GlassStepperProps {
  steps: StepItem[]
  orientation?: 'horizontal' | 'vertical'
  onStepClick?: (step: StepItem, index: number) => void
  className?: string
}

export function GlassStepper({
  steps,
  orientation = 'horizontal',
  onStepClick,
  className,
}: GlassStepperProps) {
  const isHorizontal = orientation === 'horizontal'

  return (
    <ol
      className={cn(
        isHorizontal ? 'grid gap-3 sm:grid-cols-2 lg:grid-cols-4' : 'space-y-3',
        className,
      )}
    >
      {steps.map((step, index) => {
        const clickable = Boolean(onStepClick)
        return (
          <li
            key={step.id}
            onClick={clickable ? () => onStepClick?.(step, index) : undefined}
            className={cn(
              'relative flex items-start gap-3 rounded-2xl border p-3.5 transition-colors',
              step.status === 'current'
                ? 'border-[var(--primary)] bg-[color-mix(in_srgb,var(--primary)_8%,var(--surface-subtle))]'
                : step.status === 'error'
                  ? 'border-[var(--destructive-border)] bg-[var(--destructive-surface)]'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)]',
              clickable && 'cursor-pointer hover:border-[var(--border-strong)]',
            )}
          >
            <div
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold tabular-nums',
                step.status === 'completed' && 'bg-[var(--success)] text-white',
                step.status === 'current' && 'bg-[var(--primary)] text-white shadow-sm',
                step.status === 'error' && 'bg-[var(--destructive)] text-white',
                step.status === 'upcoming' &&
                  'border border-[var(--border-strong)] bg-[var(--surface-solid)] text-[var(--muted-foreground)]',
              )}
              aria-hidden="true"
            >
              {step.status === 'completed' ? (
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              ) : step.status === 'error' ? (
                <AlertCircle className="h-3.5 w-3.5" />
              ) : (
                index + 1
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                {step.title}
              </p>
              {step.description ? (
                <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{step.description}</p>
              ) : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
