// Local storage utilities for the survey application
import { Survey, Question, LogicRule } from '../components/survey/SurveyContext';

const STORAGE_KEY = 'ai_survey_builder_surveys';

export interface SurveyResponse {
  id: string;
  surveyId: string;
  responses: Record<string, any>;
  submittedAt: string;
}

// Helper function to generate unique IDs
export function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

// Survey storage functions
export function saveSurvey(survey: Survey): void {
  const surveys = getAllSurveys();
  const existingIndex = surveys.findIndex(s => s.id === survey.id);
  
  if (existingIndex >= 0) {
    surveys[existingIndex] = survey;
  } else {
    surveys.push(survey);
  }
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(surveys));
}

export function getAllSurveys(): Survey[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error loading surveys from localStorage:', error);
    return [];
  }
}

export function getSurveyById(id: string): Survey | null {
  const surveys = getAllSurveys();
  return surveys.find(s => s.id === id) || null;
}

export function deleteSurvey(id: string): void {
  const surveys = getAllSurveys().filter(s => s.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(surveys));
  
  // Also delete responses for this survey
  deleteSurveyResponses(id);
}

export function createNewSurvey(userId: string): Survey {
  const now = new Date().toISOString();
  const survey: Survey = {
    id: generateId(),
    title: 'Untitled Survey',
    status: 'draft',
    userId,
    createdAt: now,
    updatedAt: now,
    questions: [],
    logicRules: []
  };
  
  saveSurvey(survey);
  return survey;
}

// Response storage functions
const RESPONSES_STORAGE_KEY = 'ai_survey_builder_responses';

export function saveResponse(response: SurveyResponse): void {
  const responses = getAllResponses();
  responses.push(response);
  localStorage.setItem(RESPONSES_STORAGE_KEY, JSON.stringify(responses));
}

export function getAllResponses(): SurveyResponse[] {
  try {
    const stored = localStorage.getItem(RESPONSES_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error loading responses from localStorage:', error);
    return [];
  }
}

export function getResponsesBySurveyId(surveyId: string): SurveyResponse[] {
  return getAllResponses().filter(r => r.surveyId === surveyId);
}

export function deleteSurveyResponses(surveyId: string): void {
  const responses = getAllResponses().filter(r => r.surveyId !== surveyId);
  localStorage.setItem(RESPONSES_STORAGE_KEY, JSON.stringify(responses));
}

// Structure for AI generation parameters
export interface AIGenerationParams {
  description: string;
  numQuestions: number;
  audience: string;
  tone: string;
  types: string[];
  domain: string;
  keywords: string;
  additionalInfo: string;
}

// Create structured prompt for AI generation
function createStructuredPrompt(params: AIGenerationParams): string {
  const keywordsList = params.keywords ? params.keywords.split(',').map(k => k.trim()).filter(k => k) : [];
  const typesList = params.types.length > 0 ? params.types.join(', ') : 'any appropriate type';
  
  return `You are an expert survey designer. Create ${params.numQuestions} questions based on the following:

- *Goal:* ${params.description}
- *Audience:* ${params.audience || 'General audience'}
- *Tone:* ${params.tone}
- *Keywords:* ${keywordsList.length > 0 ? keywordsList.join(', ') : 'Not specified'}
- *Required Types:* ${typesList}
- *Domain:* ${params.domain || 'General'}
- *Additional Context:* ${params.additionalInfo || 'None'}

---

Instructions: Frame genuine, high-quality questions that are contextually relevant and engaging. Do not just copy the keywords. Each question should be meaningful and serve the survey's goals. Consider the target audience and use the appropriate tone throughout.`;
}

// Mock AI generation function
export async function mockAIGeneration(prompt: string, numQuestions: number = 5): Promise<Question[]> {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 1000));
  
  const questionTypes: Array<'mcq' | 'rating' | 'text' | 'upload' | 'calendar'> = ['mcq', 'rating', 'text', 'upload', 'calendar'];
  const questions: Question[] = [];
  
  for (let i = 0; i < numQuestions; i++) {
    const type = questionTypes[Math.floor(Math.random() * questionTypes.length)];
    const questionId = generateId();
    
    let question: Question = {
      id: questionId,
      internalId: questionId,
      order: i + 1,
      text: `Generated question ${i + 1} based on: ${prompt.substring(0, 50)}...`,
      type,
      locked: false
    };
    
    // Add options for MCQ questions
    if (type === 'mcq') {
      question.options = [
        { id: generateId(), label: 'Option A' },
        { id: generateId(), label: 'Option B' },
        { id: generateId(), label: 'Option C' },
        { id: generateId(), label: 'Option D' }
      ];
    }
    
    // Add settings for rating questions
    if (type === 'rating') {
      question.settings = {
        scale: 5,
        lowLabel: 'Poor',
        highLabel: 'Excellent'
      };
    }
    
    questions.push(question);
  }
  
  return questions;
}

