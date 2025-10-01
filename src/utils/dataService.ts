// Data service that handles both localStorage and Supabase operations
import { Survey, Question, LogicRule } from '../components/survey/SurveyContext';
import { projectId, publicAnonKey } from './supabase/info';
import supabase from './supabase/client';

const API_BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-89508eda`;

export interface SurveyResponse {
  id: string;
  surveyId: string;
  responses: Record<string, any>;
  submittedAt: string;
}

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

// Helper function to generate unique IDs
export function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

// Helper function to make API calls
async function apiCall(endpoint: string, options: RequestInit = {}): Promise<any> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${publicAnonKey}`,
    ...options.headers,
  };

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API call failed: ${response.status} - ${error}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`API call to ${endpoint} failed:`, error);
    throw error;
  }
}

// Survey operations
export async function saveSurvey(survey: Survey): Promise<void> {
  try {
    const response = await apiCall('/surveys', {
      method: 'POST',
      body: JSON.stringify(survey),
    });
    return response;
  } catch (error) {
    console.error('Failed to save survey:', error);
    // Fallback to localStorage if API fails
    try {
      const surveys = JSON.parse(localStorage.getItem('ai_survey_builder_surveys') || '[]');
      const existingIndex = surveys.findIndex((s: Survey) => s.id === survey.id);
      if (existingIndex >= 0) {
        surveys[existingIndex] = survey;
      } else {
        surveys.push(survey);
      }
      localStorage.setItem('ai_survey_builder_surveys', JSON.stringify(surveys));
      console.log('Survey saved to localStorage as fallback');
    } catch (fallbackError) {
      console.error('Failed to save to localStorage:', fallbackError);
      throw error;
    }
  }
}

export async function getAllSurveys(): Promise<Survey[]> {
  try {
    const data = await apiCall('/surveys');
    return data.surveys || [];
  } catch (error) {
    console.error('Failed to get surveys from API, trying localStorage:', error);
    // Fallback to localStorage
    try {
      const stored = localStorage.getItem('ai_survey_builder_surveys');
      return stored ? JSON.parse(stored) : [];
    } catch (fallbackError) {
      console.error('Failed to load from localStorage:', fallbackError);
      return [];
    }
  }
}

export async function getSurveyById(id: string): Promise<Survey | null> {
  try {
    const data = await apiCall(`/surveys/${id}`);
    return data.survey || null;
  } catch (error) {
    console.error('Failed to get survey by ID from API, trying localStorage:', error);
    // Fallback to localStorage
    try {
      const stored = localStorage.getItem('ai_survey_builder_surveys');
      const surveys: Survey[] = stored ? JSON.parse(stored) : [];
      return surveys.find(s => s.id === id) || null;
    } catch (fallbackError) {
      console.error('Failed to load from localStorage:', fallbackError);
      return null;
    }
  }
}

export async function deleteSurvey(id: string): Promise<void> {
  try {
    await apiCall(`/surveys/${id}`, {
      method: 'DELETE',
    });
  } catch (error) {
    console.error('Failed to delete survey:', error);
    throw error;
  }
}

export async function createNewSurvey(userId: string): Promise<Survey> {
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
  
  await saveSurvey(survey);
  return survey;
}

// Response operations
export async function saveResponse(response: SurveyResponse): Promise<void> {
  try {
    await apiCall('/public/responses', {
      method: 'POST',
      body: JSON.stringify(response),
    });
  } catch (error) {
    console.error('Failed to save response:', error);
    throw error;
  }
}

export async function getAllResponses(): Promise<SurveyResponse[]> {
  try {
    const data = await apiCall('/analytics/responses');
    return data.responses || [];
  } catch (error) {
    console.error('Failed to get responses:', error);
    return [];
  }
}

