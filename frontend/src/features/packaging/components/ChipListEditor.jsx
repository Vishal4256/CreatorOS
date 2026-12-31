import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { HASHTAG_PATTERN } from '../hooks/useVideoPackage'

export default function ChipListEditor({
  id,
  label,
  hint,
  items = [],
  maxItems,
  maxLength,
  placeholder,
  isHashtag = false,
  dirty = false,
  onChange,
}) {
  const [inputValue, setInputValue] = useState('')
  const [inputError, setInputError] = useState(null)

  const atCapacity = maxItems != null && items.length >= maxItems

  function tryAddValue(raw) {
    const trimmed = raw.trim()
    if (!trimmed) {
      setInputError('Enter a non-blank value first.')
      return false
    }

    const normalized =
      isHashtag && !trimmed.startsWith('#') ? `#${trimmed}` : trimmed

    if (atCapacity) {
      setInputError(`Maximum of ${maxItems} entries reached.`)
      return false
    }

    if (maxLength != null && normalized.length > maxLength) {
      setInputError(`Must be ${maxLength} characters or fewer.`)
      return false
    }

    if (isHashtag && !HASHTAG_PATTERN.test(normalized)) {
      setInputError(
        'Hashtags must start with # and contain only letters, numbers, underscores, or hyphens.',
      )
      return false
    }

    if (items.includes(normalized)) {
      setInputError('Already in list.')
      return false
    }

    onChange([...items, normalized])
    setInputValue('')
    setInputError(null)
    return true
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' || (!isHashtag && event.key === ',')) {
      event.preventDefault()
      if (inputValue.trim()) {
        tryAddValue(inputValue)
      }
    }
  }

  function handleRemove(indexToRemove) {
    onChange(items.filter((_, index) => index !== indexToRemove))
    setInputError(null)
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label
            htmlFor={id}
            className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            {label}
          </label>
          {dirty && (
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
              Modified
            </span>
          )}
        </div>
        <span className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
          {items.length}
          {maxItems != null ? `/${maxItems}` : ''}
        </span>
      </div>

      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={inputValue}
          disabled={atCapacity}
          maxLength={maxLength}
          onChange={(event) => {
            setInputValue(event.target.value)
            if (inputError) setInputError(null)
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="min-w-0 flex-1 rounded-lg border border-hairline surface-subtle px-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none disabled:opacity-60 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
        />
        <button
          type="button"
          disabled={atCapacity || !inputValue.trim()}
          onClick={() => tryAddValue(inputValue)}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-hairline surface-subtle px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-indigo-500/50 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50 dark:text-zinc-200 dark:hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add</span>
        </button>
      </div>

      {hint && !inputError && (
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{hint}</p>
      )}

      {inputError && (
        <p role="alert" className="text-[11px] text-rose-600 dark:text-rose-400">
          {inputError}
        </p>
      )}

      {items.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {items.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="inline-flex items-center gap-1 rounded-md border border-hairline surface-subtle py-0.5 pr-1 pl-2 text-xs text-zinc-800 dark:text-zinc-200"
            >
              <span>{item}</span>
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove ${item}`}
                className="inline-flex h-4 w-4 items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-200 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="text-[11px] italic text-zinc-400 dark:text-zinc-500">
          None added yet.
        </p>
      )}
    </div>
  )
}
