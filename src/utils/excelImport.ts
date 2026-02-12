import * as XLSX from 'xlsx'
import { Edge } from 'reactflow'
import type { FlowStep, Element, Page, ValidationSet, ConditionExpr } from '../types/domain'

// Lokale aliases
type TestStep = FlowStep
type PageElement = Element
type NodeTemplate = Page

export interface ExcelRow {
  Omschrijving: string
  Type: string
  'Endpoint Type'?: string
  Description?: string
  'Next Step'?: string
  Swimlane?: string
}

export interface ParseResult {
  steps: TestStep[]
  edges: Edge[]
}

export function parseExcelToSteps(file: File): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const data = e.target?.result
        const workbook = XLSX.read(data, { type: 'binary' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData: ExcelRow[] = XLSX.utils.sheet_to_json(worksheet)

        // Deduplicate rows by label: merge rows with the same Omschrijving
        // Keep the first occurrence for node properties, collect all Next Step values
        const labelMap = new Map<string, { row: ExcelRow, nextSteps: string[] }>()
        const orderedLabels: string[] = []

        jsonData.forEach((row) => {
          const label = (row.Omschrijving || '').trim()
          const key = label.toLowerCase()

          if (labelMap.has(key)) {
            // Merge: add additional Next Step connections
            const existing = labelMap.get(key)!
            if (row['Next Step']) {
              const newNextSteps = row['Next Step'].split(',').map(s => s.trim())
              newNextSteps.forEach(ns => {
                if (!existing.nextSteps.includes(ns)) {
                  existing.nextSteps.push(ns)
                }
              })
            }
          } else {
            // First occurrence: create entry
            const nextSteps = row['Next Step']
              ? row['Next Step'].split(',').map(s => s.trim())
              : []
            labelMap.set(key, { row, nextSteps })
            orderedLabels.push(key)
          }
        })

        // Create one step per unique label
        const steps: TestStep[] = []
        const labelToStepId = new Map<string, string>()

        orderedLabels.forEach((key, index) => {
          const { row } = labelMap.get(key)!
          const type = normalizeType(row.Type)
          const stepId = `imported_${Date.now()}_${index}`

          const step: TestStep = {
            id: stepId,
            label: row.Omschrijving || `Step ${index + 1}`,
            type: type,
            status: 'pending'
          }

          if (type === 'endpoint' && row['Endpoint Type']) {
            const endpointType = row['Endpoint Type'].toLowerCase()
            if (endpointType === 'success' || endpointType === 'failure' || endpointType === 'exit') {
              step.endpointType = endpointType
            }
          }

          steps.push(step)
          labelToStepId.set(key, stepId)
        })

        // Create edges based on merged Next Step values
        // Forward edges (to later nodes): bottom → top
        // Backward edges (to earlier nodes / loops): right → left
        const edges: Edge[] = []
        orderedLabels.forEach((key, sourceIndex) => {
          const { nextSteps } = labelMap.get(key)!
          const sourceId = labelToStepId.get(key)!

          nextSteps.forEach((nextStepLabel) => {
            const targetKey = nextStepLabel.toLowerCase()
            const targetId = labelToStepId.get(targetKey)
            const targetIndex = orderedLabels.indexOf(targetKey)

            if (targetId) {
              const isBackward = targetIndex <= sourceIndex

              edges.push({
                id: `e${sourceId}-${targetId}`,
                source: sourceId,
                target: targetId,
                sourceHandle: isBackward ? 'source-right' : 'source-bottom',
                targetHandle: isBackward ? 'target-left' : 'target-top',
                type: 'smoothstep',
                animated: true,
                markerEnd: {
                  type: 'arrowclosed' as any,
                  width: 20,
                  height: 20
                }
              })
            }
          })
        })

        resolve({ steps, edges })
      } catch (error) {
        reject(new Error(`Error reading Excel file: ${error}`))
      }
    }

    reader.onerror = () => reject(new Error('Error reading file'))
    reader.readAsBinaryString(file)
  })
}

function normalizeType(type: string): TestStep['type'] {
  const normalized = type.toLowerCase().trim()
  
  switch (normalized) {
    case 'start':
      return 'start'
    case 'pagina':
    case 'page':
      return 'page'
    case 'actie':
    case 'action':
      return 'action'
    case 'beslissing':
    case 'decision':
      return 'decision'
    case 'eindpunt':
    case 'endpoint':
      return 'endpoint'
    case 'sub-flow':
    case 'subflow':
      return 'subflow'
    case 'system action':
    case 'systemaction':
    case 'systeem actie':
      return 'systemAction'
    case 'external service':
    case 'externalservice':
    case 'externe service':
      return 'externalService'
    case 'event':
    case 'async':
    case 'event/async':
    case 'event / async':
    case 'eventasync':
      return 'eventAsync'
    case 'error':
    case 'fout':
      return 'error'
    default:
      return 'page' // Default fallback
  }
}

