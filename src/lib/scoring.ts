import type { ConfidenceLevel, QuestionCategory, SkillLevel } from "@prisma/client";
import { TEST_RETAKE_COOLDOWN_DAYS } from "./constants";

export interface AnswerForScoring {
  category: QuestionCategory;
  isCorrect: boolean;
  confidence: ConfidenceLevel;
}

export interface ThreeCResult {
  cognitiveScore: number;
  comprehensiveScore: number;
  confidenceScore: number;
  overallScore: number;
  assignedLevel: SkillLevel;
}

/**
 * Computes calibration points for a single question based on correctness and stated confidence.
 * High confidence + correct = 1.0 (well calibrated mastery)
 * Medium confidence + correct = 0.85
 * Low confidence + correct = 0.65 (correct, but under-confident)
 * Low confidence + incorrect = 0.50 (appropriately cautious about uncertainty)
 * Medium confidence + incorrect = 0.20
 * High confidence + incorrect = 0.0 (severe overconfidence penalty)
 */
export function calculateConfidenceCalibration(
  isCorrect: boolean,
  confidence: ConfidenceLevel
): number {
  if (isCorrect) {
    switch (confidence) {
      case "HIGH":
        return 1.0;
      case "MEDIUM":
        return 0.85;
      case "LOW":
        return 0.65;
    }
  } else {
    switch (confidence) {
      case "LOW":
        return 0.5;
      case "MEDIUM":
        return 0.2;
      case "HIGH":
        return 0.0;
    }
  }
}

export function assignSkillLevel(overallScore: number): SkillLevel {
  if (overallScore >= 85) return "PROFESSIONAL";
  if (overallScore >= 70) return "ADVANCED";
  if (overallScore >= 50) return "INTERMEDIATE";
  return "BEGINNER";
}

export function calculateThreeCScores(answers: AnswerForScoring[]): ThreeCResult {
  if (answers.length === 0) {
    return {
      cognitiveScore: 0,
      comprehensiveScore: 0,
      confidenceScore: 0,
      overallScore: 0,
      assignedLevel: "BEGINNER",
    };
  }

  const cognitiveAnswers = answers.filter((a) => a.category === "COGNITIVE");
  const comprehensiveAnswers = answers.filter((a) => a.category === "COMPREHENSIVE");

  const cognitiveScore =
    cognitiveAnswers.length > 0
      ? Math.round(
          (cognitiveAnswers.filter((a) => a.isCorrect).length / cognitiveAnswers.length) * 100
        )
      : 0;

  const comprehensiveScore =
    comprehensiveAnswers.length > 0
      ? Math.round(
          (comprehensiveAnswers.filter((a) => a.isCorrect).length / comprehensiveAnswers.length) *
            100
        )
      : 0;

  const calibrationSum = answers.reduce(
    (sum, a) => sum + calculateConfidenceCalibration(a.isCorrect, a.confidence),
    0
  );
  const confidenceScore = Math.round((calibrationSum / answers.length) * 100);

  // Weighted overall: 40% Cognitive, 40% Comprehensive, 20% Confidence calibration
  const overallScore = Math.round(
    cognitiveScore * 0.4 + comprehensiveScore * 0.4 + confidenceScore * 0.2
  );

  return {
    cognitiveScore,
    comprehensiveScore,
    confidenceScore,
    overallScore,
    assignedLevel: assignSkillLevel(overallScore),
  };
}

export function qualifiesForReviewer(level: SkillLevel): boolean {
  return level === "INTERMEDIATE" || level === "ADVANCED" || level === "PROFESSIONAL";
}

export function getNextRetakeDate(lastSubmittedAt: Date): Date {
  const next = new Date(lastSubmittedAt);
  next.setDate(next.getDate() + TEST_RETAKE_COOLDOWN_DAYS);
  return next;
}

export function canRetakeTest(lastSubmittedAt: Date | null, now = new Date()): boolean {
  if (!lastSubmittedAt) return true;
  return now.getTime() >= getNextRetakeDate(lastSubmittedAt).getTime();
}
