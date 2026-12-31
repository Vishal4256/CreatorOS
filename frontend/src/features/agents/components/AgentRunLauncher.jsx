import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Loader2, Play, Plus, SlidersHorizontal } from 'lucide-react'
import EmptyState from '../../../components/EmptyState'
import { formatProjectStatus } from '../../../constants/pipelineStages'

const WORKFLOW_GROUPS = [
  {
    id: 'end-to-end',
    title: 'Full Production & Packaging Suites',
    modes: ['COMPLETE_PACKAGE', 'PACKAGING_SUITE'],
  },
  {
    id: 'core',
    title: 'Core Strategy & Script Writing',
    modes: [
      'FULL_PIPELINE',
      'RESEARCH_ONLY',
      'RESEARCH_AND_IDEA',
      'SCRIPT_FROM_CONTEXT',
    ],
  },
  {
    id: 'specialists',
    title: 'Focused Packaging Specialists',
    modes: [
      'HOOK_OPTIMIZER',
      'TITLE_WORKSHOP',
      'SEO_METADATA',
      'THUMBNAIL_CONCEPTS',
    ],
  },
]

const HOOK_TASK_MODES = [
  {
    value: 'AUTO',
    label: 'Auto Detect',
    hint: 'Improves existing hook if provided/in script, otherwise generates variations.',
  },
  {
    value: 'GENERATE',
    label: 'Generate Fresh',
    hint: 'Creates 3–5 new opening hook variations across distinct styles.',
  },
  {
    value: 'IMPROVE',
    label: 'Improve Existing',
    hint: 'Rewrites and sharpens your current hook plus alternative variations.',
  },
]

const HOOK_STYLE_OPTIONS = [
  { value: '', label: 'Any Balanced Style Mix' },
  { value: 'CONTRARIAN', label: 'Contrarian Challenge' },
  { value: 'CURIOSITY_GAP', label: 'Curiosity Gap' },
  { value: 'PROBLEM_STAKES', label: 'Problem & Stakes' },
  { value: 'STORY_OPENER', label: 'Story Opener' },
  { value: 'RESULT_FIRST', label: 'Result-First Proof' },
]

function groupWorkflows(workflows) {
  const knownModes = new Set(WORKFLOW_GROUPS.flatMap((group) => group.modes))
  const byMode = new Map(workflows.map((wf) => [wf.mode, wf]))
  const grouped = WORKFLOW_GROUPS.map((group) => ({
    ...group,
    items: group.modes.map((mode) => byMode.get(mode)).filter(Boolean),
  })).filter((group) => group.items.length > 0)

  const extras = workflows.filter((wf) => !knownModes.has(wf.mode))
  if (extras.length > 0) {
    grouped.push({
      id: 'other',
      title: 'Additional Workflows',
      items: extras,
    })
  }
  return grouped
}

