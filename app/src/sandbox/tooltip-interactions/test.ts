import { click, dispatch, focus, hover, press, q, sleep } from "@ariakit/test";
import { expect, test } from "vitest";

const hoverOutside = async () => {
  await hover(document.body);
  await hover(document.body, { clientX: 10, clientY: 10 });
  await hover(document.body, { clientX: 20, clientY: 20 });
};

test("shows on hover, hides outside, and immediately reopens", async () => {
  const anchor = q.link("Tooltip anchor");

  expect(q.tooltip.maybe("Tooltip content")).not.toBeInTheDocument();
  await hover(anchor);
  expect(await q.tooltip.wait("Tooltip content")).toBeVisible();
  await hoverOutside();
  await expect.poll(q.tooltip.maybe.lazy()).not.toBeInTheDocument();

  await hover(anchor);
  expect(q.tooltip("Tooltip content")).toBeVisible();
});

test("stays open when hover is followed by keyboard focus", async () => {
  const anchor = q.link("Tooltip anchor");
  await hover(anchor);
  expect(await q.tooltip.wait("Tooltip content")).toBeVisible();
  await focus(anchor);
  await hoverOutside();
  expect(q.tooltip("Tooltip content")).toBeVisible();
});

// https://github.com/ariakit/ariakit/issues/8160
test("stays open when keyboard focus reaches the anchor during a pending hide", async () => {
  const anchor = q.button("Delayed hide anchor");
  await focus(q.button("After tooltip"));
  await hover(anchor);
  const tooltip = await q.tooltip.wait("Delayed hide content");
  await hoverOutside();
  await press.Tab();
  expect(anchor).toHaveFocus();
  expect(anchor).toHaveAttribute("data-focus-visible");
  expect(tooltip).toHaveAttribute("data-open");

  await sleep(1000);
  expect(tooltip).toHaveAttribute("data-open");

  await press.ShiftTab();
  expect(tooltip).not.toHaveAttribute("data-open");
});

test("shows on focus and hides after focus moves", async () => {
  await focus(q.link("Tooltip anchor"));
  expect(await q.tooltip.wait("Tooltip content")).toBeVisible();
  await press.Tab();
  expect(q.button("After tooltip")).toHaveFocus();
  expect(q.tooltip.maybe("Tooltip content")).not.toBeInTheDocument();
});

test("stays open after focus-visible and pointer movement", async () => {
  const anchor = q.link("Tooltip anchor");
  await press.Tab();
  expect(anchor).toHaveFocus();
  expect(await q.tooltip.wait("Tooltip content")).toBeVisible();
  await hoverOutside();
  expect(q.tooltip("Tooltip content")).toBeVisible();
  await hover(anchor);
  await hoverOutside();
  expect(q.tooltip("Tooltip content")).toBeVisible();
});

// https://github.com/ariakit/ariakit/issues/7043
test("waits again after keyboard focus is lost", async () => {
  const anchor = q.link("Tooltip anchor");
  await hover(anchor);
  expect(await q.tooltip.wait("Tooltip content")).toBeVisible();
  await press.Tab();
  await press.Tab();
  expect(q.button("After tooltip")).toHaveFocus();
  expect(q.tooltip.maybe("Tooltip content")).not.toBeInTheDocument();

  await hoverOutside();
  // Dispatch directly so the assertion runs before the timeout can expire when
  // the full suite delays the interaction helper.
  await dispatch.mouseOver(anchor);
  await dispatch.mouseEnter(anchor);
  await dispatch.mouseMove(anchor);
  expect(q.tooltip.maybe("Tooltip content")).not.toBeInTheDocument();
  expect(await q.tooltip.wait("Tooltip content")).toBeVisible();
});

test("Escape from tooltip content restores its anchor", async () => {
  const anchor = q.link("Tooltip anchor");
  await hover(anchor);
  expect(await q.tooltip.wait("Tooltip content")).toBeVisible();
  await click(q.tooltip("Tooltip content"));

  await press.Escape();
  expect(q.tooltip.maybe("Tooltip content")).not.toBeInTheDocument();
  expect(anchor).toHaveFocus();
});

// https://github.com/ariakit/ariakit/issues/7622
test("Escape keeps the tooltip closed when the anchor has pointer focus", async () => {
  const anchor = q.link("Tooltip anchor");
  await hover(anchor);
  expect(await q.tooltip.wait("Tooltip content")).toBeVisible();
  await click(anchor);
  expect(anchor).toHaveFocus();
  expect(anchor).not.toHaveAttribute("data-focus-visible");
  expect(q.tooltip("Tooltip content")).toBeVisible();

  // The key press makes the anchor focus-visible, which shows the tooltip in
  // other cases.
  await press.Escape();
  expect(anchor).toHaveAttribute("data-focus-visible");
  expect(q.tooltip.maybe("Tooltip content")).not.toBeInTheDocument();
});

test("shows when the mouse moves over the anchor without entering it", async () => {
  // A page that hydrates under a resting mouse misses the enter, so a move over
  // the anchor is the first mouse event that the anchor gets.
  await dispatch.mouseMove(q.link("Tooltip anchor"));
  expect(await q.tooltip.wait("Tooltip content")).toBeVisible();
});
