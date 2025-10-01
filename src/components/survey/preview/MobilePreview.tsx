import React, { useState, useEffect } from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent } from '../../ui/card';
import { Input } from '../../ui/input';
import { Textarea } from '../../ui/textarea';
import { RadioGroup, RadioGroupItem } from '../../ui/radio-group';
import { Checkbox } from '../../ui/checkbox';
import { Label } from '../../ui/label';
import { Star, ChevronLeft, ChevronRight, Upload } from 'lucide-react';
import { Survey, Question } from '../SurveyContext';
import { useLogicEngine } from '../hooks/useLogicEngine';

interface MobilePreviewProps {
  survey: Survey;
}

export function MobilePreview({ survey }: MobilePreviewProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, File[]>>({});
  const [surveyCompleted, setSurveyCompleted] = useState(false);
  const [isLogicTriggered, setIsLogicTriggered] = useState(false);

  const logicEngine = useLogicEngine({
    survey,
    answers
  });

  if (!survey.questions.length) {
    return (
      <div className="mx-auto max-w-sm">
        <div className="bg-gray-900 rounded-[2.5rem] p-2">
          <div className="bg-background rounded-[2rem] p-6 min-h-[600px] flex items-center justify-center">
            <p className="text-muted-foreground text-center">
              Add questions to see preview
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Show completion screen if survey is completed
  if (surveyCompleted) {
    return (
      <div className="mx-auto max-w-sm">
        <div className="bg-gray-900 rounded-[2.5rem] p-2">
          <div className="bg-background rounded-[2rem] p-6 min-h-[600px] flex flex-col items-center justify-center">
            <div className="text-center space-y-4">
              <h2 className="text-xl font-medium">Survey Complete!</h2>
              <p className="text-muted-foreground text-sm">Thank you for completing the survey.</p>
              <Button size="sm" onClick={() => {
                setCurrentQuestionIndex(0);
                setAnswers({});
                setUploadedFiles({});
                setSurveyCompleted(false);
              }}>
                Restart Preview
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Ensure currentQuestionIndex is within bounds
  const validQuestionIndex = Math.min(currentQuestionIndex, survey.questions.length - 1);
  const currentQuestion = survey.questions[validQuestionIndex];
  const progress = ((validQuestionIndex + 1) / survey.questions.length) * 100;

  const handleAnswer = (value: any) => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: value,
    }));
  };

  const handleFileUpload = (questionId: string, files: FileList | null) => {
    if (files && files.length > 0) {
      const fileArray = Array.from(files);
      const maxFiles = currentQuestion.settings?.maxFiles || 5;
      const validFiles = fileArray.slice(0, maxFiles);
      
      setUploadedFiles(prev => ({
        ...prev,
        [questionId]: validFiles
      }));
      
      handleAnswer(validFiles.map(f => f.name));
    }
  };

  const handleNext = () => {
    const currentAnswer = answers[currentQuestion.id];
    const nextIndex = logicEngine.getNextQuestionIndex(currentQuestionIndex, currentQuestion.id, currentAnswer);
    
    // Show logic feedback if rule is triggered
    if (nextIndex !== currentQuestionIndex + 1) {
      setIsLogicTriggered(true);
      setTimeout(() => {
        if (nextIndex < survey.questions.length) {
          setCurrentQuestionIndex(nextIndex);
        } else {
          setSurveyCompleted(true);
        }
        setIsLogicTriggered(false);
      }, 800);
    } else {
      // Normal progression to next question
      if (nextIndex < survey.questions.length) {
        setCurrentQuestionIndex(nextIndex);
      } else {
        setSurveyCompleted(true);
      }
    }
  };

  const handlePrevious = () => {
    const prevIndex = logicEngine.getPreviousQuestionIndex(currentQuestionIndex);
    setCurrentQuestionIndex(prevIndex);
  };

  const renderQuestion = (question: Question) => {
    const answer = answers[question.id];

    switch (question.type) {
      case 'mcq':
        const allowMultiple = question.settings?.allowMultiple;
        
        if (allowMultiple) {
          return (
            <div className="space-y-3">
              {question.options?.map((option) => (
                <div key={option.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={option.id}
                    checked={answer?.includes?.(option.id) || false}
                    onCheckedChange={(checked) => {
                      const currentAnswers = answer || [];
                      const newAnswers = checked
                        ? [...currentAnswers, option.id]
                        : currentAnswers.filter((id: string) => id !== option.id);
                      handleAnswer(newAnswers);
                    }}
                  />
                  <Label htmlFor={option.id} className="flex-1 cursor-pointer">
                    {option.label}
                  </Label>
                </div>
              ))}
            </div>
          );
        }
        
        return (
          <RadioGroup value={answer} onValueChange={handleAnswer}>
            <div className="space-y-3">
              {question.options?.map((option) => (
                <div key={option.id} className="flex items-center space-x-2">
                  <RadioGroupItem value={option.id} id={option.id} />
                  <Label htmlFor={option.id} className="flex-1 cursor-pointer">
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
        const lowerLabel = question.settings?.lowerLabel;
        const higherLabel = question.settings?.higherLabel;
        
        return (
          <div className="space-y-4">
            {/* Labels */}
            {(lowerLabel || higherLabel) && (
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{lowerLabel || ''}</span>
                <span>{higherLabel || ''}</span>
              </div>
            )}
            
            {/* Rating Scale - Responsive */}
            <div className="flex justify-center">
              <div className={`grid gap-1 ${scale <= 5 ? 'grid-cols-5' : scale <= 7 ? 'grid-cols-7' : 'grid-cols-5'} max-w-full`}>
                {Array.from({ length: scale }, (_, i) => (
                  <button
                    key={i}
                    onClick={() => handleAnswer(i + 1)}
                    className={`p-1 rounded transition-colors flex items-center justify-center min-w-8 min-h-8 ${
                      answer >= i + 1 ? 'text-yellow-500' : 'text-gray-300'
                    }`}
                  >
                    {style === 'stars' && <Star className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />}
                    {style === 'numbers' && <span className="text-sm sm:text-base font-medium">{i + 1}</span>}
                    {style === 'smiley' && <span className="text-lg sm:text-xl">😐</span>}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="text-center text-sm text-muted-foreground">
              {answer ? `${answer}/${scale}` : `Rate from 1 to ${scale}`}
            </div>
          </div>
        );

      case 'text':
        const placeholder = question.settings?.placeholder || 'Type your answer...';
        const inputType = question.settings?.inputType || 'short-text';
        
        if (inputType === 'long-text' || question.settings?.multiline) {
          return (
            <Textarea
              value={answer || ''}
              onChange={(e) => handleAnswer(e.target.value)}
              placeholder={placeholder}
              rows={4}
              maxLength={question.settings?.charLimit}
            />
          );
        }
        
        return (
          <Input
            type={inputType === 'email' ? 'email' : inputType === 'number' ? 'number' : inputType === 'url' ? 'url' : 'text'}
            value={answer || ''}
            onChange={(e) => handleAnswer(e.target.value)}
            placeholder={placeholder}
            maxLength={question.settings?.charLimit}
          />
        );

      case 'upload':
        const files = uploadedFiles[question.id] || [];
        const maxFiles = question.settings?.maxFiles || 5;
        const maxFileSize = question.settings?.maxFileSize || 10;
        
        return (
          <div className="space-y-4">
            <div className="border-2 border-dashed border-border rounded-lg p-6">
              <div className="text-center">
                <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                <div className="text-sm text-muted-foreground mb-4">
                  <p>Tap to select files</p>
                  <p className="text-xs">Max {maxFiles} files, {maxFileSize}MB each</p>
                </div>
                <Input
                  type="file"
                  multiple={maxFiles > 1}
                  onChange={(e) => handleFileUpload(question.id, e.target.files)}
                  className="w-full"
                  accept={question.settings?.allowedFileTypes?.includes('images') ? 'image/*' : undefined}
                />
              </div>
            </div>
            
            {files.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Selected files:</p>
                {files.map((file, index) => (
                  <div key={index} className="text-xs p-2 bg-muted rounded flex justify-between items-center">
                    <span>{file.name}</span>
                    <span className="text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)}MB</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'calendar':
        const dateRange = question.settings?.dateRange;
        
        if (dateRange) {
          const [startDate, endDate] = answer?.split(',') || ['', ''];
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs text-muted-foreground">Start Date</Label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => handleAnswer(`${e.target.value},${endDate}`)}
                    min={question.settings?.minDate}
                    max={question.settings?.maxDate}
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">End Date</Label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => handleAnswer(`${startDate},${e.target.value}`)}
                    min={startDate || question.settings?.minDate}
                    max={question.settings?.maxDate}
                  />
                </div>
              </div>
            </div>
          );
        }
        
        return (
          <Input
            type="date"
            value={answer || ''}
            onChange={(e) => handleAnswer(e.target.value)}
            min={question.settings?.minDate}
            max={question.settings?.maxDate}
          />
        );

      default:
        return (
          <div className="text-muted-foreground text-center py-4">
            Unsupported question type: {question.type}
          </div>
        );
    }
  };

  return (
    <div className="mx-auto max-w-sm">
      {/* Mobile Phone Frame */}
      <div className="bg-gray-900 rounded-[2.5rem] p-2">
        <div className="bg-background rounded-[2rem] overflow-hidden">
          {/* Status Bar */}
          <div className="bg-background px-6 py-2 flex justify-between items-center text-xs">
            <span>9:41</span>
            <div className="flex gap-1">
              <div className="w-4 h-2 bg-current rounded-sm opacity-60"></div>
              <div className="w-6 h-2 bg-current rounded-sm"></div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="px-6 py-2">
            <div className="w-full bg-gray-200 rounded-full h-1">
              <div 
                className="bg-primary h-1 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <div className="flex justify-between items-center mt-2 text-xs text-muted-foreground">
              <span>Question {validQuestionIndex + 1} of {survey.questions.length}</span>
              <span>{Math.round(progress)}%</span>
            </div>
          </div>

          {/* Survey Content */}
          <div className="px-6 py-4 min-h-[500px] flex flex-col">
            <div className="flex-1">
              <h1 className="text-lg mb-6">{survey.title}</h1>
              
              {isLogicTriggered && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center mb-4">
                  <div className="flex items-center justify-center gap-2 text-blue-700">
                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-700"></div>
                    <span className="text-xs">Logic rule triggered - redirecting...</span>
                  </div>
                </div>
              )}
              
              <Card>
                <CardContent className="p-6">
                  <div className={`space-y-6 ${isLogicTriggered ? 'opacity-50 pointer-events-none' : ''}`}>
                    <div>
                      <h2 className="text-lg mb-4">{currentQuestion.text}</h2>
                      {currentQuestion.settings?.required && (
                        <span className="text-destructive text-sm">*Required</span>
                      )}
                    </div>
                    
                    {renderQuestion(currentQuestion)}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Navigation */}
            <div className="flex justify-between items-center pt-6 mt-6 border-t">
              <Button
                variant="outline"
                onClick={handlePrevious}
                disabled={validQuestionIndex === 0}
                size="sm"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>

              {validQuestionIndex === survey.questions.length - 1 ? (
                <Button size="sm">
                  Submit Survey
                </Button>
              ) : (
                <Button onClick={handleNext} size="sm">
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}