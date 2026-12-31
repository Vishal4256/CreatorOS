import { useCallback, useEffect, useRef, useState } from 'react'
import { extractApiError } from '../../../lib/projectsApi'
import { SECTION_AI_CONFIG } from '../constants/scriptAiActions'
import { fetchAiStatus, requestSectionAiAssist } from '../services/aiStudioApi'

export function useScriptAiAssist({
  projectId,
  activeScriptId,
  editorSessionId,
  draft,
  onApplyText,
}) {
  const scopeKey = `${projectId ?? 'none'}:${editorSessionId ?? 0}`

  const [aiStatus, setAiStatus] = useState({
    loading: true,
    available: false,
    provider: null,
    model: null,
  })

  const [scopedState, setScopedState] = useState({
    scope: scopeKey,
    loadingBySection: {},
    previewsBySection: {},
    errorsBySection: {},
  })

  const activeScopeRef = useRef(scopeKey)
  const inFlightRef = useRef({})
  const draftRef = useRef(draft)

  useEffect(() => {
    activeScopeRef.current = scopeKey
  }, [scopeKey])

  useEffect(() => {
    draftRef.current = draft
  }, [draft])

  useEffect(() => {
    let active = true

    fetchAiStatus()
      .then((status) => {
        if (!active) return
        setAiStatus({
          loading: false,
          available: Boolean(status?.available),
          provider: status?.provider ?? null,
          model: status?.model ?? null,
        })
      })
      .catch(() => {
        if (!active) return
        setAiStatus({
          loading: false,
          available: false,
          provider: null,
          model: null,
        })
      })

    return () => {
      active = false
    }
  }, [])

  const currentLoading =
    scopedState.scope === scopeKey ? scopedState.loadingBySection : {}
  const currentPreviews =
    scopedState.scope === scopeKey ? scopedState.previewsBySection : {}
  const currentErrors =
    scopedState.scope === scopeKey ? scopedState.errorsBySection : {}

  const runAiAction = useCallback(
    async (fieldKey, actionObj) => {
      if (!projectId) return
      const sectionMeta = SECTION_AI_CONFIG[fieldKey]
      if (!sectionMeta || !actionObj) return

      const flightKey = `${scopeKey}:${fieldKey}`
      if (inFlightRef.current[flightKey]) {
        return
      }

      const currentDraft = draftRef.current
      const currentContent = currentDraft[fieldKey] ?? ''

      if (actionObj.requiresContent && !currentContent.trim()) {
        setScopedState((prev) => ({
          scope: scopeKey,
          loadingBySection: prev.scope === scopeKey ? prev.loadingBySection : {},
          previewsBySection: prev.scope === scopeKey ? prev.previewsBySection : {},
          errorsBySection: {
            ...(prev.scope === scopeKey ? prev.errorsBySection : {}),
            [fieldKey]: `Enter text in this section before using ${actionObj.label}.`,
          },
        }))
        return
      }

      const requestScope = scopeKey
      inFlightRef.current[flightKey] = true

      setScopedState((prev) => {
        const sameScope = prev.scope === requestScope
        return {
          scope: requestScope,
          loadingBySection: {
            ...(sameScope ? prev.loadingBySection : {}),
            [fieldKey]: actionObj.value,
          },
          previewsBySection: sameScope ? prev.previewsBySection : {},
          errorsBySection: {
            ...(sameScope ? prev.errorsBySection : {}),
            [fieldKey]: null,
          },
        }
      })

      try {
        const result = await requestSectionAiAssist(projectId, {
          scriptId: activeScriptId ?? null,
          section: sectionMeta.apiSection,
          action: actionObj.value,
          currentContent,
          context: {
            title: currentDraft.title,
            hook: currentDraft.hook,
            introduction: currentDraft.introduction,
            mainContent: currentDraft.mainContent,
            conclusion: currentDraft.conclusion,
            callToAction: currentDraft.callToAction,
          },
        })

        // Ignore late response if user switched scripts or projects while waiting
        if (activeScopeRef.current !== requestScope) {
          return
        }

        setAiStatus((prev) => ({
          ...prev,
          loading: false,
          available: true,
          provider: result.provider ?? prev.provider,
          model: result.model ?? prev.model,
        }))

        setScopedState((prev) => {
          const sameScope = prev.scope === requestScope
          const nextLoading = { ...(sameScope ? prev.loadingBySection : {}) }
          delete nextLoading[fieldKey]

          return {
            scope: requestScope,
            loadingBySection: nextLoading,
            previewsBySection: {
              ...(sameScope ? prev.previewsBySection : {}),
              [fieldKey]: result,
            },
            errorsBySection: {
              ...(sameScope ? prev.errorsBySection : {}),
              [fieldKey]: null,
            },
          }
        })
      } catch (err) {
        if (activeScopeRef.current !== requestScope) {
          return
        }

        if (err?.response?.status === 503) {
          setAiStatus((prev) => ({
            ...prev,
            loading: false,
            available: false,
          }))
        }

        const errorMessage = extractApiError(
          err,
          'AI generation failed. Your manual script content was preserved.',
        )

        setScopedState((prev) => {
          const sameScope = prev.scope === requestScope
          const nextLoading = { ...(sameScope ? prev.loadingBySection : {}) }
          delete nextLoading[fieldKey]

          return {
            scope: requestScope,
            loadingBySection: nextLoading,
            previewsBySection: sameScope ? prev.previewsBySection : {},
            errorsBySection: {
              ...(sameScope ? prev.errorsBySection : {}),
              [fieldKey]: errorMessage,
            },
          }
        })
      } finally {
        delete inFlightRef.current[flightKey]
      }
    },
    [projectId, activeScriptId, scopeKey],
  )

  const acceptPreview = useCallback(
    (fieldKey) => {
      if (scopedState.scope !== scopeKey) return
      const preview = scopedState.previewsBySection[fieldKey]
      if (!preview) return

      onApplyText(fieldKey, preview.generatedText)

      setScopedState((prev) => {
        if (prev.scope !== scopeKey) return prev
        const nextPreviews = { ...prev.previewsBySection }
        const nextErrors = { ...prev.errorsBySection }
        delete nextPreviews[fieldKey]
        delete nextErrors[fieldKey]
        return {
          ...prev,
          previewsBySection: nextPreviews,
          errorsBySection: nextErrors,
        }
      })
    },
    [scopedState, scopeKey, onApplyText],
  )

  const cancelPreview = useCallback(
    (fieldKey) => {
      setScopedState((prev) => {
        if (prev.scope !== scopeKey) return prev
        const nextPreviews = { ...prev.previewsBySection }
        const nextErrors = { ...prev.errorsBySection }
        delete nextPreviews[fieldKey]
        delete nextErrors[fieldKey]
        return {
          ...prev,
          previewsBySection: nextPreviews,
          errorsBySection: nextErrors,
        }
      })
    },
    [scopeKey],
  )

  return {
    aiStatus,
    loadingBySection: currentLoading,
    previewsBySection: currentPreviews,
    errorsBySection: currentErrors,
    runAiAction,
    acceptPreview,
    cancelPreview,
  }
}
