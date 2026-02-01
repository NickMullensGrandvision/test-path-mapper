
import { test, expect } from '@playwright/test';
import { acceptAlert } from './utils';
const APP_URL = 'http://localhost:5177/';

test.describe('FlowBuilder knoppen', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(APP_URL);
    // Zorg dat je altijd op de Flow Builder tab zit
    await page.getByRole('button', { name: /Flow Builder/i }).click();
  });

  test('Nieuwe Flow reset velden', async ({ page }) => {
    // Vul eerst iets in
    await page.getByPlaceholder('Naam van testpad...').fill('TestFlow123');
    await page.getByPlaceholder('Beschrijving (optioneel)...').fill('Beschrijving test');
    // Klik op Nieuwe Flow
    await page.getByRole('button', { name: /Nieuwe Flow/i }).first().click();
    // Naamveld moet leeg zijn
    await expect(page.getByPlaceholder('Naam van testpad...')).toHaveValue('');
    // Beschrijving moet leeg zijn
    await expect(page.getByPlaceholder('Beschrijving (optioneel)...')).toHaveValue('');
  });

  test('Opslaan voegt flow toe', async ({ page }) => {
    // Vul naam in
    await page.getByPlaceholder('Naam van testpad...').fill('FlowOpslaanTest');
    // Vang het alert af en accepteer
    const alertPromise = acceptAlert(page);
    await page.getByRole('button', { name: /Opslaan/i }).first().click();
    const alertText = await alertPromise;
    expect(alertText).toMatch(/opgeslagen|bijgewerkt/i);
    // Controleer of de flow zichtbaar is in Path Tracker
    await page.getByRole('button', { name: /Path Tracker/i }).click();
    await expect(page.getByText('FlowOpslaanTest')).toBeVisible();
  });
});
