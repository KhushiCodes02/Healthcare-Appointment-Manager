import config from '../config';

interface PreVisitSummary {
  urgencyLevel: string;
  chiefComplaint: string;
  briefSummary: string;
  possibleConcerns: string[];
  suggestedQuestions: string[];
}

interface PostVisitSummary {
  easyExplanation: string;
  medicationSchedule: string;
  dietRecommendations: string[];
  lifestyleRecommendations: string[];
  followUpInstructions: string;
  warningSigns: string[];
}

/**
 * Fallback pre-visit summary when AI is unavailable
 * Generates a reasonable response without calling any API
 */
function getFallbackPreVisit(symptoms: string): PreVisitSummary {
  return {
    urgencyLevel: 'Moderate',
    chiefComplaint: symptoms.substring(0, 100),
    briefSummary: 'Based on the symptoms described, a professional medical evaluation is recommended. Please consult with your doctor for an accurate diagnosis.',
    possibleConcerns: ['Please discuss your symptoms in detail with your doctor'],
    suggestedQuestions: [
      'What is the likely cause of my symptoms?',
      'Do I need any tests or investigations?',
      'Are there any precautions I should take before the appointment?',
    ],
  };
}

/**
 * Fallback post-visit summary when AI is unavailable
 */
function getFallbackPostVisit(): PostVisitSummary {
  return {
    easyExplanation: 'Your doctor has provided a diagnosis and treatment plan. Please follow the prescribed medications and advice carefully.',
    medicationSchedule: 'Take all medications exactly as prescribed by your doctor. Do not skip doses.',
    dietRecommendations: [
      'Maintain a balanced and nutritious diet',
      'Stay well hydrated throughout the day',
      'Avoid processed and oily foods',
      'Include fresh fruits and vegetables in your meals',
    ],
    lifestyleRecommendations: [
      'Get adequate rest and sleep for 7-8 hours',
      'Engage in light physical activity as advised by your doctor',
      'Avoid stress and practice relaxation techniques',
      'Follow up with your doctor as scheduled',
    ],
    followUpInstructions: 'Follow your doctor\'s advice and schedule a follow-up appointment if needed. Contact your doctor immediately if symptoms worsen.',
    warningSigns: [
      'If symptoms worsen, seek immediate medical attention',
      'Persistent fever or severe pain',
      'Difficulty breathing or chest pain',
      'Any unusual or severe side effects from medication',
    ],
  };
}

/**
 * Generate a pre-visit summary using AI
 * Falls back to a default response if AI is not configured or fails
 */
export async function generatePreVisitSummary(
  symptoms: string,
  patientName: string
): Promise<PreVisitSummary> {
  // If no AI provider configured, return fallback immediately
  if (!config.ai.openaiKey && !config.ai.geminiKey) {
    return getFallbackPreVisit(symptoms);
  }

  try {
    if (config.ai.provider === 'openai' && config.ai.openaiKey) {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.ai.openaiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: `You are a medical AI assistant helping doctors prepare for patient consultations.
              Analyze the patient's symptoms and generate a structured pre-visit summary.
              Return a JSON object with these fields:
              - urgencyLevel: "low", "moderate", "high", or "emergency"
              - chiefComplaint: brief summary of the main issue
              - briefSummary: 2-3 sentence summary
              - possibleConcerns: array of possible concerns (2-3 items)
              - suggestedQuestions: array of 3 questions the doctor should ask`,
            },
            { role: 'user', content: `Patient: ${patientName}\nSymptoms: ${symptoms}` },
          ],
          temperature: 0.3,
          max_tokens: 500,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API returned ${response.status}`);
      }

      const data: any = await response.json();
      const content = JSON.parse(data.choices?.[0]?.message?.content || '{}');

      return {
        urgencyLevel: content.urgencyLevel || 'Moderate',
        chiefComplaint: content.chiefComplaint || symptoms.substring(0, 100),
        briefSummary: content.briefSummary || 'Please consult with your doctor for evaluation.',
        possibleConcerns: content.possibleConcerns || [],
        suggestedQuestions: content.suggestedQuestions || [],
      };
    }

    // Fallback for unknown provider or Gemini (not implemented yet)
    return getFallbackPreVisit(symptoms);
  } catch (error) {
    console.error('AI service error (pre-visit):', error);
    return getFallbackPreVisit(symptoms);
  }
}

/**
 * Generate a patient-friendly post-visit summary using AI
 */
export async function generatePostVisitSummary(
  diagnosis: string,
  clinicalNotes: string,
  prescription: string,
  followUpAdvice: string
): Promise<PostVisitSummary> {
  if (!config.ai.openaiKey && !config.ai.geminiKey) {
    return getFallbackPostVisit();
  }

  try {
    if (config.ai.provider === 'openai' && config.ai.openaiKey) {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.ai.openaiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: `You are a medical AI assistant that creates patient-friendly summaries.
              Take the doctor's diagnosis, notes, prescription, and follow-up advice and generate
              an easy-to-understand summary for the patient.
              Return JSON with: easyExplanation, medicationSchedule, dietRecommendations (array),
              lifestyleRecommendations (array), followUpInstructions, warningSigns (array).`,
            },
            {
              role: 'user',
              content: `Diagnosis: ${diagnosis}\nClinical Notes: ${clinicalNotes}\nPrescription: ${prescription}\nFollow-up: ${followUpAdvice}`,
            },
          ],
          temperature: 0.3,
          max_tokens: 700,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API returned ${response.status}`);
      }

      const data: any = await response.json();
      const content = JSON.parse(data.choices?.[0]?.message?.content || '{}');

      return {
        easyExplanation: content.easyExplanation || 'Follow your doctor\'s treatment plan.',
        medicationSchedule: content.medicationSchedule || 'Take medications as prescribed.',
        dietRecommendations: content.dietRecommendations || [],
        lifestyleRecommendations: content.lifestyleRecommendations || [],
        followUpInstructions: content.followUpInstructions || 'Follow up with your doctor as advised.',
        warningSigns: content.warningSigns || [],
      };
    }

    return getFallbackPostVisit();
  } catch (error) {
    console.error('AI service error (post-visit):', error);
    return getFallbackPostVisit();
  }
}
