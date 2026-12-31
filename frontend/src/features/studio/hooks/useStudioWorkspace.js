import { useCallback, useEffect, useRef, useState } from 'react'
import {
  extractApiError,
  fetchProjectById,
  updateProject,
} from '../../../lib/projectsApi'
import {
  createProjectScript,
  deleteProjectScript,
  fetchProjectScripts,
  updateProjectScript,
} from '../services/scriptsApi'

const AUTOSAVE_DELAY_MS = 1200

export function createEmptyScriptDraft() {
  return {
    title: '',
    hook: '',
    introduction: '',
    mainContent: '',
    conclusion: '',
    callToAction: '',
  }
}

function toDraft(script) {
  if (!script) return createEmptyScriptDraft()
  return {
    title: script.title ?? '',
    hook: script.hook ?? '',
    introduction: script.introduction ?? '',
    mainContent: script.mainContent ?? '',
    conclusion: script.conclusion ?? '',
    callToAction: script.callToAction ?? '',
  }
}

function areDraftsEqual(a, b) {
  return (
    a.title === b.title &&
    a.hook === b.hook &&
    a.introduction === b.introduction &&
    a.mainContent === b.mainContent &&
    a.conclusion === b.conclusion &&
    a.callToAction === b.callToAction
  )
}

function hasAnyDraftContent(draft) {
  return Object.values(draft).some((value) => value.length > 0)
}