export default function AgentRunLauncher({
  projects = [],
  projectsLoading = false,
  selectedProjectId,
  onSelectProject,
  projectScripts = [],
  catalog,
  runs = [],
  launching = false,
  launchError = null,
  onLaunch,
}) {
  const workflows = catalog?.workflows ?? []
  const [selectedWorkflowMode, setSelectedWorkflowMode] = useState('')
  const [goal, setGoal] = useState('')
  const [targetScriptId, setTargetScriptId] = useState('')
  const [hookTaskMode, setHookTaskMode] = useState('AUTO')
  const [existingHook, setExistingHook] = useState('')
  const [preferredStyle, setPreferredStyle] = useState('')
  const [clientValidationError, setClientValidationError] = useState(null)

  const workflowMode = (() => {
    if (
      selectedWorkflowMode &&
      workflows.some((wf) => wf.mode === selectedWorkflowMode)
    ) {
      return selectedWorkflowMode
    }
    if (workflows.some((wf) => wf.mode === 'COMPLETE_PACKAGE')) {
      return 'COMPLETE_PACKAGE'
    }
    if (workflows.some((wf) => wf.mode === 'FULL_PIPELINE')) {
      return 'FULL_PIPELINE'
    }
    return workflows[0]?.mode ?? 'FULL_PIPELINE'
  })()

  const activeWorkflowMeta =
    workflows.find((w) => w.mode === workflowMode) ?? workflows[0]

  const groupedWorkflows = groupWorkflows(workflows)

  const requiresScript = workflowMode === 'PACKAGING_SUITE'
  const showHookControls =
    workflowMode === 'HOOK_OPTIMIZER' || workflowMode === 'PACKAGING_SUITE'

  const selectedScript =
    projectScripts.find((script) => String(script.id) === String(targetScriptId)) ??
    null
  const scriptHasHook = Boolean(selectedScript?.hook?.trim())

  const isHookImproveInvalid =
    showHookControls &&
    hookTaskMode === 'IMPROVE' &&
    !existingHook.trim() &&
    !scriptHasHook

  const isScriptRequirementMissing = requiresScript && !targetScriptId

  const isConfigured = Boolean(catalog?.executionAvailable)
  const hasActiveSameWorkflow = runs.some(
    (run) =>
      run.workflowMode === workflowMode &&
      (run.status === 'PENDING' || run.status === 'RUNNING'),
  )

  function handleSelectWorkflow(nextMode) {
    setSelectedWorkflowMode(nextMode)
    setClientValidationError(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!selectedProjectId || launching || !isConfigured) {
      return
    }
    if (!goal.trim()) {
      setClientValidationError('Enter a clear production goal before launching.')
      return
    }
    if (isScriptRequirementMissing) {
      setClientValidationError(
        'Packaging Suite requires selecting an existing saved Studio script as reference context.',
      )
      return
    }
    if (isHookImproveInvalid) {
      setClientValidationError(
        'Hook Task Mode is set to Improve Existing: paste existing hook text or choose a script that already has a Hook.',
      )
      return
    }

    setClientValidationError(null)
    const created = await onLaunch({
      workflowMode,
      goal: goal.trim(),
      targetScriptId: targetScriptId || null,
      hookTaskMode: showHookControls ? hookTaskMode : null,
      existingHook: showHookControls ? existingHook.trim() || null : null,
      preferredStyle: showHookControls ? preferredStyle || null : null,
    })
    if (created) {
      setGoal('')
    }
  }

  const displayedError = clientValidationError || launchError

  return (
    <section
      aria-label="Launch AI Agent Workflow"
      className="surface-card card-elevation rounded-xl border border-hairline p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-100">
            New Agent Orchestration Run
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Choose a project, workflow preset, and production goal across all{' '}
            {workflows.length || 10} orchestrated pipelines.
          </p>
        </div>

        <Link
          to="/projects?create=true"
          className="inline-flex items-center gap-1.5 rounded-lg border border-hairline surface-subtle px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Project</span>
        </Link>
      </div>

      {projectsLoading ? (
        <div className="h-44 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects available yet"
          description="Create a video project first so orchestrated research, ideas, scripts, and video packages persist under a workspace project."
          action={{ label: 'Create First Project', to: '/projects?create=true' }}
        />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {!isConfigured && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-4 py-3 text-xs text-amber-800 dark:text-amber-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Gemini API key is not configured</p>
                <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">
                  Set <code className="font-mono">GEMINI_API_KEY</code> in your Spring Boot
                  server environment before running orchestrated AI agents.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="agent-project-select"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Target Project
              </label>
              <select
                id="agent-project-select"
                value={selectedProjectId}
                onChange={(event) => {
                  setTargetScriptId('')
                  setClientValidationError(null)
                  onSelectProject(event.target.value)
                }}
                className="w-full rounded-lg border border-hairline surface-subtle px-3 py-2 text-xs font-medium text-zinc-900 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100"
              >
                {projects.map((project) => (
                  <option key={project.id} value={String(project.id)}>
                    {project.title} ({project.category} •{' '}
                    {formatProjectStatus(project.status)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="agent-reference-script"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Reference Script{' '}
                  <span
                    className={
                      requiresScript
                        ? 'font-semibold text-amber-600 dark:text-amber-400'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }
                  >
                    {requiresScript
                      ? '(Required for Packaging Suite)'
                      : '(Optional — read-only context)'}
                  </span>
                </label>

                {selectedProjectId && projectScripts.length === 0 && (
                  <Link
                    to={`/studio/${selectedProjectId}`}
                    className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    Open Studio
                  </Link>
                )}
              </div>

              <select
                id="agent-reference-script"
                required={requiresScript}
                value={targetScriptId}
                onChange={(event) => {
                  setTargetScriptId(event.target.value)
                  setClientValidationError(null)
                }}
                className={`w-full rounded-lg border px-3 py-2 text-xs font-medium text-zinc-900 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 ${
                  isScriptRequirementMissing
                    ? 'border-amber-500/60 bg-amber-500/[0.04]'
                    : 'border-hairline surface-subtle'
                }`}
              >
                <option value="">
                  {requiresScript
                    ? 'Select a saved script...'
                    : 'None — generate from project & goal'}
                </option>
                {projectScripts.map((script) => (
                  <option key={script.id} value={String(script.id)}>
                    {script.title}
                  </option>
                ))}
              </select>

              {requiresScript && projectScripts.length === 0 && (
                <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
                  This project has no saved scripts yet. Create a script in AI Video
                  Studio or run Full Core Pipeline first.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Workflow Mode
              </span>
              {activeWorkflowMeta && (
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Sequence:{' '}
                  <strong className="text-zinc-700 dark:text-zinc-200">
                    {['MANAGER', ...activeWorkflowMeta.specialistSequence].join(
                      ' → ',
                    )}
                  </strong>
                </span>
              )}
            </div>

            <div className="space-y-3">
              {groupedWorkflows.map((group) => (
                <div key={group.id}>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {group.title}
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {group.items.map((wf) => {
                      const selected = wf.mode === workflowMode
                      return (
                        <button
                          key={wf.mode}
                          type="button"
                          onClick={() => handleSelectWorkflow(wf.mode)}
                          aria-pressed={selected}
                          className={`rounded-xl border p-3 text-left transition-all focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:outline-none ${
                            selected
                              ? 'border-indigo-500 bg-indigo-500/[0.08] dark:border-indigo-400/70'
                              : 'border-hairline surface-subtle hover:border-zinc-300 dark:hover:border-zinc-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                              {wf.label}
                            </p>
                            <span className="rounded-md border border-hairline px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
                              {wf.specialistSequence.length + 1} steps
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                            {wf.description}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {showHookControls && (
            <div className="rounded-xl border border-hairline surface-subtle p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal
                    className="h-3.5 w-3.5 text-amber-500"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-zinc-950 dark:text-zinc-100">
                    Hook Agent Options
                  </span>
                </div>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {workflowMode === 'HOOK_OPTIMIZER'
                    ? 'Applies directly to standalone Hook Optimizer run'
                    : 'Guides Hook Agent during Packaging Suite'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="hook-task-mode"
                    className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Hook Task Mode
                  </label>
                  <select
                    id="hook-task-mode"
                    value={hookTaskMode}
                    onChange={(event) => {
                      setHookTaskMode(event.target.value)
                      setClientValidationError(null)
                    }}
                    className="w-full rounded-lg border border-hairline surface-card px-3 py-2 text-xs font-medium text-zinc-900 focus:border-indigo-500 focus:outline-none dark:bg-zinc-950 dark:text-zinc-100"
                  >
                    {HOOK_TASK_MODES.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {
                      HOOK_TASK_MODES.find((item) => item.value === hookTaskMode)
                        ?.hint
                    }
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="hook-preferred-style"
                    className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Preferred Hook Style (Optional)
                  </label>
                  <select
                    id="hook-preferred-style"
                    value={preferredStyle}
                    onChange={(event) => setPreferredStyle(event.target.value)}
                    className="w-full rounded-lg border border-hairline surface-card px-3 py-2 text-xs font-medium text-zinc-900 focus:border-indigo-500 focus:outline-none dark:bg-zinc-950 dark:text-zinc-100"
                  >
                    {HOOK_STYLE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {(hookTaskMode === 'IMPROVE' || hookTaskMode === 'AUTO') && (
                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="hook-existing-input"
                      className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      Existing Hook Text{' '}
                      <span
                        className={
                          hookTaskMode === 'IMPROVE' && !scriptHasHook
                            ? 'font-semibold text-amber-600 dark:text-amber-400'
                            : 'text-zinc-500 dark:text-zinc-400'
                        }
                      >
                        {hookTaskMode === 'IMPROVE'
                          ? scriptHasHook
                            ? '(Optional override — reference script already has a hook)'
                            : '(Required unless selected script has a hook)'
                          : '(Optional — leave blank to rely on reference script or generate fresh)'}
                      </span>
                    </label>
                    <span className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                      {existingHook.length}/10000
                    </span>
                  </div>
                  <textarea
                    id="hook-existing-input"
                    rows={2}
                    maxLength={10000}
                    value={existingHook}
                    onChange={(event) => {
                      setExistingHook(event.target.value)
                      setClientValidationError(null)
                    }}
                    placeholder={
                      scriptHasHook
                        ? `Reference script hook found: "${selectedScript.hook.slice(0, 90)}${selectedScript.hook.length > 90 ? '...' : ''}"`
                        : 'Paste the current opening lines you want Hook Agent to sharpen...'
                    }
                    className={`w-full rounded-xl border px-3.5 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 ${
                      isHookImproveInvalid
                        ? 'border-amber-500/60 bg-amber-500/[0.04]'
                        : 'border-hairline surface-card'
                    }`}
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="agent-goal-input"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Creator Production Goal
            </label>
            <textarea
              id="agent-goal-input"
              rows={3}
              maxLength={2000}
              required
              value={goal}
              onChange={(event) => {
                setGoal(event.target.value)
                setClientValidationError(null)
              }}
              placeholder="e.g., Target intermediate Java backend engineers, highlight database connection pool bottlenecks, and keep the tone clear and practical..."
              className="w-full rounded-xl border border-hairline surface-subtle px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
            <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>
                Agents sequence:{' '}
                {activeWorkflowMeta
                  ? ['MANAGER', ...activeWorkflowMeta.specialistSequence].join(
                      ' -> ',
                    )
                  : 'MANAGER'}
              </span>
              <span className="tabular-nums">{goal.length}/2000</span>
            </div>
          </div>

          {displayedError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/[0.06] px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
            >
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{displayedError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Runs persist in H2. Generated scripts and Video Package selections stay
              in preview until you explicitly approve and save them.
            </p>
            <button
              type="submit"
              disabled={
                !isConfigured ||
                launching ||
                !goal.trim() ||
                !selectedProjectId ||
                hasActiveSameWorkflow ||
                isScriptRequirementMissing ||
                isHookImproveInvalid
              }
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {launching ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {launching
                  ? 'Scheduling Run...'
                  : hasActiveSameWorkflow
                    ? 'Workflow Already Running'
                    : 'Launch AI Agents'}
              </span>
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