export function generateExcelTemplate(): void {
  const template = [
    {
      Omschrijving: 'Start of test',
      Type: 'Start',
      'Endpoint Type': '',
      'Next Step': 'Open homepage',
      Description: 'Starting point of the flow'
    },
    {
      Omschrijving: 'Open homepage',
      Type: 'Page',
      'Endpoint Type': '',
      'Next Step': 'Accept cookies',
      Description: 'Navigate to the homepage'
    },
    {
      Omschrijving: 'Accept cookies',
      Type: 'Action',
      'Endpoint Type': '',
      'Next Step': 'Is homepage loaded?',
      Description: 'Accept cookie consent'
    },
    {
      Omschrijving: 'Is homepage loaded?',
      Type: 'Decision',
      'Endpoint Type': '',
      'Next Step': 'Click on product, Homepage load error',
      Description: 'Check if homepage loaded successfully (YES -> Click on product, NO -> Error)'
    },
    {
      Omschrijving: 'Homepage load error',
      Type: 'Endpoint',
      'Endpoint Type': 'Failure',
      'Next Step': '',
      Description: 'Homepage could not load'
    },
    {
      Omschrijving: 'Click on product',
      Type: 'Action',
      'Endpoint Type': '',
      'Next Step': 'Product detail page',
      Description: 'User clicks on product'
    },
    {
      Omschrijving: 'Product detail page',
      Type: 'Page',
      'Endpoint Type': '',
      'Next Step': 'Add to cart',
      Description: 'View product details'
    },
    {
      Omschrijving: 'Add to cart',
      Type: 'Action',
      'Endpoint Type': '',
      'Next Step': 'Is product added?',
      Description: 'Add product to cart'
    },
    {
      Omschrijving: 'Is product added?',
      Type: 'Decision',
      'Endpoint Type': '',
      'Next Step': 'Go to checkout, Add failed',
      Description: 'Check if product is in cart (YES -> Checkout, NO -> Failed)'
    },
    {
      Omschrijving: 'Add failed',
      Type: 'Endpoint',
      'Endpoint Type': 'Failure',
      'Next Step': '',
      Description: 'Product could not be added'
    },
    {
      Omschrijving: 'Go to checkout',
      Type: 'Action',
      'Endpoint Type': '',
      'Next Step': 'Fill in details',
      Description: 'Navigate to checkout'
    },
    {
      Omschrijving: 'Fill in details',
      Type: 'Action',
      'Endpoint Type': '',
      'Next Step': 'Select payment method',
      Description: 'Enter contact details and address'
    },
    {
      Omschrijving: 'Select payment method',
      Type: 'Action',
      'Endpoint Type': '',
      'Next Step': 'Order successful',
      Description: 'Choose payment method'
    },
    {
      Omschrijving: 'Place order',
      Type: 'Action',
      'Endpoint Type': '',
      Description: 'Confirm and pay'
    },
    {
      Omschrijving: 'Is payment successful?',
      Type: 'Decision',
      'Endpoint Type': '',
      Description: 'Check payment status'
    },
    {
      Omschrijving: 'Payment failed',
      Type: 'Endpoint',
      'Endpoint Type': 'Failure',
      Description: 'Payment declined'
    },
    {
      Omschrijving: 'View confirmation page',
      Type: 'Page',
      'Endpoint Type': '',
      Description: 'Order confirmation displayed'
    },
    {
      Omschrijving: 'Test successful',
      Type: 'Endpoint',
      'Endpoint Type': 'Success',
      Description: 'Complete flow passed'
    }
  ]
  
  const worksheet = XLSX.utils.json_to_sheet(template)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Test Steps')
  
  XLSX.writeFile(workbook, 'test_path_template.xlsx')
}

/**
 * Export page templates with all v2 fields to Excel.
 * Creates sheets: PageElements, ElementConditions, ValidationSets
 */
