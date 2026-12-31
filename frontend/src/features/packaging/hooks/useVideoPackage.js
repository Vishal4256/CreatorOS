import { useCallback, useEffect, useState } from 'react'
import { extractApiError } from '../../../lib/projectsApi'
import {
  createProjectPackage,
  fetchProjectPackage,
  updateProjectPackage,
} from '../services/packagingApi'

export const PACKAGE_LIMITS = {
  selectedTitle: 160,
  selectedHook: 10000,
  seoDescription: 5000,
  seoKeywordsMaxItems: 20,
  seoKeywordsMaxLength: 60,
  seoTagsMaxItems: 30,
  seoTagsMaxLength: 60,
  seoHashtagsMaxItems: 10,
  seoHashtagsMaxLength: 40,
  thumbnailConceptName: 160,
  thumbnailOverlayText: 80,
  thumbnailVisualDirection: 4000,
  thumbnailImagePrompt: 4000,
}

export const HASHTAG_PATTERN = /^#[\p{L}\p{N}_-]+$/u

const ALL_EDITABLE_FIELDS = [
  'linkedScriptId',
  'selectedTitle',
  'selectedHook',
  'seoDescription',
  'seoKeywords',
  'seoTags',
  'seoHashtags',
  'thumbnailConceptName',
  'thumbnailOverlayText',
  'thumbnailVisualDirection',
  'thumbnailImagePrompt',
]

export function createEmptyPackageDraft() {
  return {
    linkedScriptId: '',
    selectedTitle: '',
    selectedHook: '',
    seoDescription: '',
    seoKeywords: [],
    seoTags: [],
    seoHashtags: [],
    thumbnailConceptName: '',
    thumbnailOverlayText: '',
    thumbnailVisualDirection: '',
    thumbnailImagePrompt: '',
  }
}

export function toPackageDraft(pkg) {
  if (!pkg || !pkg.exists) {
    return createEmptyPackageDraft()
  }
  return {
    linkedScriptId:
      pkg.linkedScriptId != null ? String(pkg.linkedScriptId) : '',
    selectedTitle: pkg.selectedTitle ?? '',
    selectedHook: pkg.selectedHook ?? '',
    seoDescription: pkg.seoDescription ?? '',
    seoKeywords: Array.isArray(pkg.seoKeywords) ? [...pkg.seoKeywords] : [],
    seoTags: Array.isArray(pkg.seoTags) ? [...pkg.seoTags] : [],
    seoHashtags: Array.isArray(pkg.seoHashtags) ? [...pkg.seoHashtags] : [],
    thumbnailConceptName: pkg.thumbnailConceptName ?? '',
    thumbnailOverlayText: pkg.thumbnailOverlayText ?? '',
    thumbnailVisualDirection: pkg.thumbnailVisualDirection ?? '',
    thumbnailImagePrompt: pkg.thumbnailImagePrompt ?? '',
  }
}

function areStringArraysEqual(a = [], b = []) {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false
  }
  return true
}

function computeDirtyFieldMap(draft, baseline) {
  return {
    linkedScriptId: draft.linkedScriptId !== baseline.linkedScriptId,
    selectedTitle: draft.selectedTitle !== baseline.selectedTitle,
    selectedHook: draft.selectedHook !== baseline.selectedHook,
    seoDescription: draft.seoDescription !== baseline.seoDescription,
    seoKeywords: !areStringArraysEqual(
      draft.seoKeywords,
      baseline.seoKeywords,
    ),
    seoTags: !areStringArraysEqual(draft.seoTags, baseline.seoTags),
    seoHashtags: !areStringArraysEqual(
      draft.seoHashtags,
      baseline.seoHashtags,
    ),
    thumbnailConceptName:
      draft.thumbnailConceptName !== baseline.thumbnailConceptName,
    thumbnailOverlayText:
      draft.thumbnailOverlayText !== baseline.thumbnailOverlayText,
    thumbnailVisualDirection:
      draft.thumbnailVisualDirection !== baseline.thumbnailVisualDirection,
    thumbnailImagePrompt:
      draft.thumbnailImagePrompt !== baseline.thumbnailImagePrompt,
  }
}

