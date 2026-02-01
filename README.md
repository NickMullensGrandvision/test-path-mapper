# Test Path Mapper

Een visuele tool voor het in kaart brengen van testpaden en het meten van test parameters.

## Features

## Technische Architectuur

Deze applicatie is opgebouwd als een moderne React + TypeScript single-page application, gericht op visuele testpadmodellering en analyse. De architectuur is modulair en uitbreidbaar, met duidelijke scheiding van concerns en centrale state management.

### Hoofdcomponenten

- **App.tsx**: Centrale entrypoint, beheert globale state (`testPaths[]`, `testSequences[]`, `nodeTemplates[]`, `testScenarios[]`). Verzorgt dataopslag (localStorage) en routing van callbacks tussen componenten.
- **FlowBuilder**: Visuele editor op basis van ReactFlow. Beheert nodes, edges, import/export, en flow-interactie.
- **TestStepNode**: Custom node rendering, iconen, inline editing, handle management.
- **PCTAnalyzer**: Analyseert paddekking en dead-ends met DFS-algoritmen.
- **FlowSequencer**: Maakt en beheert ketens van flows voor end-to-end scenario's.
- **NodeLibrary**: Beheer en hergebruik van node- en paginatemplates.
- **PageElementEditor**: Beheer van testbare elementen per pagina (selectors, acties, validaties).
- **MetricsDashboard**: Visualisatie van teststatistieken en dekking.

### State & Dataflow

- **Centrale state**: Alle flows, scenario's en templates worden centraal beheerd in App.tsx en gesynchroniseerd met localStorage.
- **Props down, callbacks up**: Data stroomt top-down via props, wijzigingen via callbacks omhoog.
- **FlowConnection objects**: Voor cross-flow koppelingen en subflows.
- **Excel/JSON import/export**: Mapping en normalisatie van types via utils/excelImport.ts.

### Extensiepunten

- **Nieuwe node types**: Toevoegen via TestStep['type'] union, icon mapping, CSS, en Excel normalisatie.
- **Elementtypes en acties**: Uitbreidbaar via PageElementEditor en nodeTemplates.
- **Analyse-algoritmen**: PCTAnalyzer is uitbreidbaar voor alternatieve padanalyses.

### Technologieën

- **React** (functionele componenten, hooks)
- **TypeScript** (type safety, data models)
- **ReactFlow** (visuele flow editor)
- **Vite** (build tooling)
- **localStorage** (persistente opslag)
- **ExcelJS** (import/export)

### Best practices

- UI in het Nederlands, code in het Engels
- Strikte scheiding tussen visuele componenten, data models en business logic
- Herbruikbare componenten en templates

Deze architectuurbeschrijving is bedoeld als referentie voor toekomstige uitbreidingen, integraties of agents die de codebase willen analyseren of aanpassen.

### Flow Builder
Een visuele editor waarmee je testpaden (flows) bouwt door nodes te slepen, te verbinden en te configureren. Ondersteunt verschillende node types (start, actie, beslissing, systeemactie, etc.) en laat je eenvoudig complexe scenario's modelleren.

### Path Tracking
Overzicht van alle aangemaakte flows en hun onderlinge relaties. Je kunt snel schakelen tussen flows, subflows en gekoppelde scenario's. Path tracking toont welke paden volledig zijn, waar dead-ends zitten en welke stappen nog aandacht nodig hebben.

### Metrics Dashboard
Interactief dashboard voor het meten en analyseren van testparameters zoals doorlooptijd, aantal stappen, aantal acties, success rate en foutpercentages. Geeft inzicht in de dekking en kwaliteit van je testpaden.

### Testdata & Scenario's
Koppel dynamische testdata aan flows en individuele stappen. Maak scenario's aan met verschillende inputwaarden, keuzes en verwachte uitkomsten of errors. Ondersteunt data-overerving (waarden uit eerdere stappen zijn beschikbaar in volgende stappen) en foutafhandeling per scenario.

### Import & Export
Importeer en exporteer flows, testdata en scenario's als Excel of JSON. Hiermee kun je flows delen, versiebeheer toepassen of testpaden genereren vanuit bestaande documentatie.

### Elementbeheer
Beheer testbare pagina-elementen (zoals invoervelden, knoppen, dropdowns) per pagina-node. Voeg selectors, acties en validaties toe. Hergebruik element-definities via templates en bibliotheekflows.

