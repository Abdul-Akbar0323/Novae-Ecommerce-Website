import {test,expect} from '@playwright/test';
// Optional browser acceptance suite. Requires running seeded store and Playwright.
// Use a disposable database: this creates a real synthetic COD order.
test('guest completes COD checkout and refreshes the persisted confirmation',async({page})=>{
 const base=process.env.STORE_URL||'http://localhost:8080';
 await page.goto(base+'/product/essential-oversized-jacket');
 await expect(page.getByRole('heading',{name:'Essential Oversized Jacket',exact:true})).toBeVisible();
 await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/v1/cart/items')&&r.request().method()==='POST'),page.getByRole('button',{name:/add to cart/i}).first().click()]);
 await page.getByRole('button',{name:/^Cart \(/}).click();
 await expect(page.getByRole('dialog')).toContainText('Essential Oversized Jacket');
 await page.getByRole('button',{name:'Proceed to Checkout',exact:true}).click();
 await expect(page).toHaveURL(/\/checkout$/);
 await page.locator('[name="fullName"]').fill('Synthetic Browser Test');
 await page.locator('[name="email"]').fill('browser@example.test');
 await page.locator('[name="phone"]').fill('1234567890');
 await page.locator('[name="address"]').fill('123 Test Street');
 await page.locator('[name="city"]').fill('Test City');
 await page.locator('[name="province"]').fill('Test State');
 await page.locator('[name="postalCode"]').fill('12345');
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 await expect(page.locator('input[name="payment"]').nth(0)).toBeDisabled();
 await expect(page.locator('input[name="payment"]').nth(2)).toBeChecked();
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Review Order',exact:true})).toBeVisible();
 await expect(page.getByText('Tax',{exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Place Order',exact:true}).click();
 await expect(page).toHaveURL(/order-confirmation\?id=/);
 await expect(page.getByText('unpaid',{exact:true})).toBeVisible();
 const url=page.url();await page.reload();
 await expect(page.getByRole('heading',{name:'Your order',exact:true})).toBeVisible();
 await expect(page.getByText('unpaid',{exact:true})).toBeVisible();
 const other=await page.context().browser()!.newContext();const stranger=await other.newPage();
 await stranger.goto(url);await expect(stranger.getByRole('alert')).toContainText('Order not found');await other.close();
});


test('Buy Now adds selected product and opens checkout',async({page})=>{
 const base=process.env.STORE_URL||'http://localhost:8080';
 await page.goto(base+'/product/essential-oversized-jacket');
 const response=page.waitForResponse(r=>r.url().endsWith('/api/v1/cart/items')&&r.request().method()==='POST');
 await page.getByRole('button',{name:'Buy Now',exact:true}).click();
 expect((await response).ok()).toBeTruthy();
 await expect(page).toHaveURL(/\/checkout$/);
 await expect(page.getByRole('heading',{name:'Contact Information'})).toBeVisible();
});