function validateFields(draft, targetFields) {
  const fieldSet = new Set(targetFields)

  if (
    fieldSet.has('selectedTitle') &&
    draft.selectedTitle.length > PACKAGE_LIMITS.selectedTitle
  ) {
    return `Selected title must be ${PACKAGE_LIMITS.selectedTitle} characters or fewer.`
  }
  if (
    fieldSet.has('selectedHook') &&
    draft.selectedHook.length > PACKAGE_LIMITS.selectedHook
  ) {
    return `Selected hook must be ${PACKAGE_LIMITS.selectedHook.toLocaleString()} characters or fewer.`
  }
  if (
    fieldSet.has('seoDescription') &&
    draft.seoDescription.length > PACKAGE_LIMITS.seoDescription
  ) {
    return `SEO description must be ${PACKAGE_LIMITS.seoDescription.toLocaleString()} characters or fewer.`
  }
  if (fieldSet.has('seoKeywords')) {
    if (draft.seoKeywords.length > PACKAGE_LIMITS.seoKeywordsMaxItems) {
      return `SEO keywords cannot exceed ${PACKAGE_LIMITS.seoKeywordsMaxItems} entries.`
    }
    const invalid = draft.seoKeywords.find(
      (item) => !item.trim() || item.trim().length > PACKAGE_LIMITS.seoKeywordsMaxLength,
    )
    if (invalid !== undefined) {
      return `Each SEO keyword must be non-blank and ${PACKAGE_LIMITS.seoKeywordsMaxLength} characters or fewer.`
    }
  }
  if (fieldSet.has('seoTags')) {
    if (draft.seoTags.length > PACKAGE_LIMITS.seoTagsMaxItems) {
      return `SEO tags cannot exceed ${PACKAGE_LIMITS.seoTagsMaxItems} entries.`
    }
    const invalid = draft.seoTags.find(
      (item) => !item.trim() || item.trim().length > PACKAGE_LIMITS.seoTagsMaxLength,
    )
    if (invalid !== undefined) {
      return `Each SEO tag must be non-blank and ${PACKAGE_LIMITS.seoTagsMaxLength} characters or fewer.`
    }
  }
  if (fieldSet.has('seoHashtags')) {
    if (draft.seoHashtags.length > PACKAGE_LIMITS.seoHashtagsMaxItems) {
      return `Hashtags cannot exceed ${PACKAGE_LIMITS.seoHashtagsMaxItems} entries.`
    }
    const invalid = draft.seoHashtags.find(
      (item) =>
        !item.trim() ||
        item.trim().length > PACKAGE_LIMITS.seoHashtagsMaxLength ||
        !HASHTAG_PATTERN.test(item.trim()),
    )
    if (invalid !== undefined) {
      return 'Each hashtag must start with #, contain no spaces or punctuation, and be 40 characters or fewer.'
    }
  }
  if (
    fieldSet.has('thumbnailConceptName') &&
    draft.thumbnailConceptName.length > PACKAGE_LIMITS.thumbnailConceptName
  ) {
    return `Thumbnail concept name must be ${PACKAGE_LIMITS.thumbnailConceptName} characters or fewer.`
  }
  if (
    fieldSet.has('thumbnailOverlayText') &&
    draft.thumbnailOverlayText.length > PACKAGE_LIMITS.thumbnailOverlayText
  ) {
    return `Thumbnail overlay text must be ${PACKAGE_LIMITS.thumbnailOverlayText} characters or fewer.`
  }
  if (
    fieldSet.has('thumbnailVisualDirection') &&
    draft.thumbnailVisualDirection.length >
      PACKAGE_LIMITS.thumbnailVisualDirection
  ) {
    return `Thumbnail visual direction must be ${PACKAGE_LIMITS.thumbnailVisualDirection.toLocaleString()} characters or fewer.`
  }
  if (
    fieldSet.has('thumbnailImagePrompt') &&
    draft.thumbnailImagePrompt.length > PACKAGE_LIMITS.thumbnailImagePrompt
  ) {
    return `Thumbnail image prompt must be ${PACKAGE_LIMITS.thumbnailImagePrompt.toLocaleString()} characters or fewer.`
  }

  return null
}

function assignFieldPayload(target, key, value) {
  if (key === 'seoKeywords' || key === 'seoTags' || key === 'seoHashtags') {
    target[key] = value.map((item) => item.trim()).filter(Boolean)
    return
  }
  target[key] = value
}

