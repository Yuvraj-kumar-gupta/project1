import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Badge } from '../ui/badge';
import { ArrowLeft, Download, Users, TrendingUp, Clock, BarChart } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useSurvey } from './SurveyContext';
import { projectId } from '../../utils/supabase/info';
import { toast } from 'sonner@2.0.3';

interface AnalyticsScreenProps {
  surveyId: string;
  onNavigate: (screen: any) => void;
}

interface ResponseData {
  id: string;
  surveyId: string;
  submissionId: string;
  responses: Record<string, any>;
  createdAt: string;
}

export function AnalyticsScreen({ surveyId, onNavigate }: AnalyticsScreenProps) {
  const { getAccessToken } = useAuth();
  const { currentSurvey, setCurrentSurvey } = useSurvey();
  const [responses, setResponses] = useState<ResponseData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const serverUrl = `https://${projectId}.supabase.co/functions/v1/make-server-3b15f2bc`;

  useEffect(() => {
    loadSurveyAndResponses();
  }, [surveyId]);

  const loadSurveyAndResponses = async () => {
    try {
      const token = getAccessToken();
      
      // Load survey
      const surveyResponse = await fetch(`${serverUrl}/surveys/${surveyId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (surveyResponse.ok) {
        const surveyData = await surveyResponse.json();
        setCurrentSurvey(surveyData.survey);
      }

      // Load responses
      const responsesResponse = await fetch(`${serverUrl}/surveys/${surveyId}/responses`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (responsesResponse.ok) {
        const responsesData = await responsesResponse.json();
        setResponses(responsesData.responses || []);
      } else {
        toast.error('Failed to load responses');
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load analytics data');
    } finally {
      setIsLoading(false);
    }
  };

  const downloadCSV = () => {
    if (!currentSurvey || !responses.length) {
      toast.error('No data to export');
      return;
    }

    // Create CSV headers
    const headers = ['Submission ID', 'Date', ...currentSurvey.questions.map(q => q.text)];
    
    // Create CSV rows
    const rows = responses.map(response => {
      const row = [
        response.submissionId,
        new Date(response.createdAt).toLocaleDateString(),
      ];
      
      currentSurvey.questions.forEach(question => {
        const answer = response.responses[question.id];
        if (answer) {
          if (question.type === 'mcq' && question.options) {
            const option = question.options.find(opt => opt.id === answer);
            row.push(option?.label || answer);
          } else {
            row.push(answer);
          }
        } else {
          row.push('');
        }
      });
      
      return row;
    });

    // Convert to CSV
    const csvContent = [headers, ...rows].map(row => 
      row.map(field => `"${field}"`).join(',')
    ).join('\n');

    // Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${currentSurvey.title}_responses.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success('CSV downloaded successfully!');
  };

  const getAnswerDisplay = (questionId: string, answer: any) => {
    const question = currentSurvey?.questions.find(q => q.id === questionId);
    if (!question) return answer;

    if (question.type === 'mcq' && question.options) {
      const option = question.options.find(opt => opt.id === answer);
      return option?.label || answer;
    }

    if (question.type === 'rating') {
      return `${answer}/${question.settings?.scale || 5}`;
    }

    return answer;
  };

  const calculateStats = () => {
    const totalResponses = responses.length;
    const avgCompletionTime = '2m 45s'; // Mock data
    const completionRate = currentSurvey?.status === 'live' ? '78%' : '100%'; // Mock data
    
    return {
      totalResponses,
      avgCompletionTime,
      completionRate,
    };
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

  const stats = calculateStats();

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
                <h1 className="text-xl">Analytics</h1>
                <p className="text-sm text-muted-foreground">{currentSurvey.title}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Badge variant={currentSurvey.status === 'live' ? 'default' : 'secondary'}>
                {currentSurvey.status}
              </Badge>
              <Button 
                variant="outline" 
                onClick={downloadCSV}
                disabled={!responses.length}
              >
                <Download className="w-4 h-4 mr-2" />
                Download CSV
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">Total Responses</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{stats.totalResponses}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">Avg. Completion Time</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{stats.avgCompletionTime}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">Completion Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{stats.completionRate}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">Questions</CardTitle>
              <BarChart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{currentSurvey.questions.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Responses Table */}
        <Card>
          <CardHeader>
            <CardTitle>Survey Responses</CardTitle>
            <CardDescription>
              {responses.length > 0 
                ? `${responses.length} responses collected`
                : 'No responses collected yet'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {responses.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📊</div>
                <h3 className="text-lg mb-2">No responses yet</h3>
                <p className="text-muted-foreground mb-6">
                  Share your survey to start collecting responses
                </p>
                {currentSurvey.status === 'live' && (
                  <Button onClick={() => {
                    const url = `${window.location.origin}?survey=${surveyId}`;
                    navigator.clipboard.writeText(url);
                    toast.success('Survey link copied to clipboard!');
                  }}>
                    Copy Survey Link
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Submission ID</TableHead>
                      <TableHead>Date</TableHead>
                      {currentSurvey.questions.map((question, index) => (
                        <TableHead key={question.id} className="min-w-[150px]">
                          Q{index + 1}: {question.text.length > 30 
                            ? `${question.text.slice(0, 30)}...` 
                            : question.text
                          }
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {responses.map((response) => (
                      <TableRow key={response.id}>
                        <TableCell className="font-mono text-xs">
                          {response.submissionId.slice(0, 8)}...
                        </TableCell>
                        <TableCell>
                          {new Date(response.createdAt).toLocaleDateString()}
                        </TableCell>
                        {currentSurvey.questions.map((question) => (
                          <TableCell key={question.id}>
                            {response.responses[question.id] 
                              ? getAnswerDisplay(question.id, response.responses[question.id])
                              : '-'
                            }
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}