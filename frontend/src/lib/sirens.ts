export type SirensPlacement = "home" | "listen" | "stream" | "guide" | "transcripts";

export function sirensUrl(placement: SirensPlacement, streamName?: string) {
  const url = new URL(import.meta.env.PUBLIC_SIRENS_URL || "https://sirens.app/");
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Invalid Sirens URL");
  url.searchParams.set("utm_source", "crimeisdown");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", "crimeisdown");
  url.searchParams.set("utm_content", placement);
  if (streamName) {
    url.hash = new URLSearchParams({
      prompt: `What was reported recently on ${streamName}? Include times and sources.`,
    }).toString();
  }
  return url.href;
}
