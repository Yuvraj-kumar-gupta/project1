import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Input } from '../ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { ArrowLeft, Save, Share, Plus, Smartphone, Monitor } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useSurvey } from '../survey/SurveyContext';
import { toast } from 'sonner@2.0.3';
import { getSurveyById } from '../../utils/localStorage';
import { QuestionsTab } from './edit-tabs/QuestionsTab';
import { LogicTab } from './edit-tabs/LogicTab';
import { FlowchartCanvas } from './FlowchartCanvas';
import { MobilePreview } from './preview/MobilePreview';
import { DesktopPreview } from './preview/DesktopPreview';

interface EditModeScreenProps {
  surveyId: string;
  onNavigate: (screen: any) => void;
}

export function EditModeScreen({ surveyId, onNavigate }: EditModeScreenProps) {
  const { user } = useAuth();
  const { currentSurvey, setCurrentSurvey } = useSurvey();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('questions');
  const [previewMode, setPreviewMode] = useState<'mobile' | 'desktop'>('mobile');
  const [surveyTitle, setSurveyTitle] = useState('');
  const [showPublishDialog, setShowPublishDialog] = useState(false);

  useEffect(() => {
    loadSurvey();
  }, [surveyId]);

  useEffect(() => {
    if (currentSurvey) {
      setSurveyTitle(currentSurvey.title);
    }
  }, [currentSurvey]);

  const loadSurvey = () => {
    try {
      const survey = getSurveyById(surveyId);
      if (survey) {
        // Ensure the survey has the expected structure
        const formattedSurvey = {
          ...survey,
          questions: survey.questions || [],
          logicRules: survey.logicRules || []
        };
        setCurrentSurvey(formattedSurvey);
        console.log('Loaded survey with questions:', formattedSurvey.questions.length);
      } else {
        console.error('Survey not found');
        toast.error('Survey not found');
      }
    } catch (error) {
      console.error('Error loading survey:', error);
      toast.error('Failed to load survey');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (shouldPublish = false) => {
    if (!currentSurvey) return;

    setIsSaving(true);
    try {
      const token = getAccessToken();
      const updateData = {
        ...currentSurvey,
        title: surveyTitle,
        status: shouldPublish ? 'live' : currentSurvey.status,
      };

      const response = await fetch(`${serverUrl}/surveys/${surveyId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        const data = await response.json();
        setCurrentSurvey(data.survey);
        toast.success(shouldPublish ? 'Survey published successfully!' : 'Survey saved successfully!');
        
        if (shouldPublish) {
          setShowPublishDialog(true);
        }
      } else {
        toast.error('Failed to save survey');
      }
    } catch (error) {
      console.error('Error saving survey:', error);
      toast.error('Failed to save survey');
    } finally {
      setIsSaving(false);
    }
  };

  const getPublicUrl = () => {
    return `${window.location.origin}?survey=${surveyId}`;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!currentSurvey) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Survey not found</p>
          <Button onClick={() => onNavigate({ type: 'dashboard' })} className="mt-4">
            Back to Dashboard
          </Button>
        </div>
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
              <div className="flex items-center gap-2">
                <Input
                  value={surveyTitle}
                  onChange={(e) => setSurveyTitle(e.target.value)}
                  className="text-lg border-none shadow-none p-4 h-24px"
                  placeholder="Survey Title"
                />
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                onClick={() => handleSave()}
                disabled={isSaving}
              >
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? 'Saving...' : 'Save Draft'}
              </Button>
              
              <Button 
                onClick={() => handleSave(true)}
                disabled={isSaving || !currentSurvey.questions.length}
              >
                <Share className="w-4 h-4 mr-2" />
                Publish
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="questions">Questions</TabsTrigger>
            <TabsTrigger value="logic">Logic</TabsTrigger>
          </TabsList>
          
          <TabsContent value="questions" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Left Panel - Question Editor (60%) */}
              <div className="lg:col-span-3">
                <QuestionsTab surveyId={surveyId} />
              </div>
              
              {/* Right Panel - Preview (40%) */}
              <div className="lg:col-span-2">
                <Card className="sticky top-6">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Preview</CardTitle>
                      <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
                        <Button
                          variant={previewMode === 'mobile' ? 'default' : 'ghost'}
                          size="sm"
                          onClick={() => setPreviewMode('mobile')}
                        >
                          <Smartphone className="w-4 h-4" />
                        </Button>
                        <Button
                          variant={previewMode === 'desktop' ? 'default' : 'ghost'}
                          size="sm"
                          onClick={() => setPreviewMode('desktop')}
                        >
                          <Monitor className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <CardDescription>
                      See how your survey looks to respondents
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {previewMode === 'mobile' ? (
                      <MobilePreview survey={currentSurvey} />
                    ) : (
                      <DesktopPreview survey={currentSurvey} />
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="logic" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Left Panel - Logic Builder (40%) */}
              <div className="lg:col-span-2">
                <LogicTab surveyId={surveyId} />
              </div>
              
              {/* Right Panel - Logic Canvas (60%) */}
              <div className="lg:col-span-3 flex flex-col">
                <Card className="flex-1 flex flex-col">
                  <CardHeader className="flex-shrink-0">
                    <CardTitle>Logic Flow</CardTitle>
                    <CardDescription>
                      Interactive flowchart of your survey logic. Drag cards to organize your flow.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1 p-0">
                    <FlowchartCanvas className="h-full" />
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Publish Dialog */}
      <Dialog open={showPublishDialog} onOpenChange={setShowPublishDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Survey Published Successfully!</DialogTitle>
            <DialogDescription>
              Your survey is now live and ready to collect responses.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Public Survey Link</label>
              <div className="flex items-center gap-2 mt-1">
                <Input 
                  value={getPublicUrl()} 
                  readOnly 
                  className="flex-1"
                />
                <Button 
                  variant="outline" 
                  onClick={() => copyToClipboard(getPublicUrl())}
                >
                  Copy
                </Button>
              </div>
            </div>
            
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-4">
                Share this link to start collecting responses
              </p>
              <Button onClick={() => setShowPublishDialog(false)}>
                Got it!
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}