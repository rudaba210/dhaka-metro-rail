import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, role: "rider" | "admin") {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(`demo-${role}@example.test`);
  await page.getByLabel("Password", { exact: true }).fill("demo-test-only-2026");
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test("rider submits a report and sees the administrator's status update", async ({ page, browser }) => {
  await signIn(page, "rider");
  await page.goto("/lost-found");
  await page.getByRole("tab", { name: "Report Lost Item" }).click();
  await page.locator("#title").fill("E2E umbrella");
  await page.locator("#location").fill("Farmgate");
  await page.locator("#date").fill("2026-12-01");
  await page.locator("#contact").fill("demo-rider@example.test");
  await page.locator("#description").fill("A black folding umbrella");
  await page.getByRole("button", { name: "Submit Report" }).click();
  const report = page.getByRole("listitem").filter({ hasText: "E2E umbrella" });
  await expect(report).toContainText("Submitted");
  const reference = await report.getByText(/^LF-/).innerText();

  const admin = await browser.newPage();
  try {
    await signIn(admin, "admin");
    await admin.goto("/admin/lost-found");
    await admin.getByRole("tab", { name: "User Reports" }).click();
    await admin.getByLabel(`Status for ${reference}`).selectOption("possible_match");
    await expect(admin.getByLabel(`Status for ${reference}`)).toHaveValue("possible_match");
    await page.reload();
    await page.getByRole("tab", { name: "My reports" }).click();
    await expect(report).toContainText("Possible match");
    await page.getByLabel("Language / ভাষা").selectOption("bn");
    await expect(report).toContainText("সম্ভাব্য মিল");
  } finally {
    await admin.close();
  }
});

test("trip planner shows the fare in both directions and supports Bangla", async ({ page }) => {
  await page.goto("/trip-planner");
  await expect(page.getByText("৳100")).toBeVisible();
  await page.getByRole("button", { name: "Swap stations" }).click();
  await expect(page.getByLabel("From", { exact: true })).toHaveValue("15");
  await expect(page.getByText("৳100")).toBeVisible();
  await page.getByLabel("To", { exact: true }).selectOption("15");
  await expect(page.getByText("Choose two different stations.")).toBeVisible();
  await page.getByLabel("Language / ভাষা").selectOption("bn");
  await expect(page.getByRole("heading", { name: "যাত্রা পরিকল্পনা" })).toBeVisible();
});

test("admins assign cases, confirm matches, and publish route-specific alerts", async ({ page, browser }) => {
  await signIn(page, "rider");
  await page.goto("/lost-found");
  await page.getByRole("tab", { name: "Report Lost Item" }).click();
  await page.locator("#title").fill("Operations test notebook");
  await page.locator("#location").fill("Farmgate");
  await page.locator("#date").fill("2026-12-01");
  await page.locator("#contact").fill("demo-rider@example.test");
  await page.locator("#description").fill("A blue hardcover notebook");
  await page.getByLabel("Item category").selectOption("documents");
  await page.getByRole("button", { name: "Submit Report" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Operations test notebook" })).toContainText("Submitted");

  const admin = await browser.newPage();
  try {
    await signIn(admin, "admin");
    await admin.goto("/admin/lost-found");
    await admin.getByRole("button", { name: "Add New Found Item" }).click();
    const dialog = admin.getByRole("dialog");
    await dialog.getByLabel("Item category").selectOption("documents");
    await dialog.locator('input[name="title"]').fill("Blue notebook");
    await dialog.locator('input[name="location"]').fill("Farmgate");
    await dialog.locator('textarea[name="description"]').fill("Blue hardcover");
    await dialog.locator('button[type="submit"]').click();
    await expect(dialog).toBeHidden();

    await admin.goto("/admin/operations");
    await admin.getByLabel("Station", { exact: true }).selectOption("farmgate");
    await admin.getByLabel("Assign Operations test notebook").selectOption({ label: "Demo Admin" });
    await expect(admin.getByRole("status")).toHaveText("Assignment saved.");
    await admin.getByRole("tab", { name: "Lost & Found matches" }).click();
    await admin.getByRole("button", { name: "Confirm possible match" }).click();
    await expect(admin.getByRole("status")).toContainText("Match confirmed");

    await admin.getByRole("tab", { name: "Service alerts" }).click();
    await admin.getByLabel("Title", { exact: true }).fill("Farmgate platform delay");
    await admin.getByLabel("Message").fill("Allow extra time at Farmgate.");
    await admin.getByRole("checkbox", { name: "Farmgate" }).check();
    await admin.getByRole("button", { name: "Save alert" }).click();
    await expect(admin.getByRole("status")).toHaveText("Service alert saved.");
  } finally {
    await admin.close();
  }

  await page.reload();
  await page.getByRole("tab", { name: "My reports" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Operations test notebook" })).toContainText("possible match at Farmgate");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Farmgate platform delay" })).toBeVisible();
  await page.goto("/schedule");
  await expect(page.getByRole("heading", { name: "Farmgate platform delay" })).toBeVisible();
  await page.goto("/trip-planner");
  await expect(page.getByRole("heading", { name: "Farmgate platform delay" })).toBeVisible();
  await page.getByRole("button", { name: "Save route", exact: true }).click();
  await expect(page.getByRole("button", { name: "Remove saved route" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Saved routes" })).toBeVisible();
  await page.getByLabel("To", { exact: true }).selectOption("1");
  await expect(page.getByRole("heading", { name: "Farmgate platform delay" })).toHaveCount(0);
  await page.getByRole("button", { name: "Uttara North → Motijheel" }).click();
  await expect(page.getByRole("heading", { name: "Farmgate platform delay" })).toBeVisible();
  await page.getByRole("button", { name: "Remove saved route" }).click();
  await expect(page.getByRole("heading", { name: "Saved routes" })).toHaveCount(0);
});

test("schedule estimates use Dhaka time and roll into the next service day", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-11T03:00:00Z") });
  await page.goto("/schedule");
  const departures = page.getByRole("list", { name: "Upcoming estimated departures" });
  await expect(departures.getByRole("listitem").first()).toContainText("15:00");
  await page.getByLabel("Direction", { exact: true }).selectOption("northbound");
  await expect(departures.getByRole("listitem").first()).toContainText("15:20");
  await page.getByLabel("Boarding station").selectOption("14");
  await expect(departures.getByRole("listitem").first()).toContainText("15:23");
  await page.getByRole("tab", { name: "Saturday" }).click();
  await expect(page.getByRole("link", { name: "Download timetable CSV" }))
    .toHaveAttribute("download", "mrt-line-6-saturday-northbound.csv");

  await page.clock.setSystemTime(new Date("2026-12-11T18:00:00+06:00"));
  await page.clock.runFor(15_000);
  await expect(departures.getByRole("listitem").first()).not.toContainText("15:23");

  await page.clock.setSystemTime(new Date("2026-12-11T23:00:00+06:00"));
  await page.clock.runFor(15_000);
  await expect(departures.getByRole("listitem").first()).toContainText("Tomorrow");
  await expect(departures.getByRole("listitem").first()).toContainText("07:18");
});
