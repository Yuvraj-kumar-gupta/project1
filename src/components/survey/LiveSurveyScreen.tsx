import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Label } from '../ui/label';
import { Progress } from '../ui/progress';
import { Star, ChevronLeft, ChevronRight, CheckCircle } from 'lucide-react';
import { Question, LogicRule } from './SurveyContext';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { toast } from 'sonner@2.0.3';

interface LiveSurveyScreenProps {
  surveyId: string;
}

interface PublicSurvey {
  id: string;
  title: string;
  questions: Question[];
  logicRules: LogicRule[];
}

export function LiveSurveyScreen({ surveyId }: LiveSurveyScreenProps) {
  const [survey, setSurvey] = useState<PublicSurvey | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [questionPath, setQuestionPath] = useState<number[]>([]);

  const serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-3b15f2bc`;

  useEffect(() => {
    loadSurvey();
  }, [surveyId]);

  useEffect(() => {
    if (survey && questionPath.length === 0) {
      setQuestionPath([0]); // Start with first question
    }
  }, [survey]);

  const loadSurvey = async () => {
    try {
      const response = await fetch(`${serverUrl}/public/surveys/${surveyId}`);
      const data = await response.json();
      
      if (response.ok) {
        setSurvey(data.survey);
      } else {
        toast.error(data.error || 'Survey not found');
      }
    } catch (error) {
      console.error('Error loading survey:', error);
      toast.error('Failed to load survey');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswer = (value: any) => {
    if (!survey) return;

    const currentQuestion = survey.questions[currentQuestionIndex];
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: value,
    }));
  };

  const getNextQuestionIndex = (currentIndex: number, answer: any): number => {
    if (!survey) return currentIndex + 1;

    const currentQuestion = survey.questions[currentIndex];
    
    // Check if there are logic rules for this question
    const applicableRule = survey.logicRules.find(rule => {
      if (rule.sourceQuestionId !== currentQuestion.id) return false;

      // Check if the condition matches
      if (currentQuestion.type === 'mcq') {
        return rule.condition.optionId === answer;
      }
      
      if (currentQuestion.type === 'rating') {
        const value = rule.condition.value;
        switch (rule.condition.operator) {
          case 'equals':
            return answer === value;
          case 'greater_than':
            return answer > value;
          case 'less_than':
            return answer < value;
          default:
            return false;
        }
      }

      return false;
    });

    if (applicableRule) {
      if (applicableRule.action === 'END_SURVEY') {
        return survey.questions.length; // End survey
      }
      
      if (applicableRule.action === 'JUMP_TO') {
        const targetQuestion = survey.questions.find(q => q.id === applicableRule.targetQuestionId);
        return targetQuestion ? targetQuestion.order - 1 : currentIndex + 1;
      }
    }

    return currentIndex + 1;
  };

  const handleNext = () => {
    if (!survey) return;

    const currentQuestion = survey.questions[currentQuestionIndex];
    const answer = answers[currentQuestion.id];

    // Check if required question is answered
    if (currentQuestion.settings?.required && (!answer && answer !== 0)) {
      toast.error('Please answer this required question');
      return;
    }

    const nextIndex = getNextQuestionIndex(currentQuestionIndex, answer);
    
    if (nextIndex >= survey.questions.length) {
      handleSubmit();
    } else {
      setCurrentQuestionIndex(nextIndex);
      setQuestionPath(prev => [...prev, nextIndex]);
    }
  };

  const handlePrevious = () => {
    if (questionPath.length > 1) {
      const newPath = questionPath.slice(0, -1);
      setQuestionPath(newPath);
      setCurrentQuestionIndex(newPath[newPath.length - 1]);
    }
  };

  const handleSubmit = async () => {
    if (!survey) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(`${serverUrl}/public/surveys/${surveyId}/responses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          responses: answers,
        }),
      });

      if (response.ok) {
        setIsSubmitted(true);
        toast.success('Thank you for your response!');
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to submit response');
      }
    } catch (error) {
      console.error('Error submitting response:', error);
      toast.error('Failed to submit response');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderQuestion = (question: Question) => {
    const answer = answers[question.id];

    switch (question.type) {
      case 'mcq':
        return (
          <RadioGroup value={answer} onValueChange={handleAnswer}>
            <div className="grid gap-4">
              {question.options?.map((option) => (
                <div key={option.id} className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-muted/50 cursor-pointer">
                  <RadioGroupItem value={option.id} id={option.id} />
                  <Label htmlFor={option.id} className="flex-1 cursor-pointer text-base">
                    {option.label}
                  </Label>
                </div>
              ))}
            </div>
          </RadioGroup>
        );

      case 'rating':
        const scale = question.settings?.scale || 5;
        const style = question.settings?.style || 'stars';
        
        return (
          <div className="space-y-6">
            <div className="flex justify-center gap-3">
              {Array.from({ length: scale }, (_, i) => (
                <button
                  key={i}
                  onClick={() => handleAnswer(i + 1)}
                  className={`p-3 rounded-lg border transition-all hover:scale-110 ${
                    answer >= i + 1 
                      ? 'border-yellow-500 bg-yellow-50 text-yellow-500' 
                      : 'border-border hover:border-muted-foreground'
                  }`}
                >
                  {style === 'stars' && <Star className="w-8 h-8 fill-current" />}
                  {style === 'numbers' && <span className="text-xl font-medium">{i + 1}</span>}
                  {style === 'smiley' && <span className="text-3xl">😐</span>}
                </button>
              ))}
            </div>
            <div className="text-center text-muted-foreground">
              {answer ? `${answer}/${scale}` : `Rate from 1 to ${scale}`}
            </div>
          </div>
        );

      case 'text':
        return question.settings?.multiline ? (
          <Textarea
            value={answer || ''}
            onChange={(e) => handleAnswer(e.target.value)}
            placeholder="Type your answer..."
            rows={6}
            maxLength={question.settings?.charLimit}
            className="text-base"
          />
        ) : (
          <Input
            value={answer || ''}
            onChange={(e) => handleAnswer(e.target.value)}
            placeholder="Type your answer..."
            maxLength={question.settings?.charLimit}
            className="text-base py-3"
          />
        );

      case 'upload':
        return (
          <div className="border-2 border-dashed border-border rounded-lg p-12 text-center hover:border-primary transition-colors cursor-pointer">
            <div className="text-muted-foreground">
              <div className="text-4xl mb-4">📎</div>
              <p className="text-lg">Drop files here or click to browse</p>
              <p className="text-sm mt-2">Supports various file formats</p>
            </div>
          </div>
        );

      case 'calendar':
        return (
          <Input
            type="date"
            value={answer || ''}
            onChange={(e) => handleAnswer(e.target.value)}
            className="text-base py-3 max-w-xs"
          />
        );

      default:
        return (
          <div className="text-muted-foreground text-center py-8">
            Unsupported question type: {question.type}
          </div>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl mb-4">Survey Not Found</h1>
          <p className="text-muted-foreground">
            This survey may have been removed or is no longer accepting responses.
          </p>
        </div>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="mb-6">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h1 className="text-2xl mb-2">Thank You!</h1>
            <p className="text-muted-foreground">
              Your response has been recorded successfully.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = survey.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / survey.questions.length) * 100;

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="text-center pb-6">
            <CardTitle className="text-2xl">{survey.title}</CardTitle>
            <div className="space-y-3 mt-6">
              <Progress value={progress} className="w-full" />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Question {currentQuestionIndex + 1} of {survey.questions.length}</span>
                <span>{Math.round(progress)}% Complete</span>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-8">
            <div className="space-y-6">
              <div>
                <h2 className="text-xl mb-2">{currentQuestion.text}</h2>
                {currentQuestion.settings?.required && (
                  <span className="text-destructive text-sm">*Required</span>
                )}
              </div>
              
              {renderQuestion(currentQuestion)}
            </div>

            {/* Navigation */}
            <div className="flex justify-between items-center pt-6 border-t">
              <Button
                variant="outline"
                onClick={handlePrevious}
                disabled={questionPath.length <= 1}
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                Previous
              </Button>

              <div className="text-sm text-muted-foreground">
                Question {currentQuestionIndex + 1} of {survey.questions.length}
              </div>

              {currentQuestionIndex === survey.questions.length - 1 ? (
                <Button 
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  size="lg"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Survey'}
                </Button>
              ) : (
                <Button onClick={handleNext}>
                  Next
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}