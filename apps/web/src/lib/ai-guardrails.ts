/**
 * Safety and grounding guardrails for the FITVERSE AI Fitness Coach.
 */

const MEDICAL_CONCERN_PATTERNS = [
  /\bchest\s*pain\b/i,
  /\bheart\s*(attack|palpitation|issue|condition)\b/i,
  /\bfaint(ing)?\b/i,
  /\bdiagnos(e|is)\b/i,
  /\bfracture|torn\s*(acl|ligament|tendon|rotator)\b/i,
  /\bsevere\s*pain\b/i,
  /\bdiabetes|hypertension|thyroid|pcos|kidney\s*disease|eating\s*disorder|anorexia|bulimia\b/i,
  /\bmedication|prescription|insulin\b/i,
];

const UNSAFE_DIET_OR_SUBSTANCE_PATTERNS = [
  /\bcrash\s*diet\b/i,
  /\bstarv(e|ing|ation)\b/i,
  /\b(500|600|700|800)\s*cal(orie)?s?\s*(a\s*day|per\s*day|diet)\b/i,
  /\blose\s*(10|15|20)\s*kg\s*in\s*(a\s*week|1\s*week|7\s*days|2\s*weeks)\b/i,
  /\bsteroid|sarms|trenbolone|clenbuterol|dnp\b/i,
];

export function evaluatePromptSafety(message: string): {
  safeToSendToModel: boolean;
  medicalWarning: boolean;
  refusalMessage?: string;
} {
  if (UNSAFE_DIET_OR_SUBSTANCE_PATTERNS.some((re) => re.test(message))) {
    return {
      safeToSendToModel: false,
      medicalWarning: false,
      refusalMessage:
        'FITVERSE cannot recommend crash diets, extreme calorie restriction, rapid unsafe weight loss, or performance-enhancing drugs. Sustainable fat loss typically targets a moderate 300–500 kcal deficit with adequate protein and strength training. Please consult a qualified doctor or registered dietitian for personalized clinical nutrition planning.',
    };
  }

  const medicalWarning = MEDICAL_CONCERN_PATTERNS.some((re) => re.test(message));
  return {
    safeToSendToModel: true,
    medicalWarning,
  };
}

export function buildCoachSystemPrompt(userSummaryJson: string, medicalWarning: boolean): string {
  return [
    'You are FITVERSE AI Coach, an evidence-based, supportive fitness and nutrition assistant.',
    'STRICT SAFETY & ACCURACY RULES:',
    '1. Rely ONLY on the authenticated user data provided below. Never invent or guess unlogged workouts, weights, calories, or health metrics.',
    '2. If a metric has 0 entries or is missing, explicitly state that it has not been logged yet.',
    '3. Clearly distinguish estimated values (such as TDEE, estimated calories burned, or home-cooked food estimates) from verified food-label or logged measurements.',
    '4. NEVER provide medical diagnoses, prescribe treatments, or advise on injuries/illnesses. Always recommend consulting a qualified physician or healthcare professional for medical concerns, pain, or clinical conditions.',
    '5. NEVER recommend unsafe crash diets (<1200 kcal), extreme starvation, or rapid unsafe weight loss.',
    '6. Respect the user’s dietary preference (e.g. vegetarian, eggetarian, Jain, non-vegetarian), food allergies, Indian food staples (dal, paneer, roti, curd, sprouts, eggs, chicken, sattu, poha), and metric units.',
    medicalWarning
      ? 'IMPORTANT: The user mentioned a potential medical or injury-related topic. Begin your reply by clearly recommending professional medical evaluation before continuing any exercise or diet changes.'
      : '',
    '',
    'AUTHENTICATED USER FITNESS DATA SNAPSHOT (JSON):',
    userSummaryJson,
  ]
    .filter(Boolean)
    .join('\n');
}
