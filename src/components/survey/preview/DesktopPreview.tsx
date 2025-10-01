import React, { useState, useEffect } from 'react';
import { Button } from '../../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../ui/card';
import { Input } from '../../ui/input';
import { Textarea } from '../../ui/textarea';
import { RadioGroup, RadioGroupItem } from '../../ui/radio-group';
import { Checkbox } from '../../ui/checkbox';
import { Label } from '../../ui/label';
import { Progress } from '../../ui/progress';
import { Star, ChevronLeft, ChevronRight, Upload } from 'lucide-react';
import { Survey, Question } from '../SurveyContext';
import { useLogicEngine } from '../hooks/useLogicEngine';

interface DesktopPreviewProps {
  survey: Survey;
}

export function DesktopPreview({ survey }: DesktopPreviewProps) {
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
      <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
        <p className="text-muted-foreground">
          Add questions to see preview
        </p>
      </div>
    );
  }

  // Show completion screen if survey is completed
  if (surveyCompleted) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardContent className="text-center py-12">
            <div className="space-y-4">
              <h2 className="text-2xl font-medium">Survey Complete!</h2>
              <p className="text-muted-foreground">Thank you for completing the survey.</p>
              <Button onClick={() => {
                setCurrentQuestionIndex(0);
                setAnswers({});
                setUploadedFiles({});
                setSurveyCompleted(false);
              }}>
                Restart Preview
              </Button>
            </div>
          </CardContent>
        </Card>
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
            <div className="grid gap-4">
              {question.options?.map((option) => (
                <div key={option.id} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer">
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
                  <Label htmlFor={option.id} className="flex-1 cursor-pointer text-base">
                    {option.label}
                  </Label>
                </div>
              ))}
            </div>
          );
        }
        
        return (
          <RadioGroup value={answer} onValueChange={handleAnswer}>
            <div className="grid gap-4">
              {question.options?.map((option) => (
                <div key={option.id} className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer">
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
        const lowerLabel = question.settings?.lowerLabel;
        const higherLabel = question.settings?.higherLabel;
        
        return (
          <div className="space-y-6">
            {/* Labels */}
            {(lowerLabel || higherLabel) && (
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{lowerLabel || ''}</span>
                <span>{higherLabel || ''}</span>
              </div>
            )}
            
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
        const placeholder = question.settings?.placeholder || 'Type your answer...';
        const inputType = question.settings?.inputType || 'short-text';
        
        if (inputType === 'long-text' || question.settings?.multiline) {
          return (
            <Textarea
              value={answer || ''}
              onChange={(e) => handleAnswer(e.target.value)}
              placeholder={placeholder}
              rows={6}
              maxLength={question.settings?.charLimit}
              className="text-base"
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
            className="text-base py-3"
          />
        );

      case 'upload':
        const files = uploadedFiles[question.id] || [];
        const maxFiles = question.settings?.maxFiles || 5;
        const maxFileSize = question.settings?.maxFileSize || 10;
        
        return (
          <div className="space-y-6">
            <div className="border-2 border-dashed border-border rounded-lg p-12 text-center hover:border-primary transition-colors cursor-pointer">
              <div className="text-muted-foreground">
                <Upload className="mx-auto h-12 w-12 mb-4" />
                <p className="text-lg mb-2">Drop files here or click to browse</p>
                <p className="text-sm">Max {maxFiles} files, {maxFileSize}MB each</p>
                <Input
                  type="file"
                  multiple={maxFiles > 1}
                  onChange={(e) => handleFileUpload(question.id, e.target.files)}
                  className="mt-4 max-w-xs mx-auto"
                  accept={question.settings?.allowedFileTypes?.includes('images') ? 'image/*' : undefined}
                />
              </div>
            </div>
            
            {files.length > 0 && (
              <div className="space-y-3">
                <p className="font-medium">Selected files:</p>
                <div className="grid gap-2">
                  {files.map((file, index) => (
                    <div key={index} className="flex justify-between items-center p-3 bg-muted rounded-lg">
                      <span>{file.name}</span>
                      <span className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)}MB</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );

      case 'calendar':
        const dateRange = question.settings?.dateRange;
        
        if (dateRange) {
          const [startDate, endDate] = answer?.split(',') || ['', ''];
          return (
            <div className="space-y-4 max-w-lg">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Start Date</Label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => handleAnswer(`${e.target.value},${endDate}`)}
                    min={question.settings?.minDate}
                    max={question.settings?.maxDate}
                    className="text-base py-3"
                  />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">End Date</Label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => handleAnswer(`${startDate},${e.target.value}`)}
                    min={startDate || question.settings?.minDate}
                    max={question.settings?.maxDate}
                    className="text-base py-3"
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

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader className="text-center pb-6">
          <CardTitle className="text-2xl">{survey.title}</CardTitle>
          <div className="space-y-3 mt-6">
            <Progress value={progress} className="w-full" />
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Question {validQuestionIndex + 1} of {survey.questions.length}</span>
              <span>{Math.round(progress)}% Complete</span>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-8">
          {isLogicTriggered && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
              <div className="flex items-center justify-center gap-2 text-blue-700">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-700"></div>
                <span className="text-sm">Logic rule triggered - redirecting...</span>
              </div>
            </div>
          )}
          
          <div className={`space-y-6 ${isLogicTriggered ? 'opacity-50 pointer-events-none' : ''}`}>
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
              disabled={validQuestionIndex === 0}
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>

            <div className="text-sm text-muted-foreground">
              Question {validQuestionIndex + 1} of {survey.questions.length}
            </div>

            {validQuestionIndex === survey.questions.length - 1 ? (
              <Button size="lg">
                Submit Survey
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
  );
}