// Enhanced AI generation with structured prompts
export async function mockAIGenerationStructured(params: AIGenerationParams): Promise<Question[]> {
  const structuredPrompt = createStructuredPrompt(params);
  console.log('Structured AI Prompt:', structuredPrompt); // For demonstration/debugging
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 1000));
  
  // Use the specified question types if provided, otherwise use all types
  const allowedTypes = params.types.length > 0 ? params.types : ['mcq', 'rating', 'text', 'upload', 'calendar'];
  const questionTypes: Array<'mcq' | 'rating' | 'text' | 'upload' | 'calendar'> = 
    allowedTypes.filter(type => ['mcq', 'rating', 'text', 'upload', 'calendar'].includes(type)) as Array<'mcq' | 'rating' | 'text' | 'upload' | 'calendar'>;
  
  const questions: Question[] = [];
  
  // Generate more contextual questions based on the structured prompt
  const sampleQuestions = generateContextualQuestions(params);
  
  for (let i = 0; i < params.numQuestions; i++) {
    const type = questionTypes[i % questionTypes.length] || 'mcq';
    const questionId = generateId();
    
    let question: Question = {
      id: questionId,
      internalId: questionId,
      order: i + 1,
      text: sampleQuestions[i] || `How would you rate your experience with ${params.description}?`,
      type,
      locked: false
    };
    
    // Add options for MCQ questions
    if (type === 'mcq') {
      question.options = [
        { id: generateId(), label: 'Excellent' },
        { id: generateId(), label: 'Good' },
        { id: generateId(), label: 'Average' },
        { id: generateId(), label: 'Poor' }
      ];
    }
    
    // Add settings for rating questions
    if (type === 'rating') {
      question.settings = {
        scale: 5,
        lowLabel: 'Poor',
        highLabel: 'Excellent'
      };
    }
    
    questions.push(question);
  }
  
  return questions;
}

// Generate contextual questions based on parameters
function generateContextualQuestions(params: AIGenerationParams): string[] {
  const questions = [];
  const keywords = params.keywords ? params.keywords.split(',').map(k => k.trim()).filter(k => k) : [];
  
  // Generate questions based on domain and keywords
  if (params.domain === 'Healthcare & Medical') {
    questions.push(
      'How satisfied are you with the quality of medical care you received?',
      'How would you rate the communication with your healthcare provider?',
      'What aspects of the healthcare service could be improved?',
      'How convenient was the appointment scheduling process?',
      'Would you recommend this healthcare facility to others?'
    );
  } else if (params.domain === 'Education & Training') {
    questions.push(
      'How effective was the training program in meeting your learning objectives?',
      'How would you rate the quality of the instructional materials?',
      'What topics would you like to see covered in future training?',
      'How satisfied are you with the instructor\'s teaching methods?',
      'How likely are you to apply what you learned in your work?'
    );
  } else if (params.domain === 'Technology & IT') {
    questions.push(
      'How user-friendly do you find our software interface?',
      'What features would you like to see added to the platform?',
      'How would you rate the system\'s performance and speed?',
      'Have you experienced any technical issues recently?',
      'How satisfied are you with our technical support?'
    );
  } else {
    // Generic questions based on description and keywords
    if (keywords.includes('satisfaction') || keywords.includes('feedback')) {
      questions.push(`How satisfied are you with ${params.description}?`);
    }
    if (keywords.includes('quality')) {
      questions.push(`How would you rate the quality of ${params.description}?`);
    }
    if (keywords.includes('improvement')) {
      questions.push(`What improvements would you suggest for ${params.description}?`);
    }
    if (keywords.includes('recommendation')) {
      questions.push(`How likely are you to recommend this to others?`);
    }
    
    // Add generic questions
    questions.push(
      `What is your overall experience with ${params.description}?`,
      `What do you like most about ${params.description}?`,
      `What challenges have you faced with ${params.description}?`,
      `How can we improve your experience?`,
      `Any additional comments or suggestions?`
    );
  }
  
  return questions;
}

// Initialize with sample data if empty
export function initializeSampleData(): void {
  const surveys = getAllSurveys();
  if (surveys.length === 0) {
    const now = new Date().toISOString();
    const sampleSurvey: Survey = {
      id: generateId(),
      title: 'Sample Customer Feedback Survey',
      status: 'draft',
      userId: 'mock-user',
      createdAt: now,
      updatedAt: now,
      questions: [
        {
          id: generateId(),
          internalId: generateId(),
          order: 1,
          text: 'How satisfied are you with our service?',
          type: 'rating',
          settings: { scale: 5, lowLabel: 'Very Dissatisfied', highLabel: 'Very Satisfied' },
          locked: false
        },
        {
          id: generateId(),
          internalId: generateId(),
          order: 2,
          text: 'Which features do you use most?',
          type: 'mcq',
          options: [
            { id: generateId(), label: 'Dashboard' },
            { id: generateId(), label: 'Reports' },
            { id: generateId(), label: 'Analytics' },
            { id: generateId(), label: 'Settings' }
          ],
          locked: false
        },
        {
          id: generateId(),
          internalId: generateId(),
          order: 3,
          text: 'Any additional feedback?',
          type: 'text',
          locked: false
        }
      ],
      logicRules: []
    };
    
    saveSurvey(sampleSurvey);
  }
}