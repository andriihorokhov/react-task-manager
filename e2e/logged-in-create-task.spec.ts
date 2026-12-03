import { expect, test } from '@playwright/test';

const apiUrl = 'http://127.0.0.1:4100';

test('logged in, created a task', async ({ page }) => {
  const email = `e2e-${Date.now()}@test.com`;
  const password = 'test123456';
  const title = 'Playwright created this task';

  const register = await page.request.post(`${apiUrl}/register`, {
    data: {
      email,
      name: 'E2E User',
      password,
    },
  });
  expect(register.status()).toBe(201);

  await page.goto('/login');
  await page.getByPlaceholder('Email').fill(email);
  await page.getByPlaceholder('Password').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();
  await expect(page.getByRole('link', { name: 'Tasks' })).toBeVisible();

  const project = await page.request.post(`${apiUrl}/projects`, {
    data: { name: 'Inbox' },
  });
  expect(project.ok()).toBe(true);

  await page.goto('/tasks');
  await page.getByPlaceholder('Add a new task').fill(title);
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(page.getByText(title)).toBeVisible();
});
