import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useProjects } from '../../../hooks/useProjects'
import { extractApiError } from '../../../lib/projectsApi'
import { fetchProjectScripts } from '../../studio/services/scriptsApi'
import {
  applyAgentScriptToStudio,
  cancelAgentRun,
  fetchAgentCatalog,
  fetchAgentRunDetail,
  fetchProjectAgentRuns,
  fetchProjectVideoPackage,
  saveRunDeliverablesToPackage,
  startProjectAgentRun,
  subscribeAgentRunEvents,
} from '../services/agentsApi'

const ACTIVE_STATUSES = new Set(['PENDING', 'RUNNING'])
const POLL_FALLBACK_MS = 2200

export function useAgentWorkspace() {
  const [searchParams, setSearchParams] = useSearchParams()
  const projectParam = searchParams.get('projectId')
  const runParam = searchParams.get('runId')

  const {
    projects,
    loading: projectsLoading,
    error: projectsError,
    reload: reloadProjects,
  } = useProjects('ALL')

  const [catalogState, setCatalogState] = useState({
    loading: true,
    data: null,
    error: null,
  })

  const [userProjectId, setUserProjectId] = useState('')
  const [userRunSelection, setUserRunSelection] = useState({
    projectId: '',
    runId: null,
  })

  const [runsState, setRunsState] = useState({
    loadedProjectId: '',
    runs: [],
    scripts: [],
    error: null,
  })
  const [runsRefreshToken, setRunsRefreshToken] = useState(0)

  const [activeRunState, setActiveRunState] = useState({
    loadedKey: '',
    run: null,
    error: null,
  })

  const [streamState, setStreamState] = useState({
    runKey: '',
    status: 'live',
  })

  const [launching, setLaunching] = useState(false)
  const [launchError, setLaunchError] = useState(null)
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState(null)
  const [promoting, setPromoting] = useState(false)
  const [promoteError, setPromoteError] = useState(null)

  const [packageState, setPackageState] = useState({
    loadedProjectId: '',
    data: null,
    error: null,
  })
  const [packageRefreshToken, setPackageRefreshToken] = useState(0)
  const [savingPackage, setSavingPackage] = useState(false)
  const [packageSaveError, setPackageSaveError] = useState(null)
  const [packageSaveConflict, setPackageSaveConflict] = useState(null)
  const [packageSaveSuccess, setPackageSaveSuccess] = useState(null)

  // Derive active project ID synchronously without cascading effects
  const selectedProjectId = (() => {
    if (projects.length === 0) return ''
    if (
      userProjectId &&
      projects.some((item) => String(item.id) === String(userProjectId))
    ) {
      return String(userProjectId)
    }
    if (
      projectParam &&
      projects.some((item) => String(item.id) === String(projectParam))
    ) {
      return String(projectParam)
    }
    return String(projects[0].id)
  })()

  // Load agent catalog on mount via async promise callbacks
  useEffect(() => {
    let active = true
    fetchAgentCatalog()
      .then((data) => {
        if (!active) return
        setCatalogState({ loading: false, data, error: null })
      })
      .catch((err) => {
        if (!active) return
        setCatalogState({
          loading: false,
          data: null,
          error: extractApiError(err, 'Unable to load AI agent catalog.'),
        })
      })
    return () => {
      active = false
    }
  }, [])

  const reloadCatalog = useCallback(async () => {
    setCatalogState((prev) => ({ ...prev, loading: true, error: null }))
    try {
      const data = await fetchAgentCatalog()
      setCatalogState({ loading: false, data, error: null })
    } catch (err) {
      setCatalogState({
        loading: false,
        data: null,
        error: extractApiError(err, 'Unable to load AI agent catalog.'),
      })
    }
  }, [])

  // Fetch runs & project scripts whenever selected project changes or manual refresh fires
  useEffect(() => {
    if (!selectedProjectId) {
      return undefined
    }

    let active = true
    Promise.all([
      fetchProjectAgentRuns(selectedProjectId),
      fetchProjectScripts(selectedProjectId).catch(() => []),
    ])
      .then(([runsData, scriptsData]) => {
        if (!active) return
        setRunsState({
          loadedProjectId: selectedProjectId,
          runs: runsData,
          scripts: scriptsData,
          error: null,
        })
      })
      .catch((err) => {
        if (!active) return
        setRunsState({
          loadedProjectId: selectedProjectId,
          runs: [],
          scripts: [],
          error: extractApiError(err, 'Unable to load project agent runs.'),
        })
      })

    return () => {
      active = false
    }
  }, [selectedProjectId, runsRefreshToken])

  const runsLoading = Boolean(
    selectedProjectId && runsState.loadedProjectId !== selectedProjectId,
  )
  const runs =
    selectedProjectId && runsState.loadedProjectId === selectedProjectId
      ? runsState.runs
      : []
  const projectScripts =
    selectedProjectId && runsState.loadedProjectId === selectedProjectId
      ? runsState.scripts
      : []
  const runsError =
    selectedProjectId && runsState.loadedProjectId === selectedProjectId
      ? runsState.error
      : null

  // Fetch project VideoPackage state whenever selected project or refresh changes
  useEffect(() => {
    if (!selectedProjectId) {
      return undefined
    }

    let active = true
    fetchProjectVideoPackage(selectedProjectId)
      .then((data) => {
        if (!active) return
        setPackageState({
          loadedProjectId: selectedProjectId,
          data,
          error: null,
        })
      })
      .catch((err) => {
        if (!active) return
        setPackageState({
          loadedProjectId: selectedProjectId,
          data: null,
          error: extractApiError(
            err,
            'Unable to load project Video Package state.',
          ),
        })
      })

    return () => {
      active = false
    }
  }, [selectedProjectId, packageRefreshToken])

  const packageLoading = Boolean(
    selectedProjectId && packageState.loadedProjectId !== selectedProjectId,
  )
  const projectPackage =
    selectedProjectId && packageState.loadedProjectId === selectedProjectId
      ? packageState.data
      : null
  const packageError =
    selectedProjectId && packageState.loadedProjectId === selectedProjectId
      ? packageState.error
      : null

  // Derive activeRunId from explicit selection, URL param, or latest project run
  const activeRunId = (() => {
    if (!selectedProjectId) return null
    if (
      userRunSelection.projectId === selectedProjectId &&
      userRunSelection.runId != null
    ) {
      return userRunSelection.runId
    }
    if (
      projectParam &&
      String(projectParam) === selectedProjectId &&
      runParam
    ) {
      const parsed = Number(runParam)
      if (!Number.isNaN(parsed) && runs.some((r) => Number(r.id) === parsed)) {
        return parsed
      }
    }
    return runs.length > 0 ? runs[0].id : null
  })()

  const activeRunKey =
    selectedProjectId && activeRunId ? `${selectedProjectId}:${activeRunId}` : ''

  const activeScopeRef = useRef({
    projectId: selectedProjectId,
    runId: activeRunId,
    runKey: activeRunKey,
  })
  useEffect(() => {
    activeScopeRef.current = {
      projectId: selectedProjectId,
      runId: activeRunId,
      runKey: activeRunKey,
    }
  }, [selectedProjectId, activeRunId, activeRunKey])

  const updateRunInSummaries = useCallback((projectId, detail) => {
    setRunsState((prev) => {
      if (prev.loadedProjectId !== String(projectId)) return prev
      const exists = prev.runs.some(
        (item) => Number(item.id) === Number(detail.id),
      )
      const nextRuns = exists
        ? prev.runs.map((item) =>
            Number(item.id) === Number(detail.id)
              ? {
                  ...item,
                  status: detail.status,
                  cancelRequested: detail.cancelRequested,
                  appliedScriptId: detail.appliedScriptId,
                  completedAt: detail.completedAt,
                  updatedAt: detail.updatedAt,
                }
              : item,
          )
        : prev.runs
      return { ...prev, runs: nextRuns }
    })
  }, [])

  // Fetch detailed run timeline & deliverables when active run changes
  useEffect(() => {
    if (!activeRunKey || !selectedProjectId || !activeRunId) {
      return undefined
    }

    let active = true
    const keyForFetch = activeRunKey

    fetchAgentRunDetail(selectedProjectId, activeRunId)
      .then((detail) => {
        if (!active) return
        setActiveRunState({
          loadedKey: keyForFetch,
          run: detail,
          error: null,
        })
        updateRunInSummaries(selectedProjectId, detail)
      })
      .catch((err) => {
        if (!active) return
        setActiveRunState({
          loadedKey: keyForFetch,
          run: null,
          error: extractApiError(err, 'Unable to load agent run details.'),
        })
      })

    return () => {
      active = false
    }
  }, [activeRunKey, selectedProjectId, activeRunId, updateRunInSummaries])

  const activeRun =
    activeRunKey && activeRunState.loadedKey === activeRunKey
      ? activeRunState.run
      : null
  const activeRunLoading = Boolean(
    activeRunKey && activeRunState.loadedKey !== activeRunKey,
  )
  const activeRunError =
    activeRunKey && activeRunState.loadedKey === activeRunKey
      ? activeRunState.error
      : null

  const activeRunStatus = activeRun?.status

  // Subscribe to SSE stream while active, with automatic database polling fallback
  useEffect(() => {
    if (
      !activeRunKey ||
      !selectedProjectId ||
      !activeRunId ||
      !activeRunStatus ||
      !ACTIVE_STATUSES.has(activeRunStatus)
    ) {
      return undefined
    }

    let cancelled = false
    const keyForStream = activeRunKey

    function syncDetailFromDb() {
      fetchAgentRunDetail(selectedProjectId, activeRunId)
        .then((detail) => {
          if (cancelled || activeScopeRef.current.runKey !== keyForStream) {
            return
          }
          setActiveRunState({
            loadedKey: keyForStream,
            run: detail,
            error: null,
          })
          updateRunInSummaries(selectedProjectId, detail)
        })
        .catch(() => {
          // Keep current state cleanly and retry on next interval
        })
    }

    const closeStream = subscribeAgentRunEvents(selectedProjectId, activeRunId, {
      onSnapshot: (snapshot) => {
        if (cancelled || activeScopeRef.current.runKey !== keyForStream) {
          return
        }
        setStreamState({
          runKey: keyForStream,
          status: ACTIVE_STATUSES.has(snapshot.status) ? 'live' : 'idle',
        })
        setActiveRunState({
          loadedKey: keyForStream,
          run: snapshot,
          error: null,
        })
        updateRunInSummaries(selectedProjectId, snapshot)
      },
      onError: () => {
        if (cancelled || activeScopeRef.current.runKey !== keyForStream) {
          return
        }
        setStreamState({ runKey: keyForStream, status: 'fallback' })
        syncDetailFromDb()
      },
    })

    const pollTimer = window.setInterval(() => {
      if (!cancelled) {
        syncDetailFromDb()
      }
    }, POLL_FALLBACK_MS)

    return () => {
      cancelled = true
      closeStream()
      window.clearInterval(pollTimer)
    }
  }, [
    activeRunKey,
    selectedProjectId,
    activeRunId,
    activeRunStatus,
    updateRunInSummaries,
  ])

  const streamStatus = (() => {
    if (!activeRunStatus || !ACTIVE_STATUSES.has(activeRunStatus)) {
      return 'idle'
    }
    if (streamState.runKey === activeRunKey) {
      return streamState.status
    }
    return 'live'
  })()

  const selectProject = useCallback(
    (nextProjectId) => {
      const normalized = String(nextProjectId)
      setUserProjectId(normalized)
      setUserRunSelection({ projectId: normalized, runId: null })
      setLaunchError(null)
      setCancelError(null)
      setPromoteError(null)
      setPackageSaveError(null)
      setPackageSaveConflict(null)
      setPackageSaveSuccess(null)
      setSearchParams(normalized ? { projectId: normalized } : {}, {
        replace: true,
      })
    },
    [setSearchParams],
  )

  const selectRun = useCallback(
    (nextRunId) => {
      setUserRunSelection({ projectId: selectedProjectId, runId: nextRunId })
      setCancelError(null)
      setPromoteError(null)
      setPackageSaveError(null)
      setPackageSaveConflict(null)
      setPackageSaveSuccess(null)
      if (selectedProjectId && nextRunId) {
        setSearchParams(
          { projectId: selectedProjectId, runId: String(nextRunId) },
          { replace: true },
        )
      }
    },
    [selectedProjectId, setSearchParams],
  )

  const reloadRuns = useCallback(() => {
    setRunsRefreshToken((n) => n + 1)
    setPackageRefreshToken((n) => n + 1)
  }, [])

  const reloadProjectPackage = useCallback(async () => {
    if (!selectedProjectId) return null
    setPackageSaveConflict(null)
    setPackageSaveError(null)
    try {
      const latest = await fetchProjectVideoPackage(selectedProjectId)
      setPackageState({
        loadedProjectId: selectedProjectId,
        data: latest,
        error: null,
      })
      return latest
    } catch (err) {
      setPackageState({
        loadedProjectId: selectedProjectId,
        data: null,
        error: extractApiError(
          err,
          'Unable to reload project Video Package state.',
        ),
      })
      return null
    }
  }, [selectedProjectId])

  const startRun = useCallback(
    async ({
      workflowMode,
      goal,
      targetScriptId,
      hookTaskMode,
      existingHook,
      preferredStyle,
    }) => {
      if (!selectedProjectId || launching) return null
      setLaunching(true)
      setLaunchError(null)
      setCancelError(null)
      setPromoteError(null)
      try {
        const created = await startProjectAgentRun(selectedProjectId, {
          workflowMode,
          goal,
          targetScriptId: targetScriptId ? Number(targetScriptId) : null,
          ...(hookTaskMode ? { hookTaskMode } : {}),
          ...(existingHook?.trim()
            ? { existingHook: existingHook.trim() }
            : {}),
          ...(preferredStyle?.trim()
            ? { preferredStyle: preferredStyle.trim() }
            : {}),
        })
        const nextKey = `${selectedProjectId}:${created.id}`
        setUserRunSelection({ projectId: selectedProjectId, runId: created.id })
        setActiveRunState({ loadedKey: nextKey, run: created, error: null })
        setSearchParams(
          { projectId: selectedProjectId, runId: String(created.id) },
          { replace: true },
        )
        setRunsRefreshToken((n) => n + 1)
        return created
      } catch (err) {
        setLaunchError(
          extractApiError(err, 'Unable to launch AI agent pipeline.'),
        )
        return null
      } finally {
        setLaunching(false)
      }
    },
    [selectedProjectId, launching, setSearchParams],
  )

  const cancelActiveRun = useCallback(async () => {
    if (!selectedProjectId || !activeRunId || cancelling) return null
    setCancelling(true)
    setCancelError(null)
    try {
      const updated = await cancelAgentRun(selectedProjectId, activeRunId)
      setActiveRunState({ loadedKey: activeRunKey, run: updated, error: null })
      updateRunInSummaries(selectedProjectId, updated)
      return updated
    } catch (err) {
      setCancelError(
        extractApiError(err, 'Unable to cancel active agent run.'),
      )
      return null
    } finally {
      setCancelling(false)
    }
  }, [
    selectedProjectId,
    activeRunId,
    activeRunKey,
    cancelling,
    updateRunInSummaries,
  ])

  const promoteScriptToStudio = useCallback(
    async (titleOverride) => {
      if (!selectedProjectId || !activeRunId || promoting) return null
      setPromoting(true)
      setPromoteError(null)
      try {
        const response = await applyAgentScriptToStudio(
          selectedProjectId,
          activeRunId,
          titleOverride ? { titleOverride } : {},
        )
        setActiveRunState((prev) =>
          prev.loadedKey === activeRunKey && prev.run
            ? {
                ...prev,
                run: { ...prev.run, appliedScriptId: response.script.id },
              }
            : prev,
        )
        setRunsRefreshToken((n) => n + 1)
        return response
      } catch (err) {
        setPromoteError(
          extractApiError(err, 'Unable to create Studio script from run.'),
        )
        return null
      } finally {
        setPromoting(false)
      }
    },
    [selectedProjectId, activeRunId, activeRunKey, promoting],
  )

  const saveDeliverablesToPackage = useCallback(
    async ({
      linkedScriptId,
      useImprovedHook = false,
      hookVariationIndex = null,
      titleOptionIndex = null,
      importSeo = false,
      thumbnailConceptIndex = null,
    }) => {
      if (!selectedProjectId || !activeRunId || savingPackage) return null
      setSavingPackage(true)
      setPackageSaveError(null)
      setPackageSaveConflict(null)
      setPackageSaveSuccess(null)
      try {
        const expectedPackageVersion = projectPackage?.exists
          ? projectPackage.version
          : null
        const updated = await saveRunDeliverablesToPackage(
          selectedProjectId,
          activeRunId,
          {
            expectedPackageVersion,
            linkedScriptId: linkedScriptId ? Number(linkedScriptId) : null,
            useImprovedHook: Boolean(useImprovedHook),
            hookVariationIndex:
              hookVariationIndex !== null && hookVariationIndex !== undefined
                ? Number(hookVariationIndex)
                : null,
            titleOptionIndex:
              titleOptionIndex !== null && titleOptionIndex !== undefined
                ? Number(titleOptionIndex)
                : null,
            importSeo: Boolean(importSeo),
            thumbnailConceptIndex:
              thumbnailConceptIndex !== null &&
              thumbnailConceptIndex !== undefined
                ? Number(thumbnailConceptIndex)
                : null,
          },
        )
        setPackageState({
          loadedProjectId: selectedProjectId,
          data: updated,
          error: null,
        })
        setPackageSaveSuccess({
          runId: activeRunId,
          version: updated.version,
          updatedAt: updated.updatedAt,
          linkedScriptId: updated.linkedScriptId,
          linkedScriptTitle: updated.linkedScriptTitle,
        })
        return updated
      } catch (err) {
        const status = err?.response?.status
        const message = extractApiError(
          err,
          'Unable to save selected deliverables to Video Package.',
        )
        if (status === 409) {
          setPackageSaveConflict({
            message,
            currentVersion: err?.response?.data?.currentVersion ?? null,
            currentUpdatedAt: err?.response?.data?.currentUpdatedAt ?? null,
          })
        } else {
          setPackageSaveError(message)
        }
        return null
      } finally {
        setSavingPackage(false)
      }
    },
    [selectedProjectId, activeRunId, savingPackage, projectPackage],
  )

  return {
    projects,
    projectsLoading,
    projectsError,
    reloadProjects,
    selectedProjectId,
    selectProject,
    projectScripts,
    catalog: catalogState.data,
    catalogLoading: catalogState.loading,
    catalogError: catalogState.error,
    reloadCatalog,
    runs,
    runsLoading,
    runsError,
    reloadRuns,
    activeRunId,
    activeRun,
    activeRunLoading,
    activeRunError,
    selectRun,
    streamStatus,
    launching,
    launchError,
    startRun,
    cancelling,
    cancelError,
    cancelActiveRun,
    promoting,
    promoteError,
    promoteScriptToStudio,
    projectPackage,
    packageLoading,
    packageError,
    reloadProjectPackage,
    savingPackage,
    packageSaveError,
    packageSaveConflict,
    packageSaveSuccess,
    saveDeliverablesToPackage,
  }
}
