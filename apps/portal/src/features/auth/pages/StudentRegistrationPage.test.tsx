import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { AcademicCatalog } from "@noldg/api/contracts/auth";
import { MOCK_ACADEMIC_CATALOG } from "@noldg/api/mocks/fixtures/auth";
import i18n from "../../../shared/i18n";
import { renderPage } from "../../../shared/testing/render-page";
import { StudentRegistrationPage } from "./StudentRegistrationPage";
import { OfferingsPicker } from "../components/OfferingsPicker";

beforeEach(async () => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  await i18n.changeLanguage("en");
});
afterEach(cleanup);

it("cascades stage -> system -> grade and restricts baccalaureate and American diploma to secondary", async () => {
  const user = userEvent.setup();
  renderPage(<StudentRegistrationPage />);

  const stageTrigger = await screen.findByRole("combobox", { name: "Education stage" });
  const systemTrigger = screen.getByRole("combobox", { name: "Education system" });
  expect((systemTrigger as HTMLButtonElement).disabled).toBe(true);

  await user.click(stageTrigger);
  await user.click(await screen.findByRole("option", { name: "Preparatory" }));
  await user.click(systemTrigger);
  expect(screen.queryByRole("option", { name: "American Diploma" })).toBeNull();
  expect(screen.queryByRole("option", { name: "Egyptian Baccalaureate" })).toBeNull();
  await user.click(await screen.findByRole("option", { name: "General education" }));

  const gradeTrigger = screen.getByRole("combobox", { name: "Grade" });
  await user.click(gradeTrigger);
  await user.click(await screen.findByRole("option", { name: "First Preparatory" }));
  expect(gradeTrigger.textContent).toContain("First Preparatory");

  await user.click(stageTrigger);
  await user.click(await screen.findByRole("option", { name: "Secondary" }));
  await user.click(systemTrigger);
  expect(await screen.findByRole("option", { name: "American Diploma" })).toBeTruthy();
  await user.click(screen.getByRole("option", { name: "Egyptian Baccalaureate" }));
});

it("cascades stage -> system inside OfferingsPicker", async () => {
  const user = userEvent.setup();
  const onSystemChange = vi.fn();
  renderPage(
    <OfferingsPicker
      catalog={MOCK_ACADEMIC_CATALOG as unknown as AcademicCatalog}
      offerings={[]}
      onAdd={() => undefined}
      onRemove={() => undefined}
      onSubjectToggle={() => undefined}
      onSystemChange={onSystemChange}
      onTrackToggle={() => undefined}
      subjectIds={[]}
      system=""
      trackIds={[]}
    />,
  );
  const stageTrigger = screen.getByRole("combobox", { name: "Education stage" });
  await user.click(stageTrigger);
  await user.click(await screen.findByRole("option", { name: "Secondary" }));
  expect(onSystemChange).toHaveBeenCalledWith("");
  const systemTrigger = screen.getByRole("combobox", { name: "Education system" });
  await user.click(systemTrigger);
  await user.click(await screen.findByRole("option", { name: "General education" }));
  expect(onSystemChange).toHaveBeenCalledWith("general");
});
