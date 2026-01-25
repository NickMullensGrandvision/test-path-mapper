# Node Types in Test Path Mapper

Hieronder vind je een overzicht van de verschillende elementtypes (nodes) die je kunt gebruiken in de Flow Builder, met hun betekenis en gebruik:

| Type         | Nederlandse label | Beschrijving                                                                 |
|--------------|-------------------|------------------------------------------------------------------------------|
| start        | Start             | Beginpunt van een testpad. Elk flow start hier.                              |
| page         | Pagina            | Stelt een scherm of pagina voor in de applicatie. Hier kun je elementen aan koppelen (zoals knoppen, velden). |
| action       | Actie             | Een handeling, zoals klikken, invullen, of een andere gebruikersactie.       |
| decision     | Beslissing        | Een keuzemoment, bijvoorbeeld een if/else of splitsing op basis van een voorwaarde. |
| endpoint     | Eindpunt          | Het einde van een testpad, bijvoorbeeld bij succes, fout of exit.             |
| subflow      | Subflow           | Verwijzing naar een andere (herbruikbare) flow.                              |
| flowTransition | Flow-overgang   | Overgang naar een andere flow/testpad.                                       |
| entryPoint   | Entry Point       | Speciaal knooppunt dat als instappunt voor andere flows kan dienen.           |

## Extra uitleg
- **Pagina** nodes kunnen elementen bevatten (zoals knoppen, invoervelden, etc.) die je kunt beheren via de rechter muisknop.
- **Eindpunt** nodes kunnen een type hebben: succes, fout of exit.
- **Subflow** en **FlowTransition** nodes maken het mogelijk om flows te koppelen en herbruikbaar te maken.

Voor meer details, zie de Flow Builder of vraag uitleg over een specifiek type.