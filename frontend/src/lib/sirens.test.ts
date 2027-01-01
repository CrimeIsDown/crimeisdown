import { expect, it } from "vitest";
import { sirensPrefillUrl } from "./home-search-context";
import { sirensUrl } from "./sirens";

it("keeps referral parameters independent of the homepage draft", () => {
  const url = new URL(sirensPrefillUrl("Example & Test", sirensUrl("home")));
  expect(Object.fromEntries(url.searchParams)).toEqual({
    utm_source: "crimeisdown",
    utm_medium: "referral",
    utm_campaign: "crimeisdown",
    utm_content: "home",
  });
  expect(new URLSearchParams(url.hash.slice(1)).get("prompt")).toContain("Example & Test");
});

it("passes the public stream name only in the draft fragment", () => {
  const url = new URL(sirensUrl("stream", "Fire & EMS"));
  expect(url.searchParams.get("utm_content")).toBe("stream");
  expect(url.search).not.toContain("Fire");
  expect(new URLSearchParams(url.hash.slice(1)).get("prompt")).toContain("Fire & EMS");
  expect(new URL(sirensUrl("transcripts")).hash).toBe("");
});
