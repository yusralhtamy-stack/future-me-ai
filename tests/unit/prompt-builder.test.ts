import { describe, it, expect } from "vitest";
import { buildCareerPrompt } from "@/lib/ai/prompt-builder";
import { CAREERS } from "@/config/careers";
import type { Career } from "@/types";

const mockCareer: Career = {
  id: "test-id",
  ...CAREERS[0],
  createdAt: new Date().toISOString(),
} as Career;

describe("buildCareerPrompt", () => {
  it("should include the career name", () => {
    const prompt = buildCareerPrompt(mockCareer);
    expect(prompt).toContain(mockCareer.nameEn);
  });

  it("should include environment", () => {
    const prompt = buildCareerPrompt(mockCareer);
    expect(prompt).toContain(mockCareer.environment);
  });

  it("should mention identity preservation", () => {
    const prompt = buildCareerPrompt(mockCareer);
    expect(prompt.toLowerCase()).toContain("identity");
  });

  it("should include accessories", () => {
    const prompt = buildCareerPrompt(mockCareer);
    mockCareer.accessories.forEach((acc) => {
      expect(prompt).toContain(acc);
    });
  });

  it("should include child name if provided", () => {
    const prompt = buildCareerPrompt(mockCareer, "Child's name: Ahmed");
    expect(prompt).toContain("Ahmed");
  });
});