export async function getResponsesBySurveyId(surveyId: string): Promise<SurveyResponse[]> {
  try {
    const data = await apiCall(`/analytics/responses/${surveyId}`);
    return data.responses || [];
  } catch (error) {
    console.error('Failed to get responses by survey ID:', error);
    return [];
  }
}

// AI Generation operations
export async function generateQuestionsWithAI(params: AIGenerationParams, aiModel: string = 'mock'): Promise<Question[]> {
  try {
    const data = await apiCall('/ai/generate-questions', {
      method: 'POST',
      body: JSON.stringify({
        ...params,
        aiModel
      }),
    });
    return data.questions || [];
  } catch (error) {
    console.error('Failed to generate questions with AI:', error);
    // Fallback to mock generation
    return mockAIGenerationStructured(params);
  }
}

export async function generateQuestionVariants(
  originalQuestion: string,
  questionType: string,
  context: any,
  tone: string,
  aiModel: string = 'mock'
): Promise<string[]> {
  try {
    const data = await apiCall('/ai/generate-variants', {
      method: 'POST',
      body: JSON.stringify({
        originalQuestion,
        questionType,
        context,
        tone,
        aiModel
      }),
    });
    return data.variants || [];
  } catch (error) {
    console.error('Failed to generate question variants:', error);
    // Fallback to mock variants
    return [
      `${originalQuestion.replace('How', 'In what way')}`,
      `Could you tell us ${originalQuestion.toLowerCase().replace(/^[^a-z]*/, '')}`,
      `We'd like to understand ${originalQuestion.toLowerCase().replace(/^[^a-z]*/, '')}`,
      `Please share your thoughts on ${originalQuestion.toLowerCase().replace(/^[^a-z]*/, '')}`
    ];
  }
}

// Mock AI generation functions (fallbacks)
async function mockAIGenerationStructured(params: AIGenerationParams): Promise<Question[]> {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 1000));
  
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

// Migration utilities to move from localStorage to Supabase
export async function migrateLocalStorageToSupabase(): Promise<void> {
  console.log('Starting migration from localStorage to Supabase...');
  
  try {
    // Check if migration has already been done
    const migrationKey = 'ai_survey_builder_migrated';
    if (localStorage.getItem(migrationKey)) {
      console.log('Migration already completed, skipping...');
      return;
    }
    
    // Check if we have localStorage data
    const localSurveys = localStorage.getItem('ai_survey_builder_surveys');
    const localResponses = localStorage.getItem('ai_survey_builder_responses');
    
    if (localSurveys) {
      const surveys: Survey[] = JSON.parse(localSurveys);
      console.log(`Found ${surveys.length} surveys in localStorage`);
      
      for (const survey of surveys) {
        try {
          // Don't use saveSurvey here to avoid fallback to localStorage
          await apiCall('/surveys', {
            method: 'POST',
            body: JSON.stringify(survey),
          });
          console.log(`Migrated survey: ${survey.title}`);
        } catch (error) {
          console.error(`Failed to migrate survey ${survey.title}:`, error);
        }
      }
    }
    
    if (localResponses) {
      const responses: SurveyResponse[] = JSON.parse(localResponses);
      console.log(`Found ${responses.length} responses in localStorage`);
      
      for (const response of responses) {
        try {
          await apiCall('/public/responses', {
            method: 'POST',
            body: JSON.stringify(response),
          });
          console.log(`Migrated response: ${response.id}`);
        } catch (error) {
          console.error(`Failed to migrate response ${response.id}:`, error);
        }
      }
    }
    
    // Mark migration as completed
    localStorage.setItem(migrationKey, 'true');
    console.log('Migration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    // Don't throw the error to allow the app to continue working
  }
}

// Initialize with sample data if no data exists
export async function initializeSampleData(): Promise<void> {
  try {
    const surveys = await getAllSurveys();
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
      
      await saveSurvey(sampleSurvey);
      console.log('Sample data initialized');
    }
  } catch (error) {
    console.error('Failed to initialize sample data:', error);
  }
}