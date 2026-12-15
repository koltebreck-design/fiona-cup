import { describe, expect, it } from "vitest";
import { installView, IPHONE_STEPS } from "@/lib/install";

const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
const CHROME_IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1";
const INSTAGRAM = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 360.0.0";
const FACEBOOK = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/490.0]";
const WEBVIEW = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15";

describe("install view", () => {
  it("goes straight into the app once it's on the home screen", () => {
    expect(installView(SAFARI, true)).toBe("installed");
    expect(installView(ANDROID, true)).toBe("installed");
  });
  it("shows the steps in Safari and other iPhone browsers", () => {
    expect(installView(SAFARI, false)).toBe("iphone");
    expect(installView(CHROME_IOS, false)).toBe("iphone");
  });
  it("sends links opened inside another app to Safari first", () => {
    expect(installView(INSTAGRAM, false)).toBe("iphone-in-app");
    expect(installView(FACEBOOK, false)).toBe("iphone-in-app");
    expect(installView(WEBVIEW, false)).toBe("iphone-in-app");
  });
  it("offers the Install button on Android, and a fallback elsewhere", () => {
    expect(installView(ANDROID, false)).toBe("android");
    expect(installView(MAC, false)).toBe("other");
  });
  it("has four iPhone steps, ending on Add", () => {
    expect(IPHONE_STEPS).toHaveLength(4);
    expect(IPHONE_STEPS.at(-1)?.title).toBe("Tap Add");
  });
  it("plays each step long enough to read, without dragging", () => {
    for (const s of IPHONE_STEPS) {
      expect(s.ms).toBeGreaterThanOrEqual(3500);
      expect(s.ms).toBeLessThanOrEqual(8000);
    }
  });
});