### Subflows & Herbruikbare Bibliotheek
Maak herbruikbare deel-flows (subflows) en koppel deze aan hoofd-flows. Bouw een bibliotheek van standaard stappen, pagina's of processen die je in meerdere testpaden kunt inzetten.

### PCT-analyse (Process Cycle Test)
Automatische analyse van alle mogelijke paden door een flow (volledige paddekking). Detecteert dead-ends, onvolledige paden en optimaliseert testdekking. Geeft waarschuwingen bij ontbrekende eindpunten of niet-bereikbare stappen.

### Cross-flow Connecties
Verbind verschillende flows met elkaar via flow-transitions of subflows. Ondersteunt end-to-end scenario's over meerdere processen heen.

### Inline Documentatie & Notities
Voeg notities toe aan nodes of groepen voor extra uitleg, requirements of testdoelen. Houd documentatie en testlogica bij elkaar.

### Lokale opslag & Demo data
Alle flows, scenario's en instellingen worden lokaal opgeslagen (localStorage). Bij eerste gebruik wordt een demo-flow aangemaakt voor snelle onboarding. Data kan eenvoudig worden gewist of hersteld.

## Development

```bash
npm install
npm run dev
```

## Testdata & Scenario's

Testdata maakt het mogelijk om flows data-driven te testen, keuzes te automatiseren en fouten te simuleren. Testdata wordt centraal beheerd en kan per scenario worden gekoppeld aan flows of individuele stappen.

### Voorbeeld datastructuur (JSON)

```json
[
	{
		"name": "Happy flow klant",
		"flowId": "flow_123",
		"steps": {
			"page_1": { "email": "test@voorbeeld.nl", "wachtwoord": "Welkom123" },
			"decision_2": { "keuze": "ja" },
			"page_3": { "adres": "Teststraat 1" }
		},
		"expectedOutcome": "success"
	},
	{
		"name": "Foutmelding wachtwoord",
		"flowId": "flow_123",
		"steps": {
			"page_1": { "email": "test@voorbeeld.nl", "wachtwoord": "fout" },
			"decision_2": { "keuze": "ja" }
		},
		"expectedError": "Wachtwoord onjuist"
	}
]
```

### Integratie in de applicatie

- Voeg een centrale testdata/testscenario's sectie toe aan de applicatie (state: `testScenarios[]`).
- Maak het mogelijk om testdata te koppelen aan flows en individuele stappen.
- Implementeer data-overerving: ingevulde waarden uit eerdere stappen zijn beschikbaar in volgende stappen.
- Ondersteun import/export van testdata als JSON of Excel.
- Gebruik testdata om automatisch keuzes te maken en errors te triggeren tijdens het doorlopen van een flow.

### UI Suggestie
- "Testdata" tabblad of paneel naast flows.
- Scenario's aanmaken, bewerken, koppelen aan flows.
- Per scenario: inputwaarden, keuzes, verwachte uitkomsten/errors beheren.

**Let op:** Voor data-overerving en foutafhandeling is een context object per scenario nodig dat meeloopt tijdens het uitvoeren van een flow.

## Gebruik
## Node types en hun betekenis

| Node type         | Nederlandse label   | Beschrijving |
|-------------------|---------------------|--------------|
| start             | Start               | Beginpunt van een flow. Elk testpad start hier. |
| entryPoint        | Entry Point         | Instappunt voor een subflow of alternatieve ingang in een flow. |
| action            | Actie               | Een handeling die wordt uitgevoerd, zoals klikken, typen of selecteren. |
| decision          | Beslissing          | Een keuzemoment waarbij de flow splitst op basis van een voorwaarde of keuze. |
| systemAction      | System Action       | Een automatische systeemactie, bijvoorbeeld een backend-call of verwerking zonder gebruikersinteractie. |
| externalService   | External Service    | Stap waarbij een externe dienst of API wordt aangeroepen. |
| eventAsync        | Event / Async       | Asynchrone gebeurtenis, zoals een event, trigger of wachtrij-actie. |
| error             | Error               | Geeft een fout- of uitzonderingssituatie aan in de flow. |
| endpoint          | Eindpunt            | Het einde van een testpad. Kan een succes, fout of exit zijn. |

**Let op:** Elk node type heeft specifieke input/output handles en kan unieke eigenschappen hebben (zie code en UI voor details).
1. Open de Flow Builder
2. Sleep nodes om test stappen te maken
3. Verbind nodes om paths te definiëren
4. Voeg parameters toe aan elke stap
5. Bekijk metrics in het dashboard
