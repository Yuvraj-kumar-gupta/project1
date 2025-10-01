import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Checkbox } from '../ui/checkbox';
import { Badge } from '../ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { ArrowLeft, Sparkles, Lock, Unlock, Trash2, RotateCcw, Edit, Upload, Star, Calendar, FileUp } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useSurvey, Question } from '../survey/SurveyContext';
import { toast } from 'sonner@2.0.3';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import { getSurveyById, generateQuestionsWithAI, generateQuestionVariants, generateId, AIGenerationParams } from '../../utils/dataService';

interface AIGenerationScreenProps {
  surveyId: string;
  onNavigate: (screen: any) => void;
}

interface GenerationForm {
  description: string;
  numQuestions: number;
  audience: string;
  tone: string;
  types: string[];
  domain: string;
  keywords: string;
  additionalInfo: string;
  aiModel: string;
  sourceFile?: File;
}

export function AIGenerationScreen({ surveyId, onNavigate }: AIGenerationScreenProps) {
  const { user } = useAuth();
  const { currentSurvey, setCurrentSurvey } = useSurvey();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedQuestions, setGeneratedQuestions] = useState<Question[]>([]);
  const [isLoadingSurvey, setIsLoadingSurvey] = useState(true);
  const [selectedVariantQuestion, setSelectedVariantQuestion] = useState<Question | null>(null);
  const [variants, setVariants] = useState<string[]>([]);
  const [isGeneratingVariants, setIsGeneratingVariants] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  
  // Updated model options - only free models
  const modelOptions = [
    { 
      label: "Mistral 7B (Free & Creative)", 
      value: "mistralai/mistral-7b-instruct" 
    },
    { 
      label: "Google Gemini Flash (Official)", 
      value: "google/gemini-1.5-flash"
    },
    { 
      label: "Qwen 2.5 7B (Free & Smart)", 
      value: "qwen/qwen-2.5-7b-instruct" 
    },
    { 
      label: "Llama 3.2 3B (Free & Fast)", 
      value: "meta-llama/llama-3.2-3b-instruct" 
    },
    { 
      label: "Phi-3 Mini (Free & Efficient)", 
      value: "microsoft/phi-3-mini-128k-instruct" 
    },
    { 
      label: "Nous Hermes 2 (Free & Versatile)", 
      value: "nousresearch/nous-hermes-2-mixtral-8x7b-dpo" 
    }
  ];

  const [form, setForm] = useState<GenerationForm>({
    description: '',
    numQuestions: 5,
    audience: '',
    tone: 'professional',
    types: ['mcq'],
    domain: '',
    keywords: '',
    additionalInfo: '',
    aiModel: 'mistralai/mistral-7b-instruct'
  });

  // Add state for keyword badges
  const [keywordBadges, setKeywordBadges] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState('');

  useEffect(() => {
    loadSurvey();
  }, [surveyId]);

  // Initialize keyword badges from existing keywords when form loads
  useEffect(() => {
    if (form.keywords && keywordBadges.length === 0) {
      const existingKeywords = form.keywords.split(',').map(k => k.trim()).filter(k => k);
      setKeywordBadges(existingKeywords);
    }
  }, [form.keywords, keywordBadges.length]);

  const loadSurvey = async () => {
    try {
      const survey = await getSurveyById(surveyId);
      if (survey) {
        setCurrentSurvey(survey);
        if (survey.questions && survey.questions.length > 0) {
          setGeneratedQuestions(survey.questions);
        }
      } else {
        toast.error('Survey not found');
      }
    } catch (error) {
      console.error('Error loading survey:', error);
      toast.error('Failed to load survey');  
    } finally {
      setIsLoadingSurvey(false);
    }
  };

  const handleGenerate = async () => {
    if (!form.description.trim()) {
      toast.error('Please provide a survey description');
      return;
    }

    setIsGenerating(true);
    try {
      // Create structured AI generation parameters
      const aiParams: AIGenerationParams = {
        description: form.description,
        numQuestions: form.numQuestions,
        audience: form.audience,
        tone: form.tone,
        types: form.types,
        domain: form.domain,
        keywords: keywordBadges.join(', '), // Use the badges instead of form.keywords
        additionalInfo: form.additionalInfo
      };

      const questions = await generateQuestionsWithAI(aiParams, form.aiModel);
      setGeneratedQuestions(questions);
      toast.success(`Generated ${questions.length} questions using structured AI prompting!`);
    } catch (error) {
      console.error('Error generating questions:', error);
      toast.error('Failed to generate questions');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateUnlocked = async () => {
    const unlockedQuestions = generatedQuestions.filter(q => !q.locked);
    if (unlockedQuestions.length === 0) {
      toast.error('All questions are locked');
      return;
    }

    setIsGenerating(true);
    try {
      // Create structured AI generation parameters for regeneration
      const aiParams: AIGenerationParams = {
        description: form.description,
        numQuestions: unlockedQuestions.length,
        audience: form.audience,
        tone: form.tone,
        types: form.types,
        domain: form.domain,
        keywords: keywordBadges.join(', '), // Use the badges
        additionalInfo: form.additionalInfo
      };

      const newQuestions = await generateQuestionsWithAI(aiParams, form.aiModel);
      // Replace only unlocked questions, keep locked ones
      const lockedQuestions = generatedQuestions.filter(q => q.locked);
      const updatedQuestions = [...lockedQuestions, ...newQuestions];
      setGeneratedQuestions(updatedQuestions);
      toast.success(`Regenerated ${newQuestions.length} unlocked questions using structured AI prompting!`);
    } catch (error) {
      console.error('Error regenerating questions:', error);
      toast.error('Failed to regenerate questions');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateVariants = async (question: Question) => {
    setSelectedVariantQuestion(question);
    setIsGeneratingVariants(true);
    
    try {
      const context = {
        description: currentSurvey?.title || 'Survey',
        audience: form.audience,
        domain: form.domain
      };
      
      const generatedVariants = await generateQuestionVariants(
        question.text,
        question.type,
        context,
        form.tone,
        form.aiModel
      );
      
      setVariants(generatedVariants);
    } catch (error) {
      console.error('Error generating variants:', error);
      toast.error('Failed to generate variants');
    } finally {
      setIsGeneratingVariants(false);
    }
  };

  const updateQuestionText = (questionId: string, newText: string) => {
    // Immediately update the question text for seamless replacement
    setGeneratedQuestions(prev => 
      prev.map(q => q.id === questionId ? { ...q, text: newText } : q)
    );
    // Close the dialog immediately
    setVariants([]);
    setSelectedVariantQuestion(null);
    toast.success('Question updated successfully');
  };

  const handleTitleEdit = () => {
    setEditedTitle(currentSurvey?.title || '');
    setIsEditingTitle(true);
  };

  const handleTitleSave = () => {
    if (!editedTitle.trim()) {
      toast.error('Survey title cannot be empty');
      return;
    }

    try {
      if (currentSurvey) {
        const updatedSurvey = { ...currentSurvey, title: editedTitle.trim() };
        setCurrentSurvey(updatedSurvey);
        setIsEditingTitle(false);
        toast.success('Survey title updated successfully');
      }
    } catch (error) {
      console.error('Error updating title:', error);
      toast.error('Failed to update title');
    }
  };

  const handleTitleCancel = () => {
    setIsEditingTitle(false);
    setEditedTitle('');
  };

  const handleTitleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleTitleSave();
    } else if (e.key === 'Escape') {
      handleTitleCancel();
    }
  };

  const addKeywordTag = (tag: string) => {
    const currentKeywords = form.keywords.trim();
    const keywordArray = currentKeywords ? currentKeywords.split(',').map(k => k.trim()) : [];
    
    if (!keywordArray.includes(tag)) {
      const newKeywords = keywordArray.length > 0 ? `${currentKeywords}, ${tag}` : tag;
      handleFormChange('keywords', newKeywords);
    }
  };

  // Handle keyword badge input
  const handleKeywordInputKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const trimmedInput = keywordInput.trim();
      if (trimmedInput && !keywordBadges.includes(trimmedInput)) {
        setKeywordBadges(prev => [...prev, trimmedInput]);
        setKeywordInput('');
        // Also update the form keywords for backward compatibility
        const updatedKeywords = keywordBadges.length > 0 
          ? [...keywordBadges, trimmedInput].join(', ')
          : trimmedInput;
        handleFormChange('keywords', updatedKeywords);
      }
    }
  };

  // Remove keyword badge
  const removeKeywordBadge = (indexToRemove: number) => {
    const updatedBadges = keywordBadges.filter((_, index) => index !== indexToRemove);
    setKeywordBadges(updatedBadges);
    // Update form keywords
    handleFormChange('keywords', updatedBadges.join(', '));
  };

  // Add keyword badge from suggested tags
  const addKeywordBadge = (tag: string) => {
    if (!keywordBadges.includes(tag)) {
      const updatedBadges = [...keywordBadges, tag];
      setKeywordBadges(updatedBadges);
      handleFormChange('keywords', updatedBadges.join(', '));
    }
  };

  const toggleQuestionLock = (questionId: string) => {
    setGeneratedQuestions(prev => 
      prev.map(q => q.id === questionId ? { ...q, locked: !q.locked } : q)
    );
  };

  const deleteQuestion = (questionId: string) => {
    setGeneratedQuestions(prev => prev.filter(q => q.id !== questionId));
  };

  const handleEditMode = () => {
    if (generatedQuestions.length === 0) {
      toast.error('Generate some questions first');
      return;
    }

    try {
      // Ensure questions have proper order and structure
      const questionsWithOrder = generatedQuestions.map((q, index) => ({
        ...q,
        order: index + 1,
        internalId: q.internalId || `@q${index + 1}`
      }));
      
      if (currentSurvey) {
        // Update the survey context with the generated questions
        const updatedSurvey = {
          ...currentSurvey,
          questions: questionsWithOrder,
          logicRules: currentSurvey.logicRules || []
        };
        setCurrentSurvey(updatedSurvey);
        
        toast.success('Questions saved successfully!');
        onNavigate({ type: 'edit', surveyId });
      }
    } catch (error) {
      console.error('Error saving questions:', error);
      toast.error('Failed to save questions');
    }
  };

  const handleFormChange = (field: keyof GenerationForm, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setForm(prev => ({ ...prev, sourceFile: file }));
      toast.success('File uploaded successfully');
    }
  };

  const domainOptions = [
    'Healthcare & Medical',
    'Education & Training',
    'Technology & IT',
    'Finance & Banking',
    'Retail & E-commerce',
    'Marketing & Advertising',
    'Human Resources',
    'Customer Service',
    'Real Estate',
    'Hospitality & Tourism',
    'Manufacturing',
    'Nonprofit & Social Services',
    'Government & Public Sector',
    'Legal & Professional Services',
    'Entertainment & Media',
    'Sports & Fitness',
    'Food & Beverage',
    'Transportation & Logistics',
    'Energy & Utilities',
    'Other'
  ];

  const domainSuggestedTags: Record<string, string[]> = {
    'Healthcare & Medical': ['patient satisfaction', 'quality of care', 'medical services', 'healthcare outcomes', 'patient experience', 'treatment effectiveness'],
    'Education & Training': ['learning outcomes', 'course feedback', 'student satisfaction', 'training effectiveness', 'curriculum assessment', 'knowledge retention'],
    'Technology & IT': ['user experience', 'software usability', 'system performance', 'feature requests', 'bug reports', 'technical support'],
    'Finance & Banking': ['customer service', 'financial products', 'transaction experience', 'security concerns', 'account management', 'loan satisfaction'],
    'Retail & E-commerce': ['product quality', 'shopping experience', 'customer service', 'delivery satisfaction', 'website usability', 'brand loyalty'],
    'Marketing & Advertising': ['brand awareness', 'campaign effectiveness', 'market research', 'consumer behavior', 'advertising impact', 'brand perception'],
    'Human Resources': ['employee satisfaction', 'workplace culture', 'benefits assessment', 'performance feedback', 'training needs', 'work-life balance'],
    'Customer Service': ['support quality', 'response time', 'problem resolution', 'representative knowledge', 'service accessibility', 'overall satisfaction'],
    'Real Estate': ['property satisfaction', 'location preferences', 'agent performance', 'market trends', 'property features', 'buying experience'],
    'Hospitality & Tourism': ['guest experience', 'service quality', 'amenities satisfaction', 'booking process', 'staff performance', 'value for money'],
    'Manufacturing': ['product quality', 'production efficiency', 'safety measures', 'equipment performance', 'process improvement', 'workplace conditions'],
    'Nonprofit & Social Services': ['program effectiveness', 'community impact', 'volunteer experience', 'service accessibility', 'mission alignment', 'donor satisfaction'],
    'Government & Public Sector': ['public services', 'citizen satisfaction', 'accessibility', 'transparency', 'efficiency', 'community needs'],
    'Legal & Professional Services': ['service quality', 'legal expertise', 'communication effectiveness', 'case outcomes', 'client satisfaction', 'professional conduct'],
    'Entertainment & Media': ['content quality', 'user engagement', 'platform usability', 'entertainment value', 'accessibility features', 'content preferences'],
    'Sports & Fitness': ['facility quality', 'equipment satisfaction', 'program effectiveness', 'instructor performance', 'fitness goals', 'member experience'],
    'Food & Beverage': ['taste satisfaction', 'service quality', 'menu variety', 'dietary accommodations', 'atmosphere', 'value for money'],
    'Transportation & Logistics': ['delivery satisfaction', 'service reliability', 'tracking accuracy', 'customer support', 'shipping experience', 'logistics efficiency'],
    'Energy & Utilities': ['service reliability', 'billing satisfaction', 'customer support', 'energy efficiency', 'sustainability practices', 'utility services'],
    'Other': ['customer satisfaction', 'service quality', 'user experience', 'feedback collection', 'performance assessment', 'general inquiry']
  };

  const getSuggestedTags = (domain: string): string[] => {
    return domainSuggestedTags[domain] || [];
  };

  const handleTypeToggle = (type: string, checked: boolean) => {
    if (checked) {
      setForm(prev => ({ ...prev, types: [...prev.types, type] }));
    } else {
      setForm(prev => ({ ...prev, types: prev.types.filter(t => t !== type) }));
    }
  };

  const renderQuestionPreview = (question: Question) => {
    switch (question.type) {
      case 'rating':
        return (
          <div className="mt-2 flex items-center gap-1">
            {Array.from({ length: question.settings?.scale || 5 }, (_, i) => (
              <Star key={i} className="w-4 h-4 text-yellow-400" />
            ))}
            <span className="text-xs text-muted-foreground ml-2">
              1-{question.settings?.scale || 5} scale
            </span>
          </div>
        );
      case 'upload':
        return (
          <div className="mt-2 flex items-center gap-2 p-2 border border-dashed border-border rounded-md">
            <FileUp className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">File upload area</span>
          </div>
        );
      case 'calendar':
        return (
          <div className="mt-2 flex items-center gap-2 p-2 border border-border rounded-md">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Date picker</span>
          </div>
        );
      case 'text':
        return (
          <div className="mt-2">
            <div className="h-8 border border-border rounded-md bg-input-background"></div>
          </div>
        );
      default:
        return question.options && (
          <div className="mt-2 space-y-1">
            {question.options.map((option) => (
              <div key={option.id} className="text-xs text-muted-foreground pl-4">
                • {option.label}
              </div>
            ))}
          </div>
        );
    }
  };

  if (isLoadingSurvey) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => onNavigate({ type: 'dashboard' })}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
              <div>
                <h1 className="text-xl">AI Generation</h1>
                {isEditingTitle ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={editedTitle}
                      onChange={(e) => setEditedTitle(e.target.value)}
                      onKeyDown={handleTitleKeyPress}
                      onBlur={handleTitleSave}
                      autoFocus
                      className="text-sm h-6 px-2 py-0 bg-background border-input"
                      placeholder="Enter survey title"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={handleTitleCancel}
                    >
                      ×
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 group">
                    <p className="text-sm text-muted-foreground">{currentSurvey?.title}</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={handleTitleEdit}
                    >
                      <Edit className="w-3 h-3" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {generatedQuestions.length > 0 && (
                <Button 
                  variant="outline"
                  onClick={handleRegenerateUnlocked}
                  disabled={isGenerating}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Regenerate Unlocked
                </Button>
              )}
              <Button onClick={handleEditMode} disabled={generatedQuestions.length === 0}>
                <Edit className="w-4 h-4 mr-2" />
                Continue to Edit Mode
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left Panel - Form (40%) */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5" />
                  AI Survey Generation
                </CardTitle>
                <CardDescription>
                  Describe your survey and let AI generate intelligent questions for you
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="description">Survey Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe what your survey is about, what you want to learn from respondents..."
                    value={form.description}
                    onChange={(e) => handleFormChange('description', e.target.value)}
                    rows={4}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="numQuestions">Number of Questions</Label>
                    <div className="relative">
                      <input
                        id="numQuestions"
                        type="number"
                        min="1"
                        max="20"
                        value={form.numQuestions}
                        onChange={(e) => {
                          const value = parseInt(e.target.value);
                          handleFormChange('numQuestions', isNaN(value) ? 1 : value);
                        }}
                        className="flex h-10 w-full rounded-md border-0 bg-input-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        style={{
                          MozAppearance: 'textfield'
                        }}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="tone">Tone</Label>
                    <Select value={form.tone} onValueChange={(value) => handleFormChange('tone', value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="professional">Professional</SelectItem>
                        <SelectItem value="casual">Casual</SelectItem>
                        <SelectItem value="friendly">Friendly</SelectItem>
                        <SelectItem value="formal">Formal</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-4">
                  <Label>Question Types</Label>
                  <div className="grid grid-cols-2 gap-2 px-[11px] px-[4px] py-[0px]">
                    {[
                      { id: 'mcq', label: 'Multiple Choice' },
                      { id: 'rating', label: 'Rating Scale' },
                      { id: 'text', label: 'Text Input' },
                      { id: 'upload', label: 'File Upload' },
                      { id: 'calendar', label: 'Calendar' },
                    ].map((type) => (
                      <div key={type.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={type.id}
                          checked={form.types.includes(type.id)}
                          onCheckedChange={(checked) => handleTypeToggle(type.id, checked as boolean)}
                        />
                        <Label htmlFor={type.id} className="text-sm">{type.label}</Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="audience">Target Audience</Label>
                  <Textarea
                    id="audience"
                    placeholder="Describe your target audience in detail (e.g., age range, profession, interests, demographics...)"
                    value={form.audience}
                    onChange={(e) => handleFormChange('audience', e.target.value)}
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="domain">Domain/Industry</Label>
                  <Select value={form.domain} onValueChange={(value) => handleFormChange('domain', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select your domain/industry" />
                    </SelectTrigger>
                    <SelectContent>
                      {domainOptions.map((domain) => (
                        <SelectItem key={domain} value={domain}>
                          {domain}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="keywords">Keywords/Tags</Label>
                  
                  {/* Display keyword badges */}
                  {keywordBadges.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {keywordBadges.map((badge, index) => (
                        <Badge 
                          key={index} 
                          variant="secondary" 
                          className="flex items-center gap-1 px-2 py-1"
                        >
                          {badge}
                          <button
                            onClick={() => removeKeywordBadge(index)}
                            className="ml-1 text-muted-foreground hover:text-foreground transition-colors"
                            type="button"
                          >
                            ×
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                  
                  <Input
                    id="keywords"
                    placeholder="Type a keyword and press Enter to add (e.g., satisfaction, feedback, preferences)"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={handleKeywordInputKeyPress}
                  />
                  
                  {form.domain && getSuggestedTags(form.domain).length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm text-muted-foreground">Suggested tags for {form.domain}:</p>
                      <div className="flex flex-wrap gap-1">
                        {getSuggestedTags(form.domain).map((tag) => (
                          <Button
                            key={tag}
                            variant="outline"
                            size="sm"
                            className="h-6 px-2 py-0 text-xs"
                            onClick={() => addKeywordBadge(tag)}
                          >
                            {tag}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="aiModel">AI Model</Label>
                  <Select value={form.aiModel} onValueChange={(value) => handleFormChange('aiModel', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {modelOptions.map((model) => (
                        <SelectItem key={model.value} value={model.value}>
                          {model.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Select a top-tier AI model to generate intelligent, context-aware survey questions.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Additional Information</Label>
                  <div className="space-y-3">
                    <Textarea
                      placeholder="Any additional context, requirements, or specific instructions for the AI..."
                      value={form.additionalInfo}
                      onChange={(e) => handleFormChange('additionalInfo', e.target.value)}
                      rows={3}
                    />
                    
                    <div className="border border-dashed border-border rounded-lg p-4">
                      <Label htmlFor="file-upload" className="block text-sm mb-2">
                        Source Upload
                      </Label>
                      <Input
                        id="file-upload"
                        type="file"
                        onChange={handleFileUpload}
                        accept=".txt,.pdf,.doc,.docx"
                        className="mb-2"
                      />
                      <p className="text-xs text-muted-foreground">
                        Upload documents to provide additional context (PDF, DOC, TXT)
                      </p>
                      {form.sourceFile && (
                        <p className="text-xs text-green-600 mt-1">
                          ✓ {form.sourceFile.name} uploaded
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={handleGenerate} 
                  disabled={isGenerating || !form.description.trim()}
                  className="w-full"
                >
                  {isGenerating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Generating Questions...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Generate Survey Questions
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Generated Questions (60%) */}
          <div className="lg:col-span-3">
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Generated Questions</CardTitle>
                <CardDescription>
                  Review and customize your AI-generated questions
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isGenerating ? (
                  <div className="text-center py-12">
                    {/* AI Generation Loading Animation */}
                    <div className="mx-auto mb-6 w-48 h-36 flex items-center justify-center relative">
                      <div className="relative">
                        {/* Pulsing Brain */}
                        <div className="animate-pulse">
                          <svg 
                            viewBox="0 0 100 100" 
                            className="w-16 h-16 text-primary"
                            fill="none" 
                            stroke="currentColor" 
                            strokeWidth="2"
                          >
                            <circle cx="50" cy="50" r="30" className="stroke-primary/40" />
                            <path 
                              d="M 35 40 Q 45 35 55 40 Q 60 45 55 55 Q 50 60 45 55 Q 40 50 35 55 Q 30 50 35 40"
                              className="stroke-primary/60"
                              strokeWidth="1.5"
                            />
                          </svg>
                        </div>
                        
                        {/* Orbiting Sparkles */}
                        <div className="absolute inset-0 animate-spin" style={{animationDuration: '3s'}}>
                          <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-2">
                            <div className="w-2 h-2 bg-primary/60 rounded-full animate-pulse"></div>
                          </div>
                          <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-2">
                            <div className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-pulse" style={{animationDelay: '0.5s'}}></div>
                          </div>
                          <div className="absolute left-0 top-1/2 transform -translate-y-1/2 -translate-x-2">
                            <div className="w-1.5 h-1.5 bg-primary/50 rounded-full animate-pulse" style={{animationDelay: '1s'}}></div>
                          </div>
                          <div className="absolute right-0 top-1/2 transform -translate-y-1/2 translate-x-2">
                            <div className="w-2 h-2 bg-primary/60 rounded-full animate-pulse" style={{animationDelay: '1.5s'}}></div>
                          </div>
                        </div>
                        
                        {/* Counter-rotating Question Marks */}
                        <div className="absolute inset-0 animate-spin" style={{animationDuration: '4s', animationDirection: 'reverse'}}>
                          <div className="absolute top-2 right-2">
                            <span className="text-lg text-primary/40 animate-bounce" style={{animationDelay: '0.2s'}}>?</span>
                          </div>
                          <div className="absolute bottom-2 left-2">
                            <span className="text-sm text-primary/30 animate-bounce" style={{animationDelay: '0.8s'}}>?</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Loading Text with Dots Animation */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Generating Questions</h3>
                      <p className="text-muted-foreground flex items-center justify-center gap-1">
                        AI is crafting your questions
                        <span className="inline-flex gap-1">
                          <span className="animate-bounce" style={{animationDelay: '0s'}}>.</span>
                          <span className="animate-bounce" style={{animationDelay: '0.2s'}}>.</span>
                          <span className="animate-bounce" style={{animationDelay: '0.4s'}}>.</span>
                        </span>
                      </p>
                    </div>
                    
                    {/* Skeleton Question Previews */}
                    <div className="mt-8 space-y-4 max-w-md mx-auto">
                      {[1, 2, 3].map((i) => (
                        <div 
                          key={i} 
                          className="border border-border/50 rounded-lg p-4 bg-card/50 animate-pulse"
                          style={{animationDelay: `${i * 0.2}s`}}
                        >
                          <div className="flex items-center gap-2 mb-3">
                            <div className="h-5 w-8 bg-primary/20 rounded"></div>
                            <div className="h-5 w-12 bg-secondary/50 rounded"></div>
                          </div>
                          <div className="space-y-2">
                            <div className="h-4 bg-muted/50 rounded w-full"></div>
                            <div className="h-4 bg-muted/30 rounded w-3/4"></div>
                          </div>
                          <div className="mt-3 space-y-1">
                            <div className="h-3 bg-muted/20 rounded w-1/2"></div>
                            <div className="h-3 bg-muted/20 rounded w-2/3"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : generatedQuestions.length === 0 ? (
                  <div className="text-center py-12">
                    {/* AI Generation Illustration */}
                    <div className="mx-auto mb-6 w-48 h-36 flex items-center justify-center">
                      <svg 
                        viewBox="0 0 300 240" 
                        className="w-full h-full text-primary/20"
                        fill="none" 
                        stroke="currentColor" 
                        strokeWidth="1.5"
                      >
                        {/* Document/Paper */}
                        <rect 
                          x="80" 
                          y="60" 
                          width="140" 
                          height="160" 
                          rx="8" 
                          className="fill-card stroke-primary/30"
                          strokeWidth="2"
                        />
                        
                        {/* Document header */}
                        <rect 
                          x="95" 
                          y="75" 
                          width="110" 
                          height="4" 
                          rx="2" 
                          className="fill-primary/30"
                        />
                        
                        {/* Question lines */}
                        <rect x="95" y="95" width="90" height="2" rx="1" className="fill-primary/20" />
                        <rect x="95" y="105" width="75" height="2" rx="1" className="fill-primary/20" />
                        <rect x="95" y="115" width="85" height="2" rx="1" className="fill-primary/20" />
                        
                        <rect x="95" y="135" width="95" height="2" rx="1" className="fill-primary/20" />
                        <rect x="95" y="145" width="70" height="2" rx="1" className="fill-primary/20" />
                        <rect x="95" y="155" width="80" height="2" rx="1" className="fill-primary/20" />
                        
                        <rect x="95" y="175" width="85" height="2" rx="1" className="fill-primary/20" />
                        <rect x="95" y="185" width="90" height="2" rx="1" className="fill-primary/20" />
                        <rect x="95" y="195" width="65" height="2" rx="1" className="fill-primary/20" />
                        
                        {/* Brain/AI Icon */}
                        <circle 
                          cx="50" 
                          cy="120" 
                          r="25" 
                          className="fill-none stroke-primary/40"
                          strokeWidth="2"
                        />
                        {/* Brain pattern */}
                        <path 
                          d="M 35 110 Q 45 105 55 110 Q 60 115 55 125 Q 50 130 45 125 Q 40 120 35 125 Q 30 120 35 110"
                          className="fill-none stroke-primary/40"
                          strokeWidth="1.5"
                        />
                        <path 
                          d="M 40 115 Q 50 110 60 115"
                          className="fill-none stroke-primary/40"
                          strokeWidth="1"
                        />
                        <path 
                          d="M 38 125 Q 48 120 58 125"
                          className="fill-none stroke-primary/40"
                          strokeWidth="1"
                        />
                        
                        {/* Lightbulb */}
                        <circle 
                          cx="250" 
                          cy="80" 
                          r="18" 
                          className="fill-none stroke-primary/40"
                          strokeWidth="2"
                        />
                        <rect 
                          x="245" 
                          y="95" 
                          width="10" 
                          height="8" 
                          rx="2" 
                          className="fill-none stroke-primary/40"
                          strokeWidth="1.5"
                        />
                        <line 
                          x1="242" 
                          y1="105" 
                          x2="258" 
                          y2="105" 
                          className="stroke-primary/40"
                          strokeWidth="1.5"
                        />
                        {/* Lightbulb filament */}
                        <path 
                          d="M 240 80 Q 250 75 260 80"
                          className="fill-none stroke-primary/40"
                          strokeWidth="1"
                        />
                        <path 
                          d="M 242 85 Q 250 82 258 85"
                          className="fill-none stroke-primary/40"
                          strokeWidth="1"
                        />
                        
                        {/* Magic Sparkles */}
                        <g className="stroke-primary/50 fill-primary/50">
                          {/* Large sparkle */}
                          <path 
                            d="M 60 50 L 62 58 L 70 60 L 62 62 L 60 70 L 58 62 L 50 60 L 58 58 Z"
                            strokeWidth="1"
                          />
                          
                          {/* Medium sparkles */}
                          <path 
                            d="M 240 140 L 241 145 L 246 146 L 241 147 L 240 152 L 239 147 L 234 146 L 239 145 Z"
                            strokeWidth="1"
                          />
                          
                          <path 
                            d="M 120 40 L 121 44 L 125 45 L 121 46 L 120 50 L 119 46 L 115 45 L 119 44 Z"
                            strokeWidth="1"
                          />
                          
                          {/* Small sparkles */}
                          <circle cx="200" cy="50" r="2" strokeWidth="1" />
                          <circle cx="75" cy="180" r="1.5" strokeWidth="1" />
                          <circle cx="45" cy="200" r="1.5" strokeWidth="1" />
                          <circle cx="260" cy="170" r="2" strokeWidth="1" />
                          
                          {/* Connecting dots/lines for AI theme */}
                          <circle cx="30" cy="80" r="1.5" strokeWidth="1" />
                          <circle cx="25" cy="160" r="1.5" strokeWidth="1" />
                          <circle cx="270" cy="120" r="1.5" strokeWidth="1" />
                          
                          <line x1="30" y1="80" x2="45" y2="105" className="stroke-primary/30" strokeWidth="1" opacity="0.5"/>
                          <line x1="45" y1="135" x2="25" y2="160" className="stroke-primary/30" strokeWidth="1" opacity="0.5"/>
                          <line x1="235" y1="95" x2="270" y2="120" className="stroke-primary/30" strokeWidth="1" opacity="0.5"/>
                        </g>
                        
                        {/* Floating question marks */}
                        <g className="fill-none stroke-primary/40" strokeWidth="1.5">
                          <path d="M 20 40 Q 25 35 30 40 Q 30 45 27 47 L 27 50 M 27 55 L 27 55" strokeLinecap="round"/>
                          <path d="M 270 200 Q 275 195 280 200 Q 280 205 277 207 L 277 210 M 277 215 L 277 215" strokeLinecap="round"/>
                        </g>
                        
                        {/* Magic wand effect near document */}
                        <g className="stroke-primary/40" strokeWidth="1.5">
                          <line x1="190" y1="40" x2="200" y2="30" strokeLinecap="round"/>
                          <circle cx="200" cy="30" r="3" className="fill-none"/>
                          <line x1="198" y1="27" x2="202" y2="31" strokeLinecap="round"/>
                          <line x1="202" y1="27" x2="198" y2="31" strokeLinecap="round"/>
                        </g>
                      </svg>
                    </div>
                    <p className="text-muted-foreground">
                      Generate your first set of questions using AI to get started
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {generatedQuestions.map((question, index) => (
                      <div 
                        key={question.id} 
                        className="border border-border rounded-lg p-4 bg-card animate-list-item"
                        style={{animationDelay: `${index * 0.1}s`}}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="text-xs">
                                Q{index + 1}
                              </Badge>
                              <Badge variant="secondary" className="text-xs">
                                {question.type.toUpperCase()}
                              </Badge>
                              {question.locked && (
                                <Badge variant="outline" className="text-xs flex items-center gap-1">
                                  <Lock className="w-3 h-3" />
                                  Locked
                                </Badge>
                              )}
                            </div>
                            <p className="mb-2">{question.text}</p>
                            {renderQuestionPreview(question)}
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleGenerateVariants(question)}
                              disabled={isGeneratingVariants}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleQuestionLock(question.id)}
                            >
                              {question.locked ? (
                                <Lock className="w-4 h-4" />
                              ) : (
                                <Unlock className="w-4 h-4" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteQuestion(question.id)}
                              className="text-destructive hover:text-destructive"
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
          </div>
        </div>
      </div>

      {/* Variants Dialog */}
      <Dialog 
        open={!!selectedVariantQuestion && variants.length > 0} 
        onOpenChange={(open) => {
          if (!open) {
            setSelectedVariantQuestion(null);
            setVariants([]);
          }
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Question Variants</DialogTitle>
            <DialogDescription>
              Choose from AI-generated alternative versions of your question.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 max-h-96 overflow-y-auto">
            <div className="bg-muted/50 p-3 rounded-md">
              <p className="text-sm text-muted-foreground mb-2">Original Question:</p>
              <p className="text-sm">{selectedVariantQuestion?.text}</p>
            </div>
            
            {isGeneratingVariants ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                <span className="ml-2 text-sm text-muted-foreground">
                  Generating variants...
                </span>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground mb-3">Select a variant:</p>
                {variants.map((variant, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      if (selectedVariantQuestion) {
                        updateQuestionText(selectedVariantQuestion.id, variant);
                      }
                    }}
                    className="w-full text-left p-3 rounded-md border border-border hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    <div className="flex items-start gap-2">
                      <Badge variant="outline" className="text-xs mt-0.5">
                        {index + 1}
                      </Badge>
                      <span className="text-sm flex-1">{variant}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}