export function exportPageDataToExcel(templates: NodeTemplate[], validationSets: ValidationSet[]): void {
  const workbook = XLSX.utils.book_new()

  // Sheet 1: PageElements
  const elemRows: any[] = []
  templates.forEach(template => {
    (template.elements || []).forEach(el => {
      elemRows.push({
        'Page': template.label,
        'Element Name': el.name,
        'Type': el.type,
        'Selector': el.selector,
        'XPath': el.xpath || '',
        'Action': el.action || '',
        'Test Values': (el.testValues || (el.testValue ? [el.testValue] : [])).join('; '),
        'Requirement': el.requirementType || 'optional',
        'Validation Set ID': el.validationSetId || '',
        'Required (HTML5)': el.validation?.required ? 'yes' : '',
        'Pattern': el.validation?.pattern || '',
        'Min Length': el.validation?.minLength ?? '',
        'Max Length': el.validation?.maxLength ?? '',
        'Notes': el.notes || '',
      })
    })
  })
  if (elemRows.length > 0) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(elemRows), 'PageElements')
  }

  // Sheet 2: ElementConditions (requiredWhen, visibleWhen, enabledWhen)
  const condRows: any[] = []
  templates.forEach(template => {
    (template.elements || []).forEach(el => {
      const addConds = (field: 'requiredWhen' | 'visibleWhen' | 'enabledWhen') => {
        (el[field] || []).forEach((c: ConditionExpr) => {
          condRows.push({
            'Page': template.label,
            'Element Name': el.name,
            'Element ID': el.id,
            'Condition Type': field,
            'Expression': c.expression,
            'Description': c.description || '',
          })
        })
      }
      addConds('requiredWhen')
      addConds('visibleWhen')
      addConds('enabledWhen')

      // Also export error scenarios with errorCode and type
      ;(el.errorScenarios || []).forEach(err => {
        condRows.push({
          'Page': template.label,
          'Element Name': el.name,
          'Element ID': el.id,
          'Condition Type': 'errorScenario',
          'Scenario Type': err.type || 'process',
          'Expression': err.condition,
          'Description': `${err.errorCode ? '[' + err.errorCode + '] ' : ''}${err.message}`,
        })
      })

      // Export success scenarios with type
      ;(el.successScenarios || []).forEach(suc => {
        condRows.push({
          'Page': template.label,
          'Element Name': el.name,
          'Element ID': el.id,
          'Condition Type': 'successScenario',
          'Scenario Type': suc.type || 'outcome',
          'Expression': suc.condition,
          'Description': suc.result,
        })
      })
    })
  })
  if (condRows.length > 0) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(condRows), 'ElementConditions')
  }

  // Sheet 3: ValidationSets
  const vsRows: any[] = []
  validationSets.forEach(vs => {
    vs.rules.forEach(rule => {
      vsRows.push({
        'Set ID': vs.id,
        'Set Name': vs.name,
        'Rule Type': rule.type,
        'Value': rule.value ?? '',
        'Error Code': rule.errorCode || '',
        'Message': rule.message || '',
      })
    })
  })
  if (vsRows.length > 0) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(vsRows), 'ValidationSets')
  }

  // Fallback: add at least one sheet
  if (workbook.SheetNames.length === 0) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([{ Info: 'No page data to export' }]), 'Info')
  }

  XLSX.writeFile(workbook, 'page_data_export.xlsx')
}

/**
 * Import page element conditions from Excel.
 * Reads ElementConditions sheet and merges into existing templates.
 * Returns updated templates.
 */
export function importPageConditionsFromExcel(
  file: File,
  existingTemplates: NodeTemplate[]
): Promise<{ templates: NodeTemplate[]; validationSets: ValidationSet[] }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = e.target?.result
        const workbook = XLSX.read(data, { type: 'binary' })
        const templates = existingTemplates.map(t => ({ ...t, elements: t.elements ? [...t.elements] : [] }))

        // Import ElementConditions sheet
        if (workbook.SheetNames.includes('ElementConditions')) {
          const rows: any[] = XLSX.utils.sheet_to_json(workbook.Sheets['ElementConditions'])
          rows.forEach(row => {
            const pageName = row['Page']
            const elementId = row['Element ID']
            const condType = row['Condition Type']
            const expression = row['Expression']
            const description = row['Description'] || ''

            if (!pageName || !expression) return

            const template = templates.find(t => t.label === pageName)
            if (!template || !template.elements) return

            const element = template.elements.find((el: PageElement) =>
              el.id === elementId || el.name === row['Element Name']
            )
            if (!element) return

            if (condType === 'requiredWhen' || condType === 'visibleWhen' || condType === 'enabledWhen') {
              const field = condType as 'requiredWhen' | 'visibleWhen' | 'enabledWhen'
              if (!element[field]) element[field] = []
              element[field]!.push({
                id: `imported_cond_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
                expression,
                description: description || undefined,
              })
            }
          })
        }

        // Import ValidationSets sheet
        const validationSets: ValidationSet[] = []
        if (workbook.SheetNames.includes('ValidationSets')) {
          const rows: any[] = XLSX.utils.sheet_to_json(workbook.Sheets['ValidationSets'])
          const setMap = new Map<string, ValidationSet>()
          rows.forEach(row => {
            const setId = row['Set ID']
            const setName = row['Set Name']
            if (!setId || !setName) return

            if (!setMap.has(setId)) {
              setMap.set(setId, { id: setId, name: setName, rules: [] })
            }
            const vs = setMap.get(setId)!
            vs.rules.push({
              id: `rule_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
              type: row['Rule Type'] || 'custom',
              value: row['Value'] !== '' ? row['Value'] : undefined,
              errorCode: row['Error Code'] || undefined,
              message: row['Message'] || undefined,
            })
          })
          setMap.forEach(vs => validationSets.push(vs))
        }

        resolve({ templates, validationSets })
      } catch (error) {
        reject(new Error(`Error importing page data: ${error}`))
      }
    }
    reader.onerror = () => reject(new Error('Error reading file'))
    reader.readAsBinaryString(file)
  })
}
