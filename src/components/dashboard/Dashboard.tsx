import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Badge } from '../ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { Plus, MoreHorizontal, BarChart3, Edit, Trash2, ChevronDown, MousePointer2, FileText, Activity, EditIcon, Users } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Survey } from '../survey/SurveyContext';
import { toast } from 'sonner@2.0.3';
import { getAllSurveys, createNewSurvey, deleteSurvey as deleteFromStorage, saveSurvey, initializeSampleData, migrateLocalStorageToSupabase } from '../../utils/dataService';

interface DashboardProps {
  onNavigate: (screen: any) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { user } = useAuth();
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    fetchSurveys();
  }, []);

  const fetchSurveys = async () => {
    try {
      // Try to migrate localStorage data first
      await migrateLocalStorageToSupabase();
      
      // Initialize sample data if no data exists
      await initializeSampleData();
      
      // Fetch surveys from Supabase
      const allSurveys = await getAllSurveys();
      setSurveys(allSurveys);
    } catch (error) {
      console.error('Error fetching surveys:', error);
      toast.error('Failed to load surveys');
    } finally {
      setIsLoading(false);
    }
  };

  const createNewSurveyLocal = async () => {
    setIsCreating(true);
    try {
      const newSurvey = await createNewSurvey(user?.id || 'mock-user');
      setSurveys(prev => [...prev, newSurvey]);
      toast.success('New survey created!');
      onNavigate({ type: 'generate', surveyId: newSurvey.id });
    } catch (error) {
      console.error('Error creating survey:', error);
      toast.error('Failed to create survey');
    } finally {
      setIsCreating(false);
    }
  };

  const updateSurveyStatus = async (surveyId: string, newStatus: string) => {
    try {
      const survey = surveys.find(s => s.id === surveyId);
      if (survey) {
        const updatedSurvey = { ...survey, status: newStatus as any, updatedAt: new Date().toISOString() };
        await saveSurvey(updatedSurvey);
        setSurveys(prev => 
          prev.map(s => 
            s.id === surveyId ? updatedSurvey : s
          )
        );
        toast.success(`Survey ${newStatus === 'live' ? 'published' : 'updated'}!`);
      }
    } catch (error) {
      console.error('Error updating survey status:', error);
      toast.error('Failed to update survey status');
    }
  };

  const deleteSurveyLocal = async (surveyId: string) => {
    if (!confirm('Are you sure you want to delete this survey? This action cannot be undone.')) {
      return;
    }

    try {
      await deleteFromStorage(surveyId);
      setSurveys(prev => prev.filter(survey => survey.id !== surveyId));
      toast.success('Survey deleted successfully');
    } catch (error) {
      console.error('Error deleting survey:', error);
      toast.error('Failed to delete survey');
    }
  };

  // Calculate summary stats
  const totalSurveys = surveys.length;
  const liveSurveys = surveys.filter(s => s.status === 'live').length;
  const draftSurveys = surveys.filter(s => s.status === 'draft').length;
  const totalResponses = 0; // This would come from response data

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'live': return 'bg-green-100 text-green-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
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
            <div>
              <h1 className="text-xl">Survey Dashboard</h1>
              <p className="text-sm text-muted-foreground">
                Welcome back, {user?.name || user?.email}! Ready to create something amazing?
              </p>
            </div>
            
            <div className="flex items-center gap-4">
              <Button onClick={createNewSurveyLocal} disabled={isCreating} className="group">
                <Plus className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform duration-150 ease-out" />
                {isCreating ? 'Creating...' : 'Create New Survey'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="animate-list-item hover:scale-105 transition-transform duration-150 ease-out" style={{ animationDelay: '0ms' }}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">Total Surveys</CardTitle>
              <FileText className="w-4 h-4 text-primary transition-transform duration-150 ease-out group-hover:scale-110" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{totalSurveys}</div>
            </CardContent>
          </Card>
          
          <Card className="animate-list-item hover:scale-105 transition-transform duration-150 ease-out" style={{ animationDelay: '50ms' }}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">Live Surveys</CardTitle>
              <Activity className="w-4 h-4 text-primary transition-transform duration-150 ease-out group-hover:scale-110" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{liveSurveys}</div>
            </CardContent>
          </Card>
          
          <Card className="animate-list-item hover:scale-105 transition-transform duration-150 ease-out" style={{ animationDelay: '100ms' }}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">Draft Surveys</CardTitle>
              <EditIcon className="w-4 h-4 text-primary transition-transform duration-150 ease-out group-hover:scale-110" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{draftSurveys}</div>
            </CardContent>
          </Card>
          
          <Card className="animate-list-item hover:scale-105 transition-transform duration-150 ease-out" style={{ animationDelay: '150ms' }}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm">Total Responses</CardTitle>
              <Users className="w-4 h-4 text-primary transition-transform duration-150 ease-out group-hover:scale-110" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl">{totalResponses}</div>
            </CardContent>
          </Card>
        </div>

        {/* Surveys Table */}
        <Card>
          <CardHeader>
            <CardTitle>Your Surveys</CardTitle>
          </CardHeader>
          <CardContent>
            {surveys.length === 0 ? (
              <div className="text-center py-12">
                {/* Illustration */}
                <div className="mx-auto w-48 h-48 mb-6 flex items-center justify-center">
                  <svg 
                    viewBox="0 0 400 300" 
                    className="w-full h-full text-muted-foreground/30"
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="1.5"
                  >
                    {/* Clipboard */}
                    <rect x="120" y="60" width="160" height="200" rx="8" fill="none" stroke="currentColor" />
                    <rect x="130" y="30" width="140" height="25" rx="4" fill="currentColor" fillOpacity="0.1" />
                    <rect x="170" y="35" width="60" height="15" rx="2" fill="currentColor" fillOpacity="0.2" />
                    
                    {/* Checklist items */}
                    <circle cx="150" cy="110" r="4" fill="currentColor" fillOpacity="0.3" />
                    <line x1="165" y1="110" x2="240" y2="110" strokeLinecap="round" />
                    
                    <circle cx="150" cy="140" r="4" fill="currentColor" fillOpacity="0.3" />
                    <line x1="165" y1="140" x2="220" y2="140" strokeLinecap="round" />
                    
                    <circle cx="150" cy="170" r="4" fill="currentColor" fillOpacity="0.3" />
                    <line x1="165" y1="170" x2="250" y2="170" strokeLinecap="round" />
                    
                    <circle cx="150" cy="200" r="4" fill="currentColor" fillOpacity="0.3" />
                    <line x1="165" y1="200" x2="210" y2="200" strokeLinecap="round" />
                    
                    {/* Character */}
                    <circle cx="320" cy="120" r="20" fill="none" stroke="currentColor" />
                    <circle cx="315" cy="115" r="2" fill="currentColor" />
                    <circle cx="325" cy="115" r="2" fill="currentColor" />
                    <path d="M 315 125 Q 320 130 325 125" fill="none" stroke="currentColor" strokeLinecap="round" />
                    
                    {/* Character body */}
                    <line x1="320" y1="140" x2="320" y2="200" strokeLinecap="round" />
                    <line x1="320" y1="160" x2="300" y2="180" strokeLinecap="round" />
                    <line x1="320" y1="160" x2="340" y2="180" strokeLinecap="round" />
                    <line x1="320" y1="200" x2="305" y2="230" strokeLinecap="round" />
                    <line x1="320" y1="200" x2="335" y2="230" strokeLinecap="round" />
                    
                    {/* Sparkles */}
                    <g opacity="0.4">
                      <path d="M 80 100 L 82 108 L 90 110 L 82 112 L 80 120 L 78 112 L 70 110 L 78 108 Z" fill="currentColor" />
                      <path d="M 360 160 L 361 165 L 366 166 L 361 167 L 360 172 L 359 167 L 354 166 L 359 165 Z" fill="currentColor" />
                      <path d="M 100 220 L 101 224 L 105 225 L 101 226 L 100 230 L 99 226 L 95 225 L 99 224 Z" fill="currentColor" />
                    </g>
                  </svg>
                </div>
                
                {/* Improved messaging */}
                <div className="space-y-2 mb-6">
                  <h3 className="text-lg text-foreground">Your dashboard is ready!</h3>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    Create your first survey to see the magic happen. Our AI will help you build engaging questions in seconds.
                  </p>
                </div>
                
                <Button onClick={createNewSurveyLocal} className="mt-4" disabled={isCreating}>
                  <Plus className="w-4 h-4 mr-2" />
                  {isCreating ? 'Creating...' : 'Create Your First Survey'}
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Survey Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Questions</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {surveys.map((survey, index) => (
                    <TableRow 
                      key={survey.id} 
                      className="hover:bg-muted/30 transition-colors cursor-pointer group animate-list-item" 
                      style={{ animationDelay: `${index * 50}ms` }}
                      onClick={() => onNavigate({ type: 'edit', surveyId: survey.id })} 
                      title="Click to edit survey"
                    >
                      <TableCell className="group-hover:text-primary transition-colors">
                        <div className="flex items-center gap-2">
                          {survey.title}
                          <MousePointer2 className="w-3 h-3 opacity-0 group-hover:opacity-50 transition-all duration-150 ease-out group-hover:scale-110" />
                        </div>
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="group hover:bg-muted/50 transition-colors cursor-pointer" title="Click to change status">
                              <Badge className={`${getStatusColor(survey.status)} group-hover:shadow-sm transition-all`}>
                                {survey.status}
                              </Badge>
                              <ChevronDown className="w-3 h-3 ml-1 opacity-50 group-hover:opacity-100 transition-all duration-150 ease-out group-hover:scale-110" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => updateSurveyStatus(survey.id, 'draft')}>
                              Draft
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => updateSurveyStatus(survey.id, 'live')}>
                              Live
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => updateSurveyStatus(survey.id, 'paused')}>
                              Paused
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => updateSurveyStatus(survey.id, 'completed')}>
                              Completed
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                      <TableCell>{survey.questions?.length || 0}</TableCell>
                      <TableCell>{new Date(survey.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>{new Date(survey.updatedAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="hover:bg-muted/50 transition-colors group" title="More actions">
                              <MoreHorizontal className="w-4 h-4 group-hover:scale-110 transition-transform duration-150 ease-out" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem 
                              onClick={() => onNavigate({ type: 'edit', surveyId: survey.id })}
                            >
                              <Edit className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform duration-150 ease-out" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => onNavigate({ type: 'analytics', surveyId: survey.id })}
                            >
                              <BarChart3 className="w-4 h-4 mr-2" />
                              Analytics
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => deleteSurveyLocal(survey.id)}
                              className="text-destructive"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}