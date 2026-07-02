import { describe, it, expect } from "vitest";
import { validateBase64Image, uploadSchema } from "@/lib/validators/upload";

describe("validateBase64Image", () => {
  it("should return false for empty string", () => {
    expect(validateBase64Image("")).toBe(false);
  });

  it("should return false for short string", () => {
    expect(validateBase64Image("abc")).toBe(false);
  });

  it("should return true for valid base64", () => {
    const valid = "A".repeat(200);
    expect(validateBase64Image(valid)).toBe(true);
  });
});

describe("uploadSchema", () => {
  it("should validate a correct payload", () => {
    const result = uploadSchema.safeParse({
      imageBase64: "A".repeat(200),
      careerId: "550e8400-e29b-41d4-a716-446655440000",
      locale: "en",
      sessionId: "test-session",
    });
    expect(result.success).toBe(true);
  });

  it("should reject invalid UUID for careerId", () => {
    const result = uploadSchema.safeParse({
      imageBase64: "A".repeat(200),
      careerId: "not-a-uuid",
      locale: "en",
      sessionId: "test-session",
    });
    expect(result.success).toBe(false);
  });

  it("should reject invalid locale", () => {
    const result = uploadSchema.safeParse({
      imageBase64: "A".repeat(200),
      careerId: "550e8400-e29b-41d4-a716-446655440000",
      locale: "fr",
      sessionId: "test-session",
    });
    expect(result.success).toBe(false);
  });
});
