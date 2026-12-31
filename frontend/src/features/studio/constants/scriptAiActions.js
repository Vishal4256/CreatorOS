export const AI_ACTIONS = {
  GENERATE: {
    value: 'GENERATE',
    label: 'Generate',
    requiresContent: false,
    description: 'Create new content for this section',
  },
  IMPROVE: {
    value: 'IMPROVE',
    label: 'Improve',
    requiresContent: true,
    description: 'Enhance clarity and delivery while preserving meaning',
  },
  REWRITE: {
    value: 'REWRITE',
    label: 'Rewrite',
    requiresContent: true,
    description: 'Produce an alternative angle and phrasing',
  },
  EXPAND: {
    value: 'EXPAND',
    label: 'Expand',
    requiresContent: true,
    description: 'Add useful detail without unnecessary filler',
  },
  SHORTEN: {
    value: 'SHORTEN',
    label: 'Shorten',
    requiresContent: true,
    description: 'Make content tighter while keeping core points',
  },
}

export const SECTION_AI_CONFIG = {
  title: {
    apiSection: 'TITLE',
    actions: [AI_ACTIONS.GENERATE, AI_ACTIONS.IMPROVE, AI_ACTIONS.REWRITE],
  },
  hook: {
    apiSection: 'HOOK',
    actions: [AI_ACTIONS.GENERATE, AI_ACTIONS.IMPROVE, AI_ACTIONS.EXPAND],
  },
  introduction: {
    apiSection: 'INTRODUCTION',
    actions: [AI_ACTIONS.GENERATE, AI_ACTIONS.IMPROVE, AI_ACTIONS.EXPAND],
  },
  mainContent: {
    apiSection: 'MAIN_CONTENT',
    actions: [AI_ACTIONS.GENERATE, AI_ACTIONS.IMPROVE, AI_ACTIONS.SHORTEN],
  },
  conclusion: {
    apiSection: 'CONCLUSION',
    actions: [AI_ACTIONS.GENERATE, AI_ACTIONS.IMPROVE, AI_ACTIONS.REWRITE],
  },
  callToAction: {
    apiSection: 'CALL_TO_ACTION',
    actions: [AI_ACTIONS.GENERATE, AI_ACTIONS.IMPROVE, AI_ACTIONS.REWRITE],
  },
}