export function useStudioWorkspace(projectId, initialScriptId = null) {
  const initialScriptIdRef = useRef(initialScriptId)
  useEffect(() => {
    initialScriptIdRef.current = initialScriptId
  }, [initialScriptId])

  const [workspace, setWorkspace] = useState({
    loadedProjectId: null,
    project: null,
    projectError: null,
    projectErrorStatus: null,
    scripts: [],
  })

  const [activeScriptId, setActiveScriptId] = useState(null)
  const [isCreatingNew, setIsCreatingNew] = useState(false)
  const [editorSessionId, setEditorSessionId] = useState(0)
  const [draft, setDraft] = useState(createEmptyScriptDraft)
  const [savedSnapshot, setSavedSnapshot] = useState(null)

  const [saveStatus, setSaveStatus] = useState('idle') // idle | unsaved | saving | saved | error | conflict
  const [saveError, setSaveError] = useState(null)
  const [conflictInfo, setConflictInfo] = useState(null)

  const [stageSaving, setStageSaving] = useState(false)
  const [stageError, setStageError] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  // Refs prevent stale closures during debounced or concurrent autosave flights
  const draftRef = useRef(draft)
  const savedSnapshotRef = useRef(savedSnapshot)
  const activeScriptIdRef = useRef(activeScriptId)
  const isCreatingNewRef = useRef(isCreatingNew)
  const inFlightSaveRef = useRef(null)

  useEffect(() => {
    draftRef.current = draft
    savedSnapshotRef.current = savedSnapshot
    activeScriptIdRef.current = activeScriptId
    isCreatingNewRef.current = isCreatingNew
  }, [draft, savedSnapshot, activeScriptId, isCreatingNew])

  const applySelectedScript = useCallback((script) => {
    const nextDraft = toDraft(script)
    draftRef.current = nextDraft
    savedSnapshotRef.current = script
    activeScriptIdRef.current = script.id
    isCreatingNewRef.current = false

    setActiveScriptId(script.id)
    setIsCreatingNew(false)
    setEditorSessionId((n) => n + 1)
    setDraft(nextDraft)
    setSavedSnapshot(script)
    setSaveStatus('saved')
    setSaveError(null)
    setConflictInfo(null)
    setDeleteError(null)
  }, [])

  const applyEmptyEditorState = useCallback((startNewDraft) => {
    const nextDraft = createEmptyScriptDraft()
    draftRef.current = nextDraft
    savedSnapshotRef.current = null
    activeScriptIdRef.current = null
    isCreatingNewRef.current = startNewDraft

    setActiveScriptId(null)
    setIsCreatingNew(startNewDraft)
    setEditorSessionId((n) => n + 1)
    setDraft(nextDraft)
    setSavedSnapshot(null)
    setSaveStatus('idle')
    setSaveError(null)
    setConflictInfo(null)
    setDeleteError(null)
  }, [])

  useEffect(() => {
    if (!projectId) {
      return undefined
    }

    let active = true

    Promise.all([fetchProjectById(projectId), fetchProjectScripts(projectId)])
      .then(([project, scripts]) => {
        if (!active) return
        setWorkspace({
          loadedProjectId: projectId,
          project,
          projectError: null,
          projectErrorStatus: null,
          scripts,
        })
        setStageError(null)
        const requestedId = initialScriptIdRef.current
        const preferred = requestedId
          ? scripts.find((item) => Number(item.id) === Number(requestedId))
          : null
        if (preferred || scripts.length > 0) {
          applySelectedScript(preferred ?? scripts[0])
        } else {
          applyEmptyEditorState(false)
        }
      })
      .catch((err) => {
        if (!active) return
        setWorkspace({
          loadedProjectId: projectId,
          project: null,
          projectError: extractApiError(err, 'Unable to load project workspace.'),
          projectErrorStatus: err?.response?.status ?? null,
          scripts: [],
        })
        applyEmptyEditorState(false)
      })

    return () => {
      active = false
    }
  }, [projectId, applyEmptyEditorState, applySelectedScript])

  const loading = Boolean(projectId && workspace.loadedProjectId !== projectId)
  const isEditingScript = Boolean(activeScriptId || isCreatingNew)

  const isDirty = (() => {
    if (!isEditingScript) return false
    if (isCreatingNew && !activeScriptId) {
      return hasAnyDraftContent(draft)
    }
    if (savedSnapshot) {
      return !areDraftsEqual(draft, toDraft(savedSnapshot))
    }
    return false
  })()

  const hasUnsavedChanges =
    isDirty ||
    saveStatus === 'saving' ||
    saveStatus === 'error' ||
    saveStatus === 'conflict'

  const updateDraftField = useCallback((field, value) => {
    setDraft((prev) => {
      const next = { ...prev, [field]: value }
      draftRef.current = next
      return next
    })
    setSaveError(null)
    setSaveStatus((prev) => (prev === 'conflict' ? 'conflict' : 'unsaved'))
  }, [])

  const saveScript = useCallback(
    async ({ manual = false } = {}) => {
      if (!projectId) return false

      if (inFlightSaveRef.current) {
        return inFlightSaveRef.current
      }

      const currentDraft = draftRef.current
      const currentSnapshot = savedSnapshotRef.current
      const currentScriptId = activeScriptIdRef.current
      const creating = isCreatingNewRef.current && !currentScriptId

      if (!creating && !currentScriptId) {
        return true
      }

      if (!currentDraft.title.trim()) {
        if (manual) {
          setSaveStatus('error')
          setSaveError('Script title is required before saving.')
        }
        return false
      }

      if (!creating && currentSnapshot && areDraftsEqual(currentDraft, toDraft(currentSnapshot))) {
        setSaveStatus('saved')
        setSaveError(null)
        return true
      }

      const sentDraft = { ...currentDraft }
      setSaveStatus('saving')
      setSaveError(null)
      setConflictInfo(null)

      const runSave = async () => {
        try {
          const saved = creating
            ? await createProjectScript(projectId, sentDraft)
            : await updateProjectScript(projectId, currentScriptId, {
                version: currentSnapshot.version,
                ...sentDraft,
              })

          savedSnapshotRef.current = saved
          activeScriptIdRef.current = saved.id
          isCreatingNewRef.current = false

          setSavedSnapshot(saved)
          setActiveScriptId(saved.id)
          setIsCreatingNew(false)
          setWorkspace((prev) => {
            const exists = prev.scripts.some((item) => item.id === saved.id)
            const nextScripts = exists
              ? prev.scripts.map((item) => (item.id === saved.id ? saved : item))
              : [saved, ...prev.scripts]
            return { ...prev, scripts: nextScripts }
          })

          if (areDraftsEqual(draftRef.current, sentDraft)) {
            setSaveStatus('saved')
          } else {
            // User typed more characters while the save request was in flight
            setSaveStatus('unsaved')
          }
          return true
        } catch (err) {
          if (err?.response?.status === 409) {
            setSaveStatus('conflict')
            setSaveError(
              extractApiError(
                err,
                'This script was modified elsewhere. Reload the latest version before saving.',
              ),
            )
            setConflictInfo({
              currentVersion: err.response.data?.currentVersion ?? null,
              currentUpdatedAt: err.response.data?.currentUpdatedAt ?? null,
            })
            return false
          }

          setSaveStatus('error')
          setSaveError(extractApiError(err, 'Failed to save script changes.'))
          return false
        } finally {
          inFlightSaveRef.current = null
        }
      }

      const promise = runSave()
      inFlightSaveRef.current = promise
      return promise
    },
    [projectId],
  )

  useEffect(() => {
    if (!projectId || !isEditingScript || !isDirty) {
      return undefined
    }
    if (saveStatus !== 'unsaved') {
      return undefined
    }
    if (!draft.title.trim()) {
      return undefined
    }

    const timer = window.setTimeout(() => {
      saveScript({ manual: false })
    }, AUTOSAVE_DELAY_MS)

    return () => window.clearTimeout(timer)
  }, [draft, isDirty, isEditingScript, projectId, saveScript, saveStatus])

  const selectScriptById = useCallback(
    (scriptId) => {
      const target = workspace.scripts.find((item) => item.id === scriptId)
      if (target) {
        applySelectedScript(target)
      }
    },
    [workspace.scripts, applySelectedScript],
  )

  const startNewScript = useCallback(() => {
    applyEmptyEditorState(true)
  }, [applyEmptyEditorState])

  const reloadActiveScript = useCallback(async () => {
    if (!projectId || !activeScriptIdRef.current) return false

    try {
      const list = await fetchProjectScripts(projectId)
      const fresh = list.find((item) => item.id === activeScriptIdRef.current)
      setWorkspace((prev) => ({ ...prev, scripts: list }))
      if (fresh) {
        applySelectedScript(fresh)
        return true
      }
      applyEmptyEditorState(false)
      return false
    } catch (err) {
      setSaveStatus('error')
      setSaveError(extractApiError(err, 'Unable to reload latest script.'))
      return false
    }
  }, [projectId, applyEmptyEditorState, applySelectedScript])

  const deleteActiveScript = useCallback(async () => {
    if (!projectId || !activeScriptIdRef.current) {
      applyEmptyEditorState(false)
      return true
    }

    const targetId = activeScriptIdRef.current
    setDeleting(true)
    setDeleteError(null)

    try {
      await deleteProjectScript(projectId, targetId)
      const remaining = workspace.scripts.filter((item) => item.id !== targetId)
      setWorkspace((prev) => ({ ...prev, scripts: remaining }))

      if (remaining.length > 0) {
        applySelectedScript(remaining[0])
      } else {
        applyEmptyEditorState(false)
      }
      return true
    } catch (err) {
      setDeleteError(extractApiError(err, 'Unable to delete script.'))
      return false
    } finally {
      setDeleting(false)
    }
  }, [projectId, workspace.scripts, applyEmptyEditorState, applySelectedScript])

  const changeProjectStage = useCallback(
    async (nextStatus) => {
      if (!projectId || !workspace.project || workspace.project.status === nextStatus) {
        return true
      }

      setStageSaving(true)
      setStageError(null)

      try {
        const updated = await updateProject(projectId, { status: nextStatus })
        setWorkspace((prev) => ({ ...prev, project: updated }))
        return true
      } catch (err) {
        setStageError(extractApiError(err, 'Unable to update production stage.'))
        return false
      } finally {
        setStageSaving(false)
      }
    },
    [projectId, workspace.project],
  )

  return {
    loading,
    project: workspace.loadedProjectId === projectId ? workspace.project : null,
    projectError: workspace.loadedProjectId === projectId ? workspace.projectError : null,
    projectErrorStatus:
      workspace.loadedProjectId === projectId ? workspace.projectErrorStatus : null,
    scripts: workspace.loadedProjectId === projectId ? workspace.scripts : [],
    activeScriptId,
    editorSessionId,
    isCreatingNew,
    isEditingScript,
    draft,
    savedSnapshot,
    isDirty,
    hasUnsavedChanges,
    saveStatus,
    saveError,
    conflictInfo,
    stageSaving,
    stageError,
    deleting,
    deleteError,
    updateDraftField,
    saveScript,
    selectScriptById,
    startNewScript,
    reloadActiveScript,
    deleteActiveScript,
    changeProjectStage,
  }
}
