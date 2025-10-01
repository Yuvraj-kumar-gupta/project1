import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { saveSurvey } from '../../utils/dataService';

export interface Question {
  id: string;
  internalId: string;
  order: number;
  text: string;
  type: 'mcq' | 'rating' | 'text' | 'upload' | 'calendar';
  options?: { id: string; label: string }[];
  settings?: Record<string, any>;
  locked?: boolean;
}

export interface LogicRule {
  id: string;
  sourceQuestionId: string;
  condition: {
    optionId?: string;
    operator: string;
    value?: any;
  };
  targetQuestionId: string;
  action: string;
}

export interface Survey {
  id: string;
  title: string;
  status: 'draft' | 'live' | 'paused' | 'completed';
  userId: string;
  createdAt: string;
  updatedAt: string;
  questions: Question[];
  logicRules: LogicRule[];
}

interface SurveyContextType {
  currentSurvey: Survey | null;
  setCurrentSurvey: (survey: Survey | null) => void;
  updateSurvey: (updates: Partial<Survey>) => Promise<void>;
  addQuestion: (question: Question) => void;
  updateQuestion: (questionId: string, updates: Partial<Question>) => void;
  deleteQuestion: (questionId: string) => void;
  reorderQuestions: (questions: Question[]) => void;
  addLogicRule: (rule: LogicRule) => void;
  updateLogicRule: (ruleId: string, updates: Partial<LogicRule>) => void;
  deleteLogicRule: (ruleId: string) => void;
}

const SurveyContext = createContext<SurveyContextType | undefined>(undefined);

export function SurveyProvider({ children }: { children: ReactNode }) {
  const [currentSurvey, setCurrentSurvey] = useState<Survey | null>(null);

  const updateSurvey = async (updates: Partial<Survey>) => {
    if (currentSurvey) {
      const updatedSurvey = {
        ...currentSurvey,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      setCurrentSurvey(updatedSurvey);
      try {
        await saveSurvey(updatedSurvey);
      } catch (error) {
        console.error('Error saving survey:', error);
      }
    }
  };

  // Auto-save when currentSurvey changes
  useEffect(() => {
    if (currentSurvey) {
      saveSurvey(currentSurvey).catch(error => {
        console.error('Error auto-saving survey:', error);
      });
    }
  }, [currentSurvey]);

  const addQuestion = (question: Question) => {
    if (currentSurvey) {
      const newQuestions = [...currentSurvey.questions, question];
      updateSurvey({ questions: newQuestions });
    }
  };

  const updateQuestion = (questionId: string, updates: Partial<Question>) => {
    if (currentSurvey) {
      const newQuestions = currentSurvey.questions.map(q =>
        q.id === questionId ? { ...q, ...updates } : q
      );
      updateSurvey({ questions: newQuestions });
    }
  };

  const deleteQuestion = (questionId: string) => {
    if (currentSurvey) {
      const newQuestions = currentSurvey.questions.filter(q => q.id !== questionId);
      const newLogicRules = currentSurvey.logicRules.filter(
        rule => rule.sourceQuestionId !== questionId && rule.targetQuestionId !== questionId
      );
      updateSurvey({ questions: newQuestions, logicRules: newLogicRules });
    }
  };

  const reorderQuestions = (questions: Question[]) => {
    if (currentSurvey) {
      const reorderedQuestions = questions.map((q, index) => ({
        ...q,
        order: index + 1,
      }));
      updateSurvey({ questions: reorderedQuestions });
    }
  };

  const addLogicRule = (rule: LogicRule) => {
    if (currentSurvey) {
      const newLogicRules = [...currentSurvey.logicRules, rule];
      updateSurvey({ logicRules: newLogicRules });
    }
  };

  const updateLogicRule = (ruleId: string, updates: Partial<LogicRule>) => {
    if (currentSurvey) {
      const newLogicRules = currentSurvey.logicRules.map(rule =>
        rule.id === ruleId ? { ...rule, ...updates } : rule
      );
      updateSurvey({ logicRules: newLogicRules });
    }
  };

  const deleteLogicRule = (ruleId: string) => {
    if (currentSurvey) {
      const newLogicRules = currentSurvey.logicRules.filter(rule => rule.id !== ruleId);
      updateSurvey({ logicRules: newLogicRules });
    }
  };

  const value = {
    currentSurvey,
    setCurrentSurvey,
    updateSurvey,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    reorderQuestions,
    addLogicRule,
    updateLogicRule,
    deleteLogicRule,
  };

  return (
    <SurveyContext.Provider value={value}>
      {children}
    </SurveyContext.Provider>
  );
}

export function useSurvey() {
  const context = useContext(SurveyContext);
  if (context === undefined) {
    throw new Error('useSurvey must be used within a SurveyProvider');
  }
  return context;
}