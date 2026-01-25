/**
 * Gedeelde types voor Test Path Mapper Extension communicatie
 * Deze types worden gebruikt door zowel de app als de browser extension
 */

/** Element data zoals opgenomen door de extension */
export interface RecordedElement {
  name: string                    // Label/placeholder/aria-label
  type: string                    // HTML input type of tag name
  selector: string                // Beste CSS selector
  xpath?: string                  // XPath fallback
  placeholder?: string            // Placeholder tekst
  options?: string[]              // Dropdown/radio opties
  validation?: {
    required?: boolean
    pattern?: string
    minLength?: number
    maxLength?: number
    min?: number
    max?: number
  }
  boundingRect?: {                // Positie op pagina (voor screenshot annotaties)
    x: number
    y: number
    width: number
    height: number
  }
}

/** Volledige pagina recording */
export interface RecordedPage {
  url: string                     // Volledige URL
  title: string                   // document.title
  screenshot?: string             // Base64 encoded PNG
  elements: RecordedElement[]     // Geselecteerde elementen
  recordedAt: string              // ISO timestamp
  metadata?: {
    viewportWidth?: number
    viewportHeight?: number
    userAgent?: string
  }
}

/** Message types voor extension ↔ app communicatie */
export type ExtensionMessageType = 
  | 'START_RECORDING'
  | 'STOP_RECORDING'
  | 'ELEMENT_SELECTED'
  | 'PAGE_RECORDED'
  | 'EXPORT_TO_APP'

export interface ExtensionMessage {
  type: ExtensionMessageType
  payload?: RecordedPage | RecordedElement
}
