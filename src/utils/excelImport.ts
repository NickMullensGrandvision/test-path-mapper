import * as XLSX from 'xlsx'
import { TestStep } from '../App'
import { Edge } from 'reactflow'

export interface ExcelRow {
  Omschrijving: string
  Type: string
  'Eindpunt Type'?: string
  Beschrijving?: string
  'Volgende Stap'?: string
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
        // Keep the first occurrence for node properties, collect all Volgende Stap values
        const labelMap = new Map<string, { row: ExcelRow, nextSteps: string[] }>()
        const orderedLabels: string[] = []

        jsonData.forEach((row) => {
          const label = (row.Omschrijving || '').trim()
          const key = label.toLowerCase()

          if (labelMap.has(key)) {
            // Merge: add additional Volgende Stap connections
            const existing = labelMap.get(key)!
            if (row['Volgende Stap']) {
              const newNextSteps = row['Volgende Stap'].split(',').map(s => s.trim())
              newNextSteps.forEach(ns => {
                if (!existing.nextSteps.includes(ns)) {
                  existing.nextSteps.push(ns)
                }
              })
            }
          } else {
            // First occurrence: create entry
            const nextSteps = row['Volgende Stap']
              ? row['Volgende Stap'].split(',').map(s => s.trim())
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
            label: row.Omschrijving || `Stap ${index + 1}`,
            type: type,
            status: 'pending'
          }

          if (type === 'endpoint' && row['Eindpunt Type']) {
            const endpointType = row['Eindpunt Type'].toLowerCase()
            if (endpointType === 'success' || endpointType === 'failure' || endpointType === 'exit') {
              step.endpointType = endpointType
            }
          }

          steps.push(step)
          labelToStepId.set(key, stepId)
        })

        // Create edges based on merged Volgende Stap values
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
        reject(new Error(`Fout bij het lezen van Excel bestand: ${error}`))
      }
    }

    reader.onerror = () => reject(new Error('Fout bij het lezen van bestand'))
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
      Omschrijving: 'Start van test',
      Type: 'Start',
      'Eindpunt Type': '',
      'Volgende Stap': 'Open homepage',
      Beschrijving: 'Beginpunt van de flow'
    },
    {
      Omschrijving: 'Open homepage',
      Type: 'Pagina',
      'Eindpunt Type': '',
      'Volgende Stap': 'Accepteer cookies',
      Beschrijving: 'Navigeer naar de homepage'
    },
    {
      Omschrijving: 'Accepteer cookies',
      Type: 'Actie',
      'Eindpunt Type': '',
      'Volgende Stap': 'Is homepage geladen?',
      Beschrijving: 'Cookie consent accepteren'
    },
    {
      Omschrijving: 'Is homepage geladen?',
      Type: 'Beslissing',
      'Eindpunt Type': '',
      'Volgende Stap': 'Klik op product, Homepage load error',
      Beschrijving: 'Check of homepage succesvol is geladen (YES -> Klik op product, NO -> Error)'
    },
    {
      Omschrijving: 'Homepage load error',
      Type: 'Eindpunt',
      'Eindpunt Type': 'Failure',
      'Volgende Stap': '',
      Beschrijving: 'Homepage kon niet laden'
    },
    {
      Omschrijving: 'Klik op product',
      Type: 'Actie',
      'Eindpunt Type': '',
      'Volgende Stap': 'Product detail pagina',
      Beschrijving: 'Gebruiker klikt op product'
    },
    {
      Omschrijving: 'Product detail pagina',
      Type: 'Pagina',
      'Eindpunt Type': '',
      'Volgende Stap': 'Voeg toe aan winkelwagen',
      Beschrijving: 'Bekijk product details'
    },
    {
      Omschrijving: 'Voeg toe aan winkelwagen',
      Type: 'Actie',
      'Eindpunt Type': '',
      'Volgende Stap': 'Is product toegevoegd?',
      Beschrijving: 'Product toevoegen aan cart'
    },
    {
      Omschrijving: 'Is product toegevoegd?',
      Type: 'Beslissing',
      'Eindpunt Type': '',
      'Volgende Stap': 'Ga naar checkout, Toevoegen mislukt',
      Beschrijving: 'Check of product in cart zit (YES -> Checkout, NO -> Mislukt)'
    },
    {
      Omschrijving: 'Toevoegen mislukt',
      Type: 'Eindpunt',
      'Eindpunt Type': 'Failure',
      'Volgende Stap': '',
      Beschrijving: 'Product kon niet worden toegevoegd'
    },
    {
      Omschrijving: 'Ga naar checkout',
      Type: 'Actie',
      'Eindpunt Type': '',
      'Volgende Stap': 'Vul gegevens in',
      Beschrijving: 'Navigeer naar afrekenen'
    },
    {
      Omschrijving: 'Vul gegevens in',
      Type: 'Actie',
      'Eindpunt Type': '',
      'Volgende Stap': 'Selecteer betaalmethode',
      Beschrijving: 'Invoeren contactgegevens en adres'
    },
    {
      Omschrijving: 'Selecteer betaalmethode',
      Type: 'Actie',
      'Eindpunt Type': '',
      'Volgende Stap': 'Bestel succesvol',
      Beschrijving: 'Kies iDeal of creditcard'
    },
    {
      Omschrijving: 'Plaats bestelling',
      Type: 'Actie',
      'Eindpunt Type': '',
      Beschrijving: 'Bevestig en betaal'
    },
    {
      Omschrijving: 'Is betaling succesvol?',
      Type: 'Beslissing',
      'Eindpunt Type': '',
      Beschrijving: 'Check payment status'
    },
    {
      Omschrijving: 'Betaling mislukt',
      Type: 'Eindpunt',
      'Eindpunt Type': 'Failure',
      Beschrijving: 'Payment declined'
    },
    {
      Omschrijving: 'Zie bevestigingspagina',
      Type: 'Pagina',
      'Eindpunt Type': '',
      Beschrijving: 'Order confirmation weergegeven'
    },
    {
      Omschrijving: 'Test succesvol',
      Type: 'Eindpunt',
      'Eindpunt Type': 'Success',
      Beschrijving: 'Volledige flow geslaagd'
    }
  ]
  
  const worksheet = XLSX.utils.json_to_sheet(template)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Test Stappen')
  
  XLSX.writeFile(workbook, 'test_path_template.xlsx')
}