export function useVideoPackage(projectId) {
  const [pkgState, setPkgState] = useState({
    loadedProjectId: '',
    data: null,
    error: null,
    refreshToken: 0,
  })

  // Draft override is keyed to projectId so switching projects auto-resets cleanly without effects
  const [draftState, setDraftState] = useState({
    projectId: '',
    draft: null,
    initialAuthoring: false,
  })

  const [saveState, setSaveState] = useState({
    projectId: '',
    saving: false,
    status: 'idle', // idle | unsaved | saving | saved | error | conflict
    error: null,
    conflict: null,
    lastSavedMessage: null,
  })

  useEffect(() => {
    if (!projectId) return undefined

    let active = true
    fetchProjectPackage(projectId)
      .then((data) => {
        if (!active) return
        setPkgState((prev) => ({
          ...prev,
          loadedProjectId: String(projectId),
          data,
          error: null,
        }))
      })
      .catch((err) => {
        if (!active) return
        setPkgState((prev) => ({
          ...prev,
          loadedProjectId: String(projectId),
          data: null,
          error: extractApiError(err, 'Unable to load Video Package.'),
        }))
      })

    return () => {
      active = false
    }
  }, [projectId, pkgState.refreshToken])

  const normalizedProjectId = projectId ? String(projectId) : ''
  const loading = Boolean(
    normalizedProjectId && pkgState.loadedProjectId !== normalizedProjectId,
  )
  const savedPackage =
    normalizedProjectId && pkgState.loadedProjectId === normalizedProjectId
      ? pkgState.data
      : null
  const loadError =
    normalizedProjectId && pkgState.loadedProjectId === normalizedProjectId
      ? pkgState.error
      : null

  const baseline = toPackageDraft(savedPackage)
  const isInitialAuthoring =
    draftState.projectId === normalizedProjectId &&
    draftState.initialAuthoring &&
    !savedPackage?.exists

  const draft =
    draftState.projectId === normalizedProjectId && draftState.draft
      ? draftState.draft
      : baseline

  const dirtyFields = computeDirtyFieldMap(draft, baseline)
  const hasDirtyFields = Object.values(dirtyFields).some(Boolean)
  const hasUnsavedChanges = Boolean(
    !loading && savedPackage && hasDirtyFields,
  )

  const currentSaveState =
    saveState.projectId === normalizedProjectId
      ? saveState
      : {
          projectId: normalizedProjectId,
          saving: false,
          status: 'idle',
          error: null,
          conflict: null,
          lastSavedMessage: null,
        }

  const effectiveSaveStatus = (() => {
    if (currentSaveState.saving) return 'saving'
    if (currentSaveState.status === 'conflict') return 'conflict'
    if (currentSaveState.status === 'error') return 'error'
    if (hasUnsavedChanges) return 'unsaved'
    if (currentSaveState.status === 'saved' || savedPackage?.exists) {
      return 'saved'
    }
    return 'idle'
  })()

  const startAuthoringInitialPackage = useCallback(() => {
    if (!normalizedProjectId) return
    setDraftState({
      projectId: normalizedProjectId,
      draft: createEmptyPackageDraft(),
      initialAuthoring: true,
    })
    setSaveState({
      projectId: normalizedProjectId,
      saving: false,
      status: 'idle',
      error: null,
      conflict: null,
      lastSavedMessage: null,
    })
  }, [normalizedProjectId])

  const updateField = useCallback(
    (field, value) => {
      if (!normalizedProjectId) return
      setDraftState((prev) => {
        const base =
          prev.projectId === normalizedProjectId && prev.draft
            ? prev.draft
            : toPackageDraft(savedPackage)
        return {
          projectId: normalizedProjectId,
          draft: { ...base, [field]: value },
          initialAuthoring: prev.projectId === normalizedProjectId
            ? prev.initialAuthoring
            : false,
        }
      })
      setSaveState((prev) => ({
        projectId: normalizedProjectId,
        saving: false,
        status: 'unsaved',
        error: null,
        conflict:
          prev.projectId === normalizedProjectId ? prev.conflict : null,
        lastSavedMessage: null,
      }))
    },
    [normalizedProjectId, savedPackage],
  )

  const discardChanges = useCallback(() => {
    if (!normalizedProjectId) return
    setDraftState({
      projectId: normalizedProjectId,
      draft: toPackageDraft(savedPackage),
      initialAuthoring: false,
    })
    setSaveState({
      projectId: normalizedProjectId,
      saving: false,
      status: savedPackage?.exists ? 'saved' : 'idle',
      error: null,
      conflict: null,
      lastSavedMessage: null,
    })
  }, [normalizedProjectId, savedPackage])

  const reloadPackage = useCallback(
    async ({ discardDraft = false } = {}) => {
      if (!normalizedProjectId) return null
      try {
        const latest = await fetchProjectPackage(normalizedProjectId)
        setPkgState((prev) => ({
          ...prev,
          loadedProjectId: normalizedProjectId,
          data: latest,
          error: null,
        }))

        if (discardDraft) {
          setDraftState({
            projectId: normalizedProjectId,
            draft: toPackageDraft(latest),
            initialAuthoring: false,
          })
          setSaveState({
            projectId: normalizedProjectId,
            saving: false,
            status: latest?.exists ? 'saved' : 'idle',
            error: null,
            conflict: null,
            lastSavedMessage: 'Loaded latest package from server.',
          })
        } else {
          // Preserve draft edits while syncing latest server version
          setSaveState({
            projectId: normalizedProjectId,
            saving: false,
            status: 'unsaved',
            error: null,
            conflict: null,
            lastSavedMessage: latest?.exists
              ? `Synced server version v${latest.version}; your edits remain ready to save.`
              : 'Package is still uncreated on server; your edits remain ready.',
          })
        }
        return latest
      } catch (err) {
        setSaveState({
          projectId: normalizedProjectId,
          saving: false,
          status: 'error',
          error: extractApiError(err, 'Unable to reload latest Video Package.'),
          conflict: null,
          lastSavedMessage: null,
        })
        return null
      }
    },
    [normalizedProjectId],
  )

  const createBlankPackage = useCallback(async () => {
    if (!normalizedProjectId || currentSaveState.saving) return null
    setSaveState({
      projectId: normalizedProjectId,
      saving: true,
      status: 'saving',
      error: null,
      conflict: null,
      lastSavedMessage: null,
    })
    try {
      const created = await createProjectPackage(normalizedProjectId, {})
      setPkgState((prev) => ({
        ...prev,
        loadedProjectId: normalizedProjectId,
        data: created,
        error: null,
      }))
      setDraftState({
        projectId: normalizedProjectId,
        draft: toPackageDraft(created),
        initialAuthoring: false,
      })
      setSaveState({
        projectId: normalizedProjectId,
        saving: false,
        status: 'saved',
        error: null,
        conflict: null,
        lastSavedMessage: `Created Video Package v${created.version}.`,
      })
      return created
    } catch (err) {
      const status = err?.response?.status
      const message = extractApiError(
        err,
        'Unable to create Video Package.',
      )
      setSaveState({
        projectId: normalizedProjectId,
        saving: false,
        status: status === 409 ? 'conflict' : 'error',
        error: status === 409 ? null : message,
        conflict:
          status === 409
            ? {
                message,
                currentVersion: err?.response?.data?.currentVersion ?? null,
                currentUpdatedAt:
                  err?.response?.data?.currentUpdatedAt ?? null,
              }
            : null,
        lastSavedMessage: null,
      })
      return null
    }
  }, [normalizedProjectId, currentSaveState.saving])

  const saveFields = useCallback(
    async (fieldNames = null, { successLabel } = {}) => {
      if (!normalizedProjectId || !savedPackage || currentSaveState.saving) {
        return false
      }

      const targetFields = fieldNames ?? ALL_EDITABLE_FIELDS
      const currentDraft =
        draftState.projectId === normalizedProjectId && draftState.draft
          ? draftState.draft
          : toPackageDraft(savedPackage)
      const currentBaseline = toPackageDraft(savedPackage)
      const currentDirty = computeDirtyFieldMap(currentDraft, currentBaseline)
      const changedKeys = targetFields.filter((key) => currentDirty[key])

      if (savedPackage.exists && changedKeys.length === 0) {
        setSaveState({
          projectId: normalizedProjectId,
          saving: false,
          status: 'saved',
          error: null,
          conflict: null,
          lastSavedMessage: null,
        })
        return true
      }

      const validationError = validateFields(
        currentDraft,
        savedPackage.exists ? changedKeys : targetFields,
      )
      if (validationError) {
        setSaveState({
          projectId: normalizedProjectId,
          saving: false,
          status: 'error',
          error: validationError,
          conflict: null,
          lastSavedMessage: null,
        })
        return false
      }

      setSaveState({
        projectId: normalizedProjectId,
        saving: true,
        status: 'saving',
        error: null,
        conflict: null,
        lastSavedMessage: null,
      })

      try {
        let updatedPkg
        const keysToSyncFromServer = new Set(
          savedPackage.exists ? changedKeys : targetFields,
        )

        if (!savedPackage.exists) {
          const createPayload = {}
          if (currentDraft.linkedScriptId) {
            createPayload.linkedScriptId = Number(currentDraft.linkedScriptId)
          }
          for (const key of ALL_EDITABLE_FIELDS) {
            if (key === 'linkedScriptId') continue
            const val = currentDraft[key]
            if (Array.isArray(val)) {
              if (val.length > 0) assignFieldPayload(createPayload, key, val)
            } else if (val.trim()) {
              assignFieldPayload(createPayload, key, val)
            }
          }
          updatedPkg = await createProjectPackage(
            normalizedProjectId,
            createPayload,
          )
        } else {
          const patchPayload = { version: savedPackage.version }
          for (const key of changedKeys) {
            if (key === 'linkedScriptId') {
              if (currentDraft.linkedScriptId) {
                patchPayload.linkedScriptId = Number(
                  currentDraft.linkedScriptId,
                )
              } else {
                patchPayload.clearLinkedScript = true
              }
            } else {
              assignFieldPayload(patchPayload, key, currentDraft[key])
            }
          }
          updatedPkg = await updateProjectPackage(
            normalizedProjectId,
            patchPayload,
          )
        }

        const serverDraft = toPackageDraft(updatedPkg)
        const nextDraft = { ...serverDraft }
        // Keep unsaved local edits intact for fields not included in this save request
        for (const key of ALL_EDITABLE_FIELDS) {
          if (!keysToSyncFromServer.has(key)) {
            nextDraft[key] = currentDraft[key]
          }
        }

        setPkgState((prev) => ({
          ...prev,
          loadedProjectId: normalizedProjectId,
          data: updatedPkg,
          error: null,
        }))

        setDraftState({
          projectId: normalizedProjectId,
          draft: nextDraft,
          initialAuthoring: false,
        })

        const stillDirty = Object.values(
          computeDirtyFieldMap(nextDraft, serverDraft),
        ).some(Boolean)

        setSaveState({
          projectId: normalizedProjectId,
          saving: false,
          status: stillDirty ? 'unsaved' : 'saved',
          error: null,
          conflict: null,
          lastSavedMessage: successLabel
            ? `${successLabel} saved (v${updatedPkg.version}).`
            : `Saved Video Package v${updatedPkg.version}.`,
        })
        return true
      } catch (err) {
        const status = err?.response?.status
        const message = extractApiError(
          err,
          'Unable to save Video Package changes.',
        )
        setSaveState({
          projectId: normalizedProjectId,
          saving: false,
          status: status === 409 ? 'conflict' : 'error',
          error: status === 409 ? null : message,
          conflict:
            status === 409
              ? {
                  message,
                  currentVersion: err?.response?.data?.currentVersion ?? null,
                  currentUpdatedAt:
                    err?.response?.data?.currentUpdatedAt ?? null,
                }
              : null,
          lastSavedMessage: null,
        })
        return false
      }
    },
    [normalizedProjectId, savedPackage, currentSaveState.saving, draftState],
  )

  return {
    loading,
    savedPackage,
    loadError,
    draft,
    dirtyFields,
    hasUnsavedChanges,
    isInitialAuthoring,
    saving: currentSaveState.saving,
    saveStatus: effectiveSaveStatus,
    saveError: currentSaveState.error,
    conflictInfo: currentSaveState.conflict,
    lastSavedMessage: currentSaveState.lastSavedMessage,
    startAuthoringInitialPackage,
    updateField,
    discardChanges,
    createBlankPackage,
    savePackage: (options) => saveFields(null, options),
    saveFields,
    reloadPackage,
  }
}
