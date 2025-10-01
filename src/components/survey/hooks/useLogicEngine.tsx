import { useState, useEffect } from 'react';
import { Survey, Question, LogicRule } from '../SurveyContext';

interface LogicEngineProps {
  survey: Survey;
  answers: Record<string, any>;
}

export function useLogicEngine({ survey, answers }: LogicEngineProps) {
  // Check if the current answer triggers any logic rule
  const checkLogicRules = (questionId: string, answer: any): number | null => {
    if (!survey.logicRules || !survey.logicRules.length) {
      return null;
    }

    // Find rules that apply to the current question
    const applicableRules = survey.logicRules.filter(rule => rule.sourceQuestionId === questionId);
    
    for (const rule of applicableRules) {
      if (evaluateCondition(rule, answer)) {
        // Rule condition is met, execute the action
        return executeAction(rule);
      }
    }

    return null;
  };

  const evaluateCondition = (rule: LogicRule, answer: any): boolean => {
    const { condition } = rule;
    const sourceQuestion = survey.questions.find(q => q.id === rule.sourceQuestionId);
    
    if (!sourceQuestion) return false;

    switch (sourceQuestion.type) {
      case 'mcq':
        if (condition.optionId) {
          // For single choice, check if the selected option matches
          if (!sourceQuestion.settings?.allowMultiple) {
            return answer === condition.optionId;
          } else {
            // For multiple choice, check if the option is in the array
            return Array.isArray(answer) && answer.includes(condition.optionId);
          }
        }
        break;

      case 'rating':
        if (condition.operator && condition.value !== undefined) {
          const numericAnswer = typeof answer === 'number' ? answer : parseInt(answer);
          const conditionValue = typeof condition.value === 'number' ? condition.value : parseInt(condition.value);
          
          switch (condition.operator) {
            case 'equals':
              return numericAnswer === conditionValue;
            case 'greater_than':
              return numericAnswer > conditionValue;
            case 'less_than':
              return numericAnswer < conditionValue;
            default:
              return false;
          }
        }
        break;

      case 'text':
        if (condition.operator === 'contains' && condition.value) {
          return typeof answer === 'string' && answer.toLowerCase().includes(condition.value.toLowerCase());
        }
        break;

      default:
        return false;
    }

    return false;
  };

  const executeAction = (rule: LogicRule): number | null => {
    switch (rule.action) {
      case 'JUMP_TO':
      case 'SKIP_TO':
        if (rule.targetQuestionId) {
          const targetQuestion = survey.questions.find(q => q.id === rule.targetQuestionId);
          if (targetQuestion) {
            return targetQuestion.order - 1; // Convert to 0-based index
          }
        }
        break;

      case 'END_SURVEY':
        // Return a special value to indicate survey should end
        return survey.questions.length; // This will be beyond the last question index
        
      default:
        return null;
    }

    return null;
  };

  const getNextQuestionIndex = (currentIndex: number, currentQuestionId: string, answer: any): number => {
    // Check if this answer triggers any logic rules
    const logicTargetIndex = checkLogicRules(currentQuestionId, answer);
    
    if (logicTargetIndex !== null) {
      return logicTargetIndex;
    }

    // No logic rule triggered, proceed to next question normally
    return currentIndex + 1;
  };

  const getPreviousQuestionIndex = (currentIndex: number): number => {
    // For going back, we ignore logic rules and just go to the previous question
    // This maintains a consistent back navigation experience
    return Math.max(0, currentIndex - 1);
  };

  return {
    checkLogicRules,
    getNextQuestionIndex,
    getPreviousQuestionIndex,
    evaluateCondition,
    executeAction
  };
}