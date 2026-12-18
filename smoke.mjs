import { preview } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 780 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(4500);
  await page.addInitScript(() => {
    navigator.setAppBadge = async (count) => { window.badgeCount = count; };
    navigator.clearAppBadge = async () => { window.badgeCount = 0; };
  });
  const expectBadge = (count) =>
    page.waitForFunction((n) => window.badgeCount === n, count);
  page.on("pageerror", (e) => console.error(e));
  await page.goto(server.resolvedUrls.local[0]);
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Entrar na demonstração");
  await expectBadge(3);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.getByRole("button", { name: "Fechar aviso" }).first().click();
  await click("Responder agora");
  await page.getByText("😐 Neutro", { exact: true }).click();
  await page.getByText("😌 Calma").click();
  await page.getByText("💼 Trabalho").click();
  await page.getByText("🕊️ Paz").click();
  assert.equal(await page.getByRole("checkbox", { checked: true }).count(), 2);
  await page.getByText("💼 Trabalho").click();
  await page.reload();
  await page.getByRole("radio", { checked: true }).waitFor();
  await click("Enviar respostas");
  await click("Ver formulários");
  await page.getByText(/2 pendentes/).waitFor();
  await expectBadge(2);
  await page.getByText("Avaliação 9-Box").click();
  assert.equal(await page.getByRole("radio").count(), 0);
  await page.locator("select").selectOption({ index: 1 });
  await page.getByRole("radio").first().check();
  await page.locator("select").selectOption({ index: 2 });
  assert.equal(await page.getByRole("radio", { checked: true }).count(), 0);
  await page.locator("select").selectOption({ index: 1 });
  assert.equal(await page.getByRole("radio", { checked: true }).count(), 1);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    assert(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.querySelector(".shell").offsetWidth === innerWidth,
      ),
    );
  }
  for (const group of await page.locator(".choices").all())
    await group.getByRole("radio").first().check();
  await click("Enviar respostas");
  await click("Ver formulários");
  await page.getByText("Avaliação 9-Box").click();
  await page.locator("select option:disabled").waitFor({ state: "attached" });
  assert.match(
    await page.locator("select option:disabled").innerText(),
    /Bruno/,
  );
  await click("Ajustes");
  await page.getByLabel("Perfil de demonstração").selectOption("team");
  await expectBadge(1);
  await page.locator("nav").getByText("Formulários").click();
  assert.equal(await page.getByText("Avaliação 9-Box").count(), 0);
  await page.getByText("E-NPS", { exact: true }).click();
  await page.getByRole("radio", { name: "0", exact: true }).check();
  await page.getByRole("textbox").fill("Exemplo");
  await click("Ajustes");
  await page.getByLabel("Perfil de demonstração").selectOption("leader");
  await click("Início");
  await page.getByText("Meu PDI").click();
  await page.getByText("Minhas ações").waitFor();
  await click("Ajustes");
  for (let i = 0; i < 5; i++)
    await page.getByLabel("Tipo de aviso").selectOption(String(i));
  await click("Testar agora");
  await page.getByRole("status").waitFor();
  await page.context().setOffline(true);
  await page.reload();
  await click("Início");
  await page.getByText("2 pendentes").waitFor();
  assert.equal(await page.getByText("Instalar aplicativo").count(), 0);
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("Ajustes");
  await click("Sair");
  await expectBadge(0);
  console.log(
    "OK: login, rascunho, envio, PDI, preferências, avisos e recarga offline",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
