import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Label } from '../../ui/label';
import { Textarea } from '../../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Badge } from '../../ui/badge';
import { Separator } from '../../ui/separator';
import { Switch } from '../../ui/switch';
import { Checkbox } from '../../ui/checkbox';
import { Plus, GripVertical, Edit, Trash2, Copy, ChevronUp, ChevronDown, MousePointer2 } from 'lucide-react';
import { useSurvey, Question } from '../SurveyContext';
// Drag and drop functionality would be implemented with react-dnd in production

interface QuestionsTabProps {
  surveyId: string;
}

export function QuestionsTab({ surveyId }: QuestionsTabProps) {
  const { currentSurvey, addQuestion, updateQuestion, deleteQuestion, reorderQuestions } = useSurvey();
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<Partial<Question> | null>(null);

  const handleAddQuestion = () => {
    const newQuestion: Question = {
      id: crypto.randomUUID(),
      internalId: `@q${(currentSurvey?.questions.length || 0) + 1}`,
      order: (currentSurvey?.questions.length || 0) + 1,
      text: 'New Question',
      type: 'mcq',
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
      ],
      settings: {},
    };
    
    addQuestion(newQuestion);
    setSelectedQuestion(newQuestion);
    setEditingQuestion({ ...newQuestion });
  };

  const handleSelectQuestion = (question: Question) => {
    setSelectedQuestion(question);
    setEditingQuestion({ ...question });
  };

  const handleUpdateQuestion = () => {
    if (editingQuestion && selectedQuestion) {
      updateQuestion(selectedQuestion.id, editingQuestion);
      setSelectedQuestion({ ...selectedQuestion, ...editingQuestion });
    }
  };

  const handleDeleteQuestion = (questionId: string) => {
    if (confirm('Are you sure you want to delete this question?')) {
      deleteQuestion(questionId);
      if (selectedQuestion?.id === questionId) {
        setSelectedQuestion(null);
        setEditingQuestion(null);
      }
    }
  };

  const handleDuplicateQuestion = (question: Question) => {
    const duplicatedQuestion: Question = {
      ...question,
      id: crypto.randomUUID(),
      internalId: `@q${(currentSurvey?.questions.length || 0) + 1}`,
      order: (currentSurvey?.questions.length || 0) + 1,
      text: `${question.text} (Copy)`,
    };
    
    addQuestion(duplicatedQuestion);
  };

  const moveQuestionUp = (index: number) => {
    if (index > 0 && currentSurvey) {
      const items = [...currentSurvey.questions];
      [items[index - 1], items[index]] = [items[index], items[index - 1]];
      reorderQuestions(items);
    }
  };

  const moveQuestionDown = (index: number) => {
    if (index < (currentSurvey?.questions.length || 0) - 1 && currentSurvey) {
      const items = [...currentSurvey.questions];
      [items[index], items[index + 1]] = [items[index + 1], items[index]];
      reorderQuestions(items);
    }
  };

  const handleAddOption = () => {
    if (editingQuestion && editingQuestion.options) {
      const newOption = {
        id: `opt${editingQuestion.options.length + 1}`,
        label: `Option ${editingQuestion.options.length + 1}`,
      };
      setEditingQuestion({
        ...editingQuestion,
        options: [...editingQuestion.options, newOption],
      });
    }
  };

  const handleUpdateOption = (optionId: string, label: string) => {
    if (editingQuestion && editingQuestion.options) {
      setEditingQuestion({
        ...editingQuestion,
        options: editingQuestion.options.map(opt =>
          opt.id === optionId ? { ...opt, label } : opt
        ),
      });
    }
  };

  const handleDeleteOption = (optionId: string) => {
    if (editingQuestion && editingQuestion.options) {
      setEditingQuestion({
        ...editingQuestion,
        options: editingQuestion.options.filter(opt => opt.id !== optionId),
      });
    }
  };

  const handleTypeChange = (newType: string) => {
    let newOptions = undefined;
    let newSettings = {};

    if (newType === 'mcq') {
      newOptions = [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
      ];
    } else if (newType === 'rating') {
      newSettings = { scale: 5, style: 'stars' };
    }

    setEditingQuestion({
      ...editingQuestion,
      type: newType as any,
      options: newOptions,
      settings: newSettings,
    });
  };

  const getQuestionTypeIcon = (type: string) => {
    switch (type) {
      case 'mcq': return '☑️';
      case 'rating': return '⭐';
      case 'text': return '📝';
      case 'upload': return '📎';
      case 'calendar': return '📅';
      default: return '❓';
    }
  };

  return (
    <div className="space-y-6">
      {/* Questions List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Questions</CardTitle>
              <CardDescription>
                Manage your survey questions and their order
              </CardDescription>
            </div>
            <Button onClick={handleAddQuestion}>
              <Plus className="w-4 h-4 mr-2" />
              Add Question
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {!currentSurvey?.questions.length ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">No questions yet</p>
              <Button onClick={handleAddQuestion}>
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Question
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {currentSurvey.questions.map((question, index) => (
                <div
                  key={question.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors group ${
                    selectedQuestion?.id === question.id
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-border hover:border-primary/50 hover:bg-muted/20'
                  }`}
                  onClick={() => handleSelectQuestion(question)}
                  title="Click to edit this question"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveQuestionUp(index);
                        }}
                        disabled={index === 0}
                        className="h-6 w-6 p-0"
                      >
                        <ChevronUp className="w-3 h-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveQuestionDown(index);
                        }}
                        disabled={index === currentSurvey.questions.length - 1}
                        className="h-6 w-6 p-0"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </Button>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{getQuestionTypeIcon(question.type)}</span>
                      <Badge variant="outline">Q{question.order}</Badge>
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{question.text}</p>
                      <p className="text-xs text-muted-foreground">
                        {question.type.toUpperCase()} • {question.internalId}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDuplicateQuestion(question);
                        }}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteQuestion(question.id);
                        }}
                        className="text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Question Editor */}
      {selectedQuestion && editingQuestion && (
        <Card>
          <CardHeader>
            <CardTitle>Edit Question</CardTitle>
            <CardDescription>
              Customize the selected question
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="internal-id">Internal ID</Label>
                <Input
                  id="internal-id"
                  value={editingQuestion.internalId || ''}
                  onChange={(e) => setEditingQuestion({ ...editingQuestion, internalId: e.target.value })}
                  placeholder="@question_id"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="question-type">Question Type</Label>
                <Select value={editingQuestion.type} onValueChange={handleTypeChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mcq">Multiple Choice</SelectItem>
                    <SelectItem value="rating">Rating Scale</SelectItem>
                    <SelectItem value="text">Text Input</SelectItem>
                    <SelectItem value="upload">File Upload</SelectItem>
                    <SelectItem value="calendar">Date Picker</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="question-text">Question Text</Label>
              <Textarea
                id="question-text"
                value={editingQuestion.text || ''}
                onChange={(e) => setEditingQuestion({ ...editingQuestion, text: e.target.value })}
                placeholder="Enter your question here..."
                rows={3}
              />
            </div>

            {/* Multiple Choice Options */}
            {editingQuestion.type === 'mcq' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Answer Options</Label>
                  <Button variant="outline" size="sm" onClick={handleAddOption}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Option
                  </Button>
                </div>

                <div className="flex items-center space-x-2 mb-4">
                  <Switch
                    id="multiple-choice"
                    checked={editingQuestion.settings?.allowMultiple || false}
                    onCheckedChange={(checked) => setEditingQuestion({
                      ...editingQuestion,
                      settings: { ...editingQuestion.settings, allowMultiple: checked }
                    })}
                  />
                  <Label htmlFor="multiple-choice">Allow multiple choices</Label>
                </div>
                
                <div className="space-y-2">
                  {editingQuestion.options?.map((option, index) => (
                    <div key={option.id} className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground w-6">{index + 1}.</span>
                      <Input
                        value={option.label}
                        onChange={(e) => handleUpdateOption(option.id, e.target.value)}
                        placeholder={`Option ${index + 1}`}
                        className="flex-1"
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteOption(option.id)}
                        className="text-destructive"
                        disabled={editingQuestion.options!.length <= 2}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Rating Scale Settings */}
            {editingQuestion.type === 'rating' && (
              <div className="space-y-4">
                <Label>Rating Scale Settings</Label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="scale-max">Scale (1 to...)</Label>
                    <Select 
                      value={editingQuestion.settings?.scale?.toString() || '5'} 
                      onValueChange={(value) => setEditingQuestion({
                        ...editingQuestion,
                        settings: { ...editingQuestion.settings, scale: parseInt(value) }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="3">3</SelectItem>
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="7">7</SelectItem>
                        <SelectItem value="10">10</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="scale-style">Style</Label>
                    <Select 
                      value={editingQuestion.settings?.style || 'stars'} 
                      onValueChange={(value) => setEditingQuestion({
                        ...editingQuestion,
                        settings: { ...editingQuestion.settings, style: value }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="stars">Stars</SelectItem>
                        <SelectItem value="numbers">Numbers</SelectItem>
                        <SelectItem value="smiley">Smiley Faces</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="lower-label">Lower Label</Label>
                    <Input
                      id="lower-label"
                      value={editingQuestion.settings?.lowerLabel || ''}
                      onChange={(e) => setEditingQuestion({
                        ...editingQuestion,
                        settings: { ...editingQuestion.settings, lowerLabel: e.target.value }
                      })}
                      placeholder="e.g., Not Satisfied"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="higher-label">Higher Label</Label>
                    <Input
                      id="higher-label"
                      value={editingQuestion.settings?.higherLabel || ''}
                      onChange={(e) => setEditingQuestion({
                        ...editingQuestion,
                        settings: { ...editingQuestion.settings, higherLabel: e.target.value }
                      })}
                      placeholder="e.g., Very Satisfied"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Text Input Settings */}
            {editingQuestion.type === 'text' && (
              <div className="space-y-4">
                <Label>Text Input Settings</Label>
                
                <div className="space-y-2">
                  <Label htmlFor="placeholder-text">Placeholder Text</Label>
                  <Input
                    id="placeholder-text"
                    value={editingQuestion.settings?.placeholder || ''}
                    onChange={(e) => setEditingQuestion({
                      ...editingQuestion,
                      settings: { ...editingQuestion.settings, placeholder: e.target.value }
                    })}
                    placeholder="Enter placeholder text..."
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="input-type">Input Type</Label>
                  <Select 
                    value={editingQuestion.settings?.inputType || 'short-text'} 
                    onValueChange={(value) => setEditingQuestion({
                      ...editingQuestion,
                      settings: { ...editingQuestion.settings, inputType: value }
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="short-text">Short Text</SelectItem>
                      <SelectItem value="long-text">Long Text</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="number">Number</SelectItem>
                      <SelectItem value="url">URL</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="char-limit">Character Limit</Label>
                    <Input
                      id="char-limit"
                      type="number"
                      value={editingQuestion.settings?.charLimit || ''}
                      onChange={(e) => setEditingQuestion({
                        ...editingQuestion,
                        settings: { ...editingQuestion.settings, charLimit: parseInt(e.target.value) || undefined }
                      })}
                      placeholder="No limit"
                    />
                  </div>
                  
                  <div className="flex items-center space-x-2 pt-7">
                    <Switch
                      id="multiline"
                      checked={editingQuestion.settings?.multiline || false}
                      onCheckedChange={(checked) => setEditingQuestion({
                        ...editingQuestion,
                        settings: { ...editingQuestion.settings, multiline: checked }
                      })}
                    />
                    <Label htmlFor="multiline">Allow multiple lines</Label>
                  </div>
                </div>
              </div>
            )}

            {/* File Upload Settings */}
            {editingQuestion.type === 'upload' && (
              <div className="space-y-4">
                <Label>File Upload Settings</Label>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="max-file-size">Max File Size (MB)</Label>
                    <Input
                      id="max-file-size"
                      type="number"
                      value={editingQuestion.settings?.maxFileSize || ''}
                      onChange={(e) => setEditingQuestion({
                        ...editingQuestion,
                        settings: { ...editingQuestion.settings, maxFileSize: parseInt(e.target.value) || undefined }
                      })}
                      placeholder="e.g., 10"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="max-files">Max Number of Files</Label>
                    <Input
                      id="max-files"
                      type="number"
                      value={editingQuestion.settings?.maxFiles || ''}
                      onChange={(e) => setEditingQuestion({
                        ...editingQuestion,
                        settings: { ...editingQuestion.settings, maxFiles: parseInt(e.target.value) || undefined }
                      })}
                      placeholder="e.g., 5"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Allowed File Types</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'images', label: 'Images (JPG, PNG, GIF)' },
                      { id: 'documents', label: 'Documents (PDF, DOC, TXT)' },
                      { id: 'spreadsheets', label: 'Spreadsheets (XLS, CSV)' },
                      { id: 'presentations', label: 'Presentations (PPT)' },
                      { id: 'videos', label: 'Videos (MP4, MOV)' },
                      { id: 'audio', label: 'Audio (MP3, WAV)' },
                    ].map((fileType) => (
                      <div key={fileType.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={fileType.id}
                          checked={editingQuestion.settings?.allowedFileTypes?.includes(fileType.id) || false}
                          onCheckedChange={(checked) => {
                            const currentTypes = editingQuestion.settings?.allowedFileTypes || [];
                            const newTypes = checked 
                              ? [...currentTypes, fileType.id]
                              : currentTypes.filter(t => t !== fileType.id);
                            setEditingQuestion({
                              ...editingQuestion,
                              settings: { ...editingQuestion.settings, allowedFileTypes: newTypes }
                            });
                          }}
                        />
                        <Label htmlFor={fileType.id} className="text-xs">{fileType.label}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Date Picker Settings */}
            {editingQuestion.type === 'calendar' && (
              <div className="space-y-4">
                <Label>Date Picker Settings</Label>
                
                <div className="flex items-center space-x-2">
                  <Switch
                    id="date-range"
                    checked={editingQuestion.settings?.dateRange || false}
                    onCheckedChange={(checked) => setEditingQuestion({
                      ...editingQuestion,
                      settings: { ...editingQuestion.settings, dateRange: checked }
                    })}
                  />
                  <Label htmlFor="date-range">
                    {editingQuestion.settings?.dateRange ? 'Date Range Selection' : 'Single Date Selection'}
                  </Label>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="min-date">Minimum Date</Label>
                    <Input
                      id="min-date"
                      type="date"
                      value={editingQuestion.settings?.minDate || ''}
                      onChange={(e) => setEditingQuestion({
                        ...editingQuestion,
                        settings: { ...editingQuestion.settings, minDate: e.target.value }
                      })}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="max-date">Maximum Date</Label>
                    <Input
                      id="max-date"
                      type="date"
                      value={editingQuestion.settings?.maxDate || ''}
                      onChange={(e) => setEditingQuestion({
                        ...editingQuestion,
                        settings: { ...editingQuestion.settings, maxDate: e.target.value }
                      })}
                    />
                  </div>
                </div>
              </div>
            )}

            <Separator />

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Switch
                  id="required"
                  checked={editingQuestion.settings?.required || false}
                  onCheckedChange={(checked) => setEditingQuestion({
                    ...editingQuestion,
                    settings: { ...editingQuestion.settings, required: checked }
                  })}
                />
                <Label htmlFor="required">Required question</Label>
              </div>
              
              <Button onClick={handleUpdateQuestion}>
                <Edit className="w-4 h-4 mr-2" />
                Update Question
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}