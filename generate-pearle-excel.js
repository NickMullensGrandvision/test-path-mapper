import XLSX from 'xlsx';

// Homepage & Navigatie Tests
const homepageData = [
  {Omschrijving: 'Start homepage test', Type: 'Start', 'Eindpunt Type': '', Beschrijving: 'Begin van homepage testen'},
  {Omschrijving: 'Open Pearle.nl', Type: 'Pagina', 'Eindpunt Type': '', Beschrijving: 'Navigeer naar https://www.pearle.nl'},
  {Omschrijving: 'Zie cookie banner', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer dat cookie banner zichtbaar is'},
  {Omschrijving: 'Cookie banner niet zichtbaar', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Cookie compliance probleem'},
  {Omschrijving: 'Klik "Cookies accepteren"', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Accepteer alle cookies'},
  {Omschrijving: 'Zie hoofdnavigatie', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer dat Brillen, Contactlenzen, Zonnebrillen zichtbaar zijn'},
  {Omschrijving: 'Navigatie incorrect', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Navigatie elementen ontbreken'},
  {Omschrijving: 'Zie "Maak een afspraak" button', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer CTA button aanwezig'},
  {Omschrijving: 'Zie "Vind een winkel" link', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer winkelzoeker aanwezig'},
  {Omschrijving: 'Zie winkelwagen icon', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer cart icon met "(0)"'},
  {Omschrijving: 'Zie favorieten icon', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer wishlist icon'},
  {Omschrijving: 'Homepage volledig geladen', Type: 'Eindpunt', 'Eindpunt Type': 'Success', Beschrijving: 'Alle homepage elementen OK'}
];

// Brillen Catalogus Tests
const catalogusData = [
  {Omschrijving: 'Start catalogus test', Type: 'Start', 'Eindpunt Type': '', Beschrijving: 'Begin brillen browse flow'},
  {Omschrijving: 'Klik "Brillen" in menu', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Navigeer naar /brillen'},
  {Omschrijving: 'Is cataloguspagina geladen?', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Check of producten worden getoond'},
  {Omschrijving: 'Pagina load error', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Catalogus niet beschikbaar'},
  {Omschrijving: 'Zie filter opties', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer filters: Geslacht, Merk, Prijs, Vorm'},
  {Omschrijving: 'Filters niet beschikbaar', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Filter functionaliteit ontbreekt'},
  {Omschrijving: 'Zie product grid', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer dat minimaal 12 producten zichtbaar zijn'},
  {Omschrijving: 'Geen producten', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Lege catalogus'},
  {Omschrijving: 'Zie sorteer opties', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer "Nieuw", "Prijs laag-hoog", "Populariteit"'},
  {Omschrijving: 'Klik filter "Dames"', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Filter toepassen'},
  {Omschrijving: 'Resultaten gefilterd?', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Check of alleen damesbrillen worden getoond'},
  {Omschrijving: 'Filter werkt niet', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Filter logica defect'},
  {Omschrijving: 'Catalogus functioneel', Type: 'Eindpunt', 'Eindpunt Type': 'Success', Beschrijving: 'Browse functionaliteit OK'}
];

// Product Detail Pagina Tests
const pdpData = [
  {Omschrijving: 'Start PDP test', Type: 'Start', 'Eindpunt Type': '', Beschrijving: 'Begin product detail testen'},
  {Omschrijving: 'Klik eerste product', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Open product detail pagina'},
  {Omschrijving: 'Is PDP geladen?', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer product details zichtbaar'},
  {Omschrijving: 'PDP load error', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Product pagina niet beschikbaar'},
  {Omschrijving: 'Zie product naam', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer merk + modelnaam zichtbaar'},
  {Omschrijving: 'Zie product prijs', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer prijs (bijv. "€ 129,00")'},
  {Omschrijving: 'Geen prijs info', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Pricing informatie ontbreekt'},
  {Omschrijving: 'Zie product afbeeldingen', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer minimaal 3 foto\'s (voor, zij, achter)'},
  {Omschrijving: 'Zie zoom functie', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer dat klikken op foto zoomt'},
  {Omschrijving: 'Zie kleur varianten', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer kleur keuze opties'},
  {Omschrijving: 'Zie "Virtual Try-On" button', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer online passen optie'},
  {Omschrijving: 'Try-on niet beschikbaar', Type: 'Eindpunt', 'Eindpunt Type': 'Exit', Beschrijving: 'Virtual try-on feature missing'},
  {Omschrijving: 'Zie product beschrijving', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer materiaal, afmetingen, details'},
  {Omschrijving: 'Zie "Toevoegen aan winkelwagen"', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer groene CTA button'},
  {Omschrijving: 'Geen add-to-cart', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Kan niet toevoegen aan cart'},
  {Omschrijving: 'PDP volledig', Type: 'Eindpunt', 'Eindpunt Type': 'Success', Beschrijving: 'Product pagina OK'}
];

// Winkelwagen Tests
const cartData = [
  {Omschrijving: 'Start cart test', Type: 'Start', 'Eindpunt Type': '', Beschrijving: 'Begin winkelwagen flow'},
  {Omschrijving: 'Klik "Toevoegen aan winkelwagen"', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Product aan cart toevoegen'},
  {Omschrijving: 'Zie bevestiging toast', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer "Product toegevoegd" melding'},
  {Omschrijving: 'Geen feedback', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Geen gebruikersfeedback'},
  {Omschrijving: 'Cart icon updated?', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer cart badge toont "(1)"'},
  {Omschrijving: 'Badge niet geupdate', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Cart state sync probleem'},
  {Omschrijving: 'Klik cart icon', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Navigeer naar /winkelmand'},
  {Omschrijving: 'Is cart pagina geladen?', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer winkelwagen overzicht'},
  {Omschrijving: 'Cart leeg', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Product niet in cart'},
  {Omschrijving: 'Zie product in cart', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer product naam, afbeelding, prijs'},
  {Omschrijving: 'Zie aantal selector', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer +/- buttons voor hoeveelheid'},
  {Omschrijving: 'Test aantal verhogen', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Klik "+" button'},
  {Omschrijving: 'Aantal niet gewijzigd', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Quantity update faalt'},
  {Omschrijving: 'Prijs herberekend?', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer totaal = prijs × aantal'},
  {Omschrijving: 'Prijs incorrect', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Calculation error'},
  {Omschrijving: 'Zie "Verwijderen" link', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer item delete optie'},
  {Omschrijving: 'Test verwijderen', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Klik "Verwijderen"'},
  {Omschrijving: 'Item verwijderd?', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Check of product uit cart is'},
  {Omschrijving: 'Verwijderen faalt', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Delete functie werkt niet'},
  {Omschrijving: 'Voeg product opnieuw toe', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Herstellen voor checkout flow'},
  {Omschrijving: 'Zie subtotaal', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer "Subtotaal: €X"'},
  {Omschrijving: 'Zie verzendkosten info', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer "Gratis verzending vanaf €50"'},
  {Omschrijving: 'Zie totaal bedrag', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer "Totaal: €X"'},
  {Omschrijving: 'Zie "Verder winkelen" link', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer terug naar catalogus optie'},
  {Omschrijving: 'Zie "Afrekenen" button', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer groene checkout CTA'},
  {Omschrijving: 'Geen checkout button', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Kan niet afrekenen'},
  {Omschrijving: 'Cart volledig', Type: 'Eindpunt', 'Eindpunt Type': 'Success', Beschrijving: 'Winkelwagen functionaliteit OK'}
];

// Checkout - Klantgegevens Tests
const checkoutData = [
  {Omschrijving: 'Start checkout test', Type: 'Start', 'Eindpunt Type': '', Beschrijving: 'Begin afrekenen flow'},
  {Omschrijving: 'Klik "Afrekenen"', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Navigeer naar /checkout'},
  {Omschrijving: 'Is checkout geladen?', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer checkout stappen zichtbaar'},
  {Omschrijving: 'Checkout unavailable', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Checkout systeem down'},
  {Omschrijving: 'Zie login optie', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer "Inloggen" of "Als gast"'},
  {Omschrijving: 'Kies "Als gast bestellen"', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Selecteer guest checkout'},
  {Omschrijving: 'Guest checkout geblokkeerd', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Moet verplicht inloggen'},
  {Omschrijving: 'Zie "Contactgegevens" sectie', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer email + telefoon velden'},
  {Omschrijving: 'Vul email in', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Invoeren test@example.com'},
  {Omschrijving: 'Email validatie?', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Check formaat validatie'},
  {Omschrijving: 'Invalide email accepted', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Email validatie ontbreekt'},
  {Omschrijving: 'Vul telefoon in', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Invoeren 0612345678'},
  {Omschrijving: 'Zie "Bezorgadres" sectie', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer adres invoer velden'},
  {Omschrijving: 'Vul postcode in', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Invoeren 1234 AB'},
  {Omschrijving: 'Postcode lookup werkt?', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Check auto-fill straat/plaats'},
  {Omschrijving: 'Postcode lookup faalt', Type: 'Eindpunt', 'Eindpunt Type': 'Exit', Beschrijving: 'Handmatig invoeren vereist'},
  {Omschrijving: 'Vul huisnummer in', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Invoeren 42'},
  {Omschrijving: 'Adres compleet?', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer alle verplichte velden'},
  {Omschrijving: 'Missing required fields', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Validatie laat lege velden door'},
  {Omschrijving: 'Klik "Verder naar levering"', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Ga naar volgende stap'},
  {Omschrijving: 'Kan niet verder', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Stap overgang geblokkeerd'},
  {Omschrijving: 'Klantgegevens OK', Type: 'Eindpunt', 'Eindpunt Type': 'Success', Beschrijving: 'Contact info stap compleet'}
];

// Checkout - Levering & Betaling Tests
const paymentData = [
  {Omschrijving: 'Start levering test', Type: 'Start', 'Eindpunt Type': '', Beschrijving: 'Begin verzend opties'},
  {Omschrijving: 'Zie leveropties', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer "Thuisbezorgd" + "Afhalen in winkel"'},
  {Omschrijving: 'Geen leveropties', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Shipping methods ontbreken'},
  {Omschrijving: 'Selecteer "Thuisbezorgd"', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Kies standaard verzending'},
  {Omschrijving: 'Zie levertijd', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer "2-3 werkdagen"'},
  {Omschrijving: 'Zie verzendkosten', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer bedrag of "Gratis"'},
  {Omschrijving: 'Klik "Verder naar betaling"', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Ga naar betalen'},
  {Omschrijving: 'Betaal pagina niet geladen', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Payment step unreachable'},
  {Omschrijving: 'Zie betalingsmethoden', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer iDeal, Credit Card, PayPal, Klarna'},
  {Omschrijving: 'Geen betaalopties', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Payment gateway niet beschikbaar'},
  {Omschrijving: 'Selecteer iDeal', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Kies Nederlandse betaalmethode'},
  {Omschrijving: 'Zie bank selector', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer dropdown met banken'},
  {Omschrijving: 'Kies ING bank', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Selecteer testbank'},
  {Omschrijving: 'Zie order overzicht', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer samenvatting: product, prijs, adres'},
  {Omschrijving: 'Overzicht incomplete', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Order summary incorrect'},
  {Omschrijving: 'Zie totaal te betalen', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer finaal bedrag incl. verzend'},
  {Omschrijving: 'Bedrag incorrect', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Totaal klopt niet'},
  {Omschrijving: 'Zie "Algemene voorwaarden"', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer T&C checkbox'},
  {Omschrijving: 'Accepteer voorwaarden', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Check T&C box'},
  {Omschrijving: 'Zie "Bestelling plaatsen" button', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer finalize button'},
  {Omschrijving: 'Payment button disabled', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Kan order niet afronden'},
  {Omschrijving: 'Checkout volledig', Type: 'Eindpunt', 'Eindpunt Type': 'Success', Beschrijving: 'Ready voor betaling'}
];

// Betaling & Bevestiging Tests
const confirmationData = [
  {Omschrijving: 'Start betaling test', Type: 'Start', 'Eindpunt Type': '', Beschrijving: 'Begin payment processing'},
  {Omschrijving: 'Klik "Bestelling plaatsen"', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Submit order'},
  {Omschrijving: 'Redirect naar iDeal?', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer doorsturen naar bank'},
  {Omschrijving: 'Redirect faalt', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Payment gateway error'},
  {Omschrijving: 'Zie bank simulator', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer test betaal interface (staging)'},
  {Omschrijving: 'Klik "Betaling voltooien"', Type: 'Actie', 'Eindpunt Type': '', Beschrijving: 'Simuleer succesvolle betaling'},
  {Omschrijving: 'Betaling geweigerd', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Payment declined (test specifiek scenario)'},
  {Omschrijving: 'Redirect terug naar Pearle', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer return naar site'},
  {Omschrijving: 'Return faalt', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Post-payment redirect broken'},
  {Omschrijving: 'Zie "Bedankt" pagina', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer order confirmation page'},
  {Omschrijving: 'Geen confirmation', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Confirmation page niet getoond'},
  {Omschrijving: 'Zie ordernummer', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer uniek order ID (bijv. #PE123456)'},
  {Omschrijving: 'Geen order ID', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Order tracking niet mogelijk'},
  {Omschrijving: 'Zie bevestigingsmail bericht', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer "Je ontvangt een email" tekst'},
  {Omschrijving: 'Zie "Track & Trace" info', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer verzendstatus info'},
  {Omschrijving: 'Zie order samenvatting', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer product, adres, betaalmethode'},
  {Omschrijving: 'Samenvatting incomplete', Type: 'Eindpunt', 'Eindpunt Type': 'Failure', Beschrijving: 'Confirmation details ontbreken'},
  {Omschrijving: 'Download factuur optie', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer "Download PDF" link'},
  {Omschrijving: 'Zie "Mijn account" link', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer navigatie naar orderhistorie'},
  {Omschrijving: 'Zie "Verder winkelen" button', Type: 'Beslissing', 'Eindpunt Type': '', Beschrijving: 'Verificeer terug naar shop'},
  {Omschrijving: 'Order succesvol', Type: 'Eindpunt', 'Eindpunt Type': 'Success', Beschrijving: 'Volledige aankoop compleet'}
];

// Create workbook
const wb = XLSX.utils.book_new();

// Add sheets
XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(homepageData), '1. Homepage Test');
XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(catalogusData), '2. Catalogus Test');
XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(pdpData), '3. Product Detail Test');
XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cartData), '4. Winkelwagen Test');
XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(checkoutData), '5. Checkout Test');
XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(paymentData), '6. Betaling Test');
XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(confirmationData), '7. Bevestiging Test');

// Write file
XLSX.writeFile(wb, 'Pearle_Complete_Test_Flow.xlsx');

console.log('✅ Excel bestand gegenereerd: Pearle_Complete_Test_Flow.xlsx');
console.log('📊 Bevat 7 sheets met alle test scenarios');
console.log('📁 Locatie: C:\\Git\\test tools\\Pearle_Complete_Test_Flow.xlsx');
