import { Page } from '@playwright/test';

export async function acceptAlert(page: Page) {
  let dialogMessage = '';
  page.once('dialog', async (dialog) => {
    dialogMessage = dialog.message();
    await dialog.accept();
  });
  return dialogMessage;
}
