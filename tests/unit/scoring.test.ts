import { describe, expect, it } from "vitest";
import {
  assignSkillLevel,
  calculateConfidenceCalibration,
  calculateThreeCScores,
  canRetakeTest,
  qualifiesForReviewer,
} from "@/lib/scoring";

describe("3C Scoring & Calibration Logic", () => {
  it("rewards high confidence when correct and penalizes overconfidence when wrong", () => {
    expect(calculateConfidenceCalibration(true, "HIGH")).toBe(1.0);
    expect(calculateConfidenceCalibration(true, "MEDIUM")).toBe(0.85);
    expect(calculateConfidenceCalibration(true, "LOW")).toBe(0.65);

    expect(calculateConfidenceCalibration(false, "LOW")).toBe(0.5);
    expect(calculateConfidenceCalibration(false, "MEDIUM")).toBe(0.2);
    expect(calculateConfidenceCalibration(false, "HIGH")).toBe(0.0);
  });

  it("computes weighted 3C scores and assigns accurate levels", () => {
    const perfect = calculateThreeCScores([
      { category: "COGNITIVE", isCorrect: true, confidence: "HIGH" },
      { category: "COMPREHENSIVE", isCorrect: true, confidence: "HIGH" },
    ]);
    expect(perfect.cognitiveScore).toBe(100);
    expect(perfect.comprehensiveScore).toBe(100);
    expect(perfect.confidenceScore).toBe(100);
    expect(perfect.overallScore).toBe(100);
    expect(perfect.assignedLevel).toBe("PROFESSIONAL");

    const intermediate = calculateThreeCScores([
      { category: "COGNITIVE", isCorrect: true, confidence: "MEDIUM" },
      { category: "COGNITIVE", isCorrect: false, confidence: "LOW" },
      { category: "COMPREHENSIVE", isCorrect: true, confidence: "HIGH" },
      { category: "COMPREHENSIVE", isCorrect: false, confidence: "MEDIUM" },
    ]);
    // Cog = 50, Comp = 50, Conf = round((0.85+0.5+1.0+0.2)/4 * 100) = 64 -> Overall = 20 + 20 + 12.8 = 53
    expect(intermediate.cognitiveScore).toBe(50);
    expect(intermediate.comprehensiveScore).toBe(50);
    expect(intermediate.confidenceScore).toBe(64);
    expect(intermediate.overallScore).toBe(53);
    expect(intermediate.assignedLevel).toBe("INTERMEDIATE");
  });

  it("assigns skill level thresholds accurately", () => {
    expect(assignSkillLevel(49)).toBe("BEGINNER");
    expect(assignSkillLevel(50)).toBe("INTERMEDIATE");
    expect(assignSkillLevel(69)).toBe("INTERMEDIATE");
    expect(assignSkillLevel(70)).toBe("ADVANCED");
    expect(assignSkillLevel(84)).toBe("ADVANCED");
    expect(assignSkillLevel(85)).toBe("PROFESSIONAL");
  });

  it("unlocks reviewer mode only at Intermediate or higher", () => {
    expect(qualifiesForReviewer("UNASSESSED")).toBe(false);
    expect(qualifiesForReviewer("BEGINNER")).toBe(false);
    expect(qualifiesForReviewer("INTERMEDIATE")).toBe(true);
    expect(qualifiesForReviewer("ADVANCED")).toBe(true);
    expect(qualifiesForReviewer("PROFESSIONAL")).toBe(true);
  });

  it("enforces 7-day retake cooldown", () => {
    const now = new Date("2026-12-11T12:00:00Z");
    const sixDaysAgo = new Date("2026-12-05T13:00:00Z");
    const eightDaysAgo = new Date("2026-12-03T11:00:00Z");

    expect(canRetakeTest(null, now)).toBe(true);
    expect(canRetakeTest(sixDaysAgo, now)).toBe(false);
    expect(canRetakeTest(eightDaysAgo, now)).toBe(true);
  });
});
