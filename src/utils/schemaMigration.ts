/**
 * Schema v2: page conditions & validation sets
 *
 * Migration and normalization utilities for backwards-compatible
 * data evolution. Converts legacy fields to the new model without
 * losing data.
 */

import type { Element, ValidationSet } from '../types/domain'

type PageElement = Element

export const CURRENT_SCHEMA_VERSION = 4

export interface ProjectData {
  schemaVersion?: number
  testPaths?: any[]
  nodeTemplates?: any[]
  validationSets?: ValidationSet[]
  testPathGroups?: any[]
}

/**
 * Normalize a single PageElement: convert legacy conditionalScenarios
 * to requiredWhen[] if not already present. Does not remove legacy fields.
 */
export function normalizeElement(element: PageElement): PageElement {
  const normalized = { ...element }

  // Migrate: requirementType 'conditional' + conditionalScenarios → requiredWhen
  if (
    normalized.requirementType === 'conditional' &&
    normalized.conditionalScenarios &&
    normalized.conditionalScenarios.length > 0 &&
    (!normalized.requiredWhen || normalized.requiredWhen.length === 0)
  ) {
    normalized.requiredWhen = normalized.conditionalScenarios.map(cs => ({
      id: `cond_${cs.id}`,
      expression: cs.condition,
      description: cs.reason,
    }))
  }

  // Migrate: requirementType 'required' + validation.required → sync
  if (normalized.requirementType === 'required' && normalized.validation) {
    normalized.validation = { ...normalized.validation, required: true }
  }

  // Normalize scenario types: default 'process' for errors, 'outcome' for successes
  if (normalized.errorScenarios) {
    normalized.errorScenarios = normalized.errorScenarios.map(es => ({
      ...es,
      type: es.type || 'process',
    }))
  }
  if (normalized.successScenarios) {
    normalized.successScenarios = normalized.successScenarios.map(ss => ({
      ...ss,
      type: ss.type || 'outcome',
    }))
  }

  // Ensure arrays exist as empty if undefined (for cleaner UI handling)
  if (!normalized.requiredWhen) normalized.requiredWhen = []
  if (!normalized.visibleWhen) normalized.visibleWhen = []
  if (!normalized.enabledWhen) normalized.enabledWhen = []

  return normalized
}

/**
 * Normalize all elements in a template or page node.
 */
export function normalizeElements(elements: PageElement[]): PageElement[] {
  return elements.map(normalizeElement)
}

/**
 * Run full migration on stored project data.
 * Returns migrated data + whether anything changed.
 */
export function migrateProjectData(data: ProjectData): { data: ProjectData; migrated: boolean } {
  const version = data.schemaVersion || 1
  let migrated = false

  if (version < 2) {
    migrated = true

    // Migrate nodeTemplates
    if (data.nodeTemplates) {
      data.nodeTemplates = data.nodeTemplates.map((template: any) => {
        if (template.elements && Array.isArray(template.elements)) {
          return {
            ...template,
            elements: normalizeElements(template.elements),
          }
        }
        return template
      })
    }

    // Ensure validationSets exists
    if (!data.validationSets) {
      data.validationSets = []
    }
  }

  if (version < 3) {
    migrated = true

    // v3: Initialize testPathGroups if missing
    if (!data.testPathGroups) {
      data.testPathGroups = []
    }
  }

  if (version < 4) {
    migrated = true
    const now = new Date().toISOString()

    // v4: Voeg updatedAt toe aan bestaande flows
    if (data.testPaths) {
      data.testPaths = data.testPaths.map((flow: any) => {
        if (!flow.updatedAt) {
          return { ...flow, updatedAt: flow.createdAt ? new Date(flow.createdAt).toISOString() : now }
        }
        return flow
      })
    }

    // v4: Voeg updatedAt toe aan bestaande page templates
    if (data.nodeTemplates) {
      data.nodeTemplates = data.nodeTemplates.map((template: any) => {
        if (!template.updatedAt) {
          return { ...template, updatedAt: template.createdAt ? new Date(template.createdAt).toISOString() : now }
        }
        return template
      })
    }
  }

  if (migrated) {
    data.schemaVersion = CURRENT_SCHEMA_VERSION
  }

  return { data, migrated }
}

/**
 * Load and migrate all project data from localStorage.
 * Safe to call on every app start.
 */
export function loadAndMigrateFromStorage(): {
  testPaths: any[]
  nodeTemplates: any[]
  validationSets: ValidationSet[]
  testPathGroups: any[]
  schemaVersion: number
} {
  const raw: ProjectData = {
    schemaVersion: parseInt(localStorage.getItem('schemaVersion') || '1', 10),
    testPaths: JSON.parse(localStorage.getItem('testPaths') || '[]'),
    nodeTemplates: JSON.parse(localStorage.getItem('nodeTemplates') || '[]'),
    validationSets: JSON.parse(localStorage.getItem('validationSets') || '[]'),
    testPathGroups: JSON.parse(localStorage.getItem('testPathGroups') || '[]'),
  }

  const { data, migrated } = migrateProjectData(raw)

  if (migrated) {
    if (data.testPaths) {
      localStorage.setItem('testPaths', JSON.stringify(data.testPaths))
    }
    if (data.nodeTemplates) {
      localStorage.setItem('nodeTemplates', JSON.stringify(data.nodeTemplates))
    }
    if (data.validationSets) {
      localStorage.setItem('validationSets', JSON.stringify(data.validationSets))
    }
    if (data.testPathGroups) {
      localStorage.setItem('testPathGroups', JSON.stringify(data.testPathGroups))
    }
    localStorage.setItem('schemaVersion', String(CURRENT_SCHEMA_VERSION))
  }

  return {
    testPaths: data.testPaths || [],
    nodeTemplates: data.nodeTemplates || [],
    validationSets: data.validationSets || [],
    testPathGroups: data.testPathGroups || [],
    schemaVersion: data.schemaVersion || CURRENT_SCHEMA_VERSION,
  }
}
