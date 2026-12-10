import { test, expect } from "@playwright/test";

test.describe("KILS End-to-End Platform Flows", () => {
  test("register, login, 3C test, public dashboard, contact form, review, HR search, and admin block", async ({
    page,
  }) => {
    const suffix = Date.now().toString().slice(-6);
    const email = `e2e-${suffix}@kils.test`;
    const username = `e2e-user-${suffix}`;

    // 1. Register new student
    await page.goto("/register");
    await page.getByLabel("Full Name").fill("E2E Student");
    await page.getByLabel("Email Address").fill(email);
    await page.getByLabel("Public Username").fill(username);
    await page.getByLabel("Qualification Level").fill("B.Sc Computer Science");
    await page.getByLabel("Current Role").fill("Student Developer");
    await page.getByLabel("Password").fill("TestPass123");
    await page.getByRole("button", { name: "Register Account" }).click();
    await expect(page.getByText("Account created successfully")).toBeVisible();

    // 2. Login as student
    await page.goto("/login");
    await page.getByLabel("Email Address").fill(email);
    await page.getByLabel("Password").fill("TestPass123");
    await page.getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL("**/dashboard");
    await expect(page.getByRole("heading", { name: "Student Overview" })).toBeVisible();

    // 3. Take 3C Test
    await page.goto("/dashboard/test");
    await page.getByRole("button", { name: /Start 15-Minute 3C Test/i }).first().click();
    await expect(page.getByText(/Question 1 of/i)).toBeVisible();

    await page.getByRole("button", { name: "High Confidence" }).click();
    await page.locator('input[type="radio"]').first().check();

    while (await page.getByRole("button", { name: "Next Question" }).isVisible()) {
      await page.getByRole("button", { name: "Next Question" }).click();
      await page.getByRole("button", { name: "Medium Confidence" }).click();
      await page.locator('input[type="radio"]').first().check();
    }

    await page.getByRole("button", { name: "Submit 3C Test" }).click();
    await page.waitForURL("**/dashboard/test/**");
    await expect(page.getByText("Score Breakdown")).toBeVisible();

    // 4. Share / view public dashboard + verify 404 on unknown username
    await page.goto(`/${username}`);
    await expect(page.getByRole("heading", { name: "E2E Student" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Copy link/i })).toBeVisible();

    const notFoundResp = await page.goto("/nonexistent-user-xyz-404");
    expect(notFoundResp?.status()).toBe(404);

    // 5. Submit Contact Us form
    await page.goto("/contact");
    await page.getByLabel("Full Name").fill("E2E Visitor");
    await page.getByLabel("Email Address").fill("visitor@example.com");
    await page.getByLabel("Message").fill("Testing the KILS public contact form submission.");
    await page.getByRole("button", { name: "Send Message" }).click();
    await expect(page.getByText(/Thank you for contacting KILS/i)).toBeVisible();

    // Sign out student before reviewer/HR/admin checks
    await page.getByRole("link", { name: "Open Dashboard" }).click();
    await page.waitForURL("**/dashboard");
    await page.getByRole("button", { name: /E2E Student/i }).click();
    await page.getByRole("menuitem", { name: /Sign Out/i }).click();
    await page.waitForURL("**/login");

    // 6. Reviewer flow: sign in as reviewer1@kils.test and review E2E Student
    await page.getByLabel("Email Address").fill("reviewer1@kils.test");
    await page.getByLabel("Password").fill("Demo@12345");
    await page.getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL("**/dashboard");

    await page.goto("/reviewer");
    await expect(page.getByRole("heading", { name: "Reviewer Workspace" })).toBeVisible();
    const studentCard = page.locator("div", { hasText: `@${username}` }).filter({
      has: page.getByRole("button", { name: "Review Student" }),
    });
    await studentCard.first().getByRole("button", { name: "Review Student" }).click();
    await page.getByLabel(/Strengths/i).fill("Demonstrated clear fundamentals in initial 3C attempt.");
    await page.getByLabel(/Growth Gaps/i).fill("Add verified project evidence and expand API test coverage.");
    await page.getByLabel(/Recommended Learning Track/i).fill("Full-Stack Testing & Reliability");
    await page.getByRole("button", { name: "Publish Review" }).click();
    await expect(page.getByText("Review submitted")).toBeVisible();

    // Sign out reviewer
    await page.getByRole("button", { name: /Rohan Kapoor/i }).click();
    await page.getByRole("menuitem", { name: /Sign Out/i }).click();
    await page.waitForURL("**/login");

    // 7. HR flow: sign in as hr1@kils.test and search candidates
    await page.getByLabel("Email Address").fill("hr1@kils.test");
    await page.getByLabel("Password").fill("Demo@12345");
    await page.getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL("**/hr");
    await expect(page.getByRole("heading", { name: "HR Candidate Search" })).toBeVisible();
    await expect(page.getByText("Aarav Mehta")).toBeVisible();

    // Sign out HR
    await page.getByRole("button", { name: /Elena Vance/i }).click();
    await page.getByRole("menuitem", { name: /Sign Out/i }).click();
    await page.waitForURL("**/login");

    // 8. Admin flow: sign in as admin@kils.test, check inbox, block E2E Student
    await page.getByLabel("Email Address").fill("admin@kils.test");
    await page.getByLabel("Password").fill("Demo@12345");
    await page.getByRole("button", { name: "Sign In" }).click();
    await page.waitForURL("**/admin");
    await expect(page.getByRole("heading", { name: "Admin Platform Overview" })).toBeVisible();

    await page.goto("/admin/inboxes");
    await expect(page.getByText("E2E Visitor")).toBeVisible();

    await page.goto(`/admin/users?q=${username}`);
    await page.getByRole("button", { name: "Moderate" }).first().click();
    await page.getByLabel(/New Account Status/i).selectOption("BLOCKED");
    await page.getByLabel(/Reason/i).fill("E2E test moderation verification");
    await page.getByRole("button", { name: "Apply Status" }).click();
    await expect(page.getByText("User status updated")).toBeVisible();

    // Confirm blocked user profile now returns 404
    const blockedResp = await page.goto(`/${username}`);
    expect(blockedResp?.status()).toBe(404);
  });
});
