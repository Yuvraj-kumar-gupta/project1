import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../ui/card';
import { Button } from '../../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { Badge } from '../../ui/badge';
import { Separator } from '../../ui/separator';
import { Plus, ArrowRight, Trash2, Zap, Edit, AlertTriangle, MousePointer2 } from 'lucide-react';
import { useSurvey, LogicRule } from '../SurveyContext';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../ui/dialog';
import { Alert, AlertDescription } from '../../ui/alert';

interface LogicTabProps {
  surveyId: string;
}

export function LogicTab({ surveyId }: LogicTabProps) {
  const { currentSurvey, addLogicRule, updateLogicRule, deleteLogicRule } = useSurvey();
  const [newRule, setNewRule] = useState<Partial<LogicRule>>({
    sourceQuestionId: '',
    condition: { operator: 'equals', optionId: '' },
    targetQuestionId: '',
    action: 'JUMP_TO',
  });
  const [editingRule, setEditingRule] = useState<LogicRule | null>(null);
  const [editRule, setEditRule] = useState<Partial<LogicRule>>({});
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [validationError, setValidationError] = useState<string>('');

  // Check for duplicate rules
  const isDuplicateRule = (ruleToCheck: Partial<LogicRule>, excludeRuleId?: string) => {
    if (!currentSurvey?.logicRules) return false;
    
    return currentSurvey.logicRules.some(existingRule => {
      if (excludeRuleId && existingRule.id === excludeRuleId) return false;
      
      return (
        existingRule.sourceQuestionId === ruleToCheck.sourceQuestionId &&
        existingRule.action === ruleToCheck.action &&
        existingRule.targetQuestionId === ruleToCheck.targetQuestionId &&
        JSON.stringify(existingRule.condition) === JSON.stringify(ruleToCheck.condition)
      );
    });
  };

  const handleAddRule = () => {
    setValidationError('');
    
    if (!newRule.sourceQuestionId || (!newRule.targetQuestionId && newRule.action !== 'END_SURVEY')) {
      setValidationError('Please fill in all required fields.');
      return;
    }

    if (isDuplicateRule(newRule)) {
      setValidationError('This logic rule already exists. Please create a different rule.');
      return;
    }

    const rule: LogicRule = {
      id: crypto.randomUUID(),
      sourceQuestionId: newRule.sourceQuestionId!,
      condition: newRule.condition!,
      targetQuestionId: newRule.targetQuestionId!,
      action: newRule.action || 'JUMP_TO',
    };

    addLogicRule(rule);
    
    // Reset form
    setNewRule({
      sourceQuestionId: '',
      condition: { operator: 'equals', optionId: '' },
      targetQuestionId: '',
      action: 'JUMP_TO',
    });
    setValidationError('');
  };

  const handleDeleteRule = (ruleId: string) => {
    if (confirm('Are you sure you want to delete this logic rule?')) {
      deleteLogicRule(ruleId);
    }
  };

  const handleEditRule = (rule: LogicRule) => {
    setEditingRule(rule);
    setEditRule({
      sourceQuestionId: rule.sourceQuestionId,
      condition: rule.condition,
      targetQuestionId: rule.targetQuestionId,
      action: rule.action,
    });
    setValidationError('');
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = () => {
    setValidationError('');
    
    if (!editRule.sourceQuestionId || (!editRule.targetQuestionId && editRule.action !== 'END_SURVEY')) {
      setValidationError('Please fill in all required fields.');
      return;
    }

    if (isDuplicateRule(editRule, editingRule?.id)) {
      setValidationError('This logic rule already exists. Please create a different rule.');
      return;
    }

    if (editingRule) {
      const updates = {
        sourceQuestionId: editRule.sourceQuestionId!,
        condition: editRule.condition!,
        targetQuestionId: editRule.targetQuestionId!,
        action: editRule.action || 'JUMP_TO',
      };

      updateLogicRule(editingRule.id, updates);
      setIsEditDialogOpen(false);
      setEditingRule(null);
      setEditRule({});
      setValidationError('');
    }
  };

  const handleCancelEdit = () => {
    setIsEditDialogOpen(false);
    setEditingRule(null);
    setEditRule({});
    setValidationError('');
  };



  const getQuestionLabel = (questionId: string) => {
    const question = currentSurvey?.questions.find(q => q.id === questionId);
    return question ? `Q${question.order}: ${question.text.slice(0, 30)}...` : 'Unknown Question';
  };

  const getOptionLabel = (questionId: string, optionId: string) => {
    const question = currentSurvey?.questions.find(q => q.id === questionId);
    const option = question?.options?.find(o => o.id === optionId);
    return option ? option.label : 'Unknown Option';
  };

  const getConditionText = (rule: LogicRule) => {
    const question = currentSurvey?.questions.find(q => q.id === rule.sourceQuestionId);
    if (!question) return 'Unknown condition';

    if (question.type === 'mcq' && rule.condition.optionId) {
      const optionLabel = getOptionLabel(rule.sourceQuestionId, rule.condition.optionId);
      return `equals "${optionLabel}"`;
    }

    if (question.type === 'rating') {
      return `${rule.condition.operator} ${rule.condition.value}`;
    }

    if (question.type === 'text') {
      return `contains "${rule.condition.value}"`;
    }

    return rule.condition.operator;
  };



  const sourceQuestion = currentSurvey?.questions.find(q => q.id === newRule.sourceQuestionId);

  return (
    <div className="space-y-6">
      {/* Add New Rule */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5" />
            Add Logic Rule
          </CardTitle>
          <CardDescription>
            Create conditional logic to customize the survey flow
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!currentSurvey?.questions?.length ? (
            <div className="text-center py-8 text-muted-foreground">
              <p className="mb-2">No questions available</p>
              <p className="text-sm">Add questions in the Questions tab first to create logic rules</p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium">When respondent answers...</label>
                <Select 
                  value={newRule.sourceQuestionId} 
                  onValueChange={(value) => setNewRule({ ...newRule, sourceQuestionId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a question" />
                  </SelectTrigger>
                  <SelectContent>
                    {currentSurvey.questions.map((question) => (
                      <SelectItem key={question.id} value={question.id}>
                        Q{question.order}: {question.text.length > 50 ? question.text.slice(0, 50) + '...' : question.text}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {sourceQuestion && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">With condition...</label>
                  
                  {sourceQuestion.type === 'mcq' && (
                    <Select 
                      value={newRule.condition?.optionId} 
                      onValueChange={(value) => setNewRule({ 
                        ...newRule, 
                        condition: { ...newRule.condition!, optionId: value }
                      })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select an option" />
                      </SelectTrigger>
                      <SelectContent>
                        {sourceQuestion.options?.map((option) => (
                          <SelectItem key={option.id} value={option.id}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  {sourceQuestion.type === 'rating' && (
                    <div className="flex items-center gap-2">
                      <Select 
                        value={newRule.condition?.operator} 
                        onValueChange={(value) => setNewRule({ 
                          ...newRule, 
                          condition: { ...newRule.condition!, operator: value }
                        })}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="equals">equals</SelectItem>
                          <SelectItem value="greater_than">greater than</SelectItem>
                          <SelectItem value="less_than">less than</SelectItem>
                        </SelectContent>
                      </Select>
                      
                      <Select 
                        value={newRule.condition?.value?.toString()} 
                        onValueChange={(value) => setNewRule({ 
                          ...newRule, 
                          condition: { ...newRule.condition!, value: parseInt(value) }
                        })}
                      >
                        <SelectTrigger className="w-20">
                          <SelectValue placeholder="Value" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: sourceQuestion.settings?.scale || 5 }, (_, i) => (
                            <SelectItem key={i + 1} value={(i + 1).toString()}>
                              {i + 1}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-medium">Then...</label>
                <Select 
                  value={newRule.action} 
                  onValueChange={(value) => setNewRule({ ...newRule, action: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="JUMP_TO">Jump to question</SelectItem>
                    <SelectItem value="SKIP_TO">Skip to question</SelectItem>
                    <SelectItem value="END_SURVEY">End survey</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {newRule.action === 'JUMP_TO' || newRule.action === 'SKIP_TO' ? (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Target question</label>
                  <Select 
                    value={newRule.targetQuestionId} 
                    onValueChange={(value) => setNewRule({ ...newRule, targetQuestionId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select target question" />
                    </SelectTrigger>
                    <SelectContent>
                      {currentSurvey.questions
                        .filter(q => q.id !== newRule.sourceQuestionId)
                        .map((question) => (
                          <SelectItem key={question.id} value={question.id}>
                            Q{question.order}: {question.text.length > 40 ? question.text.slice(0, 40) + '...' : question.text}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              {validationError && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{validationError}</AlertDescription>
                </Alert>
              )}

              <Button 
                onClick={handleAddRule}
                disabled={!newRule.sourceQuestionId || (!newRule.targetQuestionId && newRule.action !== 'END_SURVEY')}
                className="w-full"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Logic Rule
              </Button>
            </>
          )}
        </CardContent>
      </Card>



      {/* Existing Rules */}
      <Card>
        <CardHeader>
          <CardTitle>Active Logic Rules</CardTitle>
          <CardDescription>
            {currentSurvey?.logicRules?.length || 0} rules configured
            {currentSurvey?.logicRules?.length ? ` • Click the edit icon to modify any rule` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!currentSurvey?.logicRules?.length ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-4 opacity-20">🔗</div>
              <p className="text-muted-foreground mb-2">No logic rules yet</p>
              <p className="text-sm text-muted-foreground mb-4">
                Add logic rules to create dynamic survey flows based on respondent answers
              </p>
              <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3 inline-block">
                <p className="font-medium mb-1">💡 Pro tip:</p>
                <p>Start by creating simple rules like "If answer is Yes, skip to question 5"</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {currentSurvey.logicRules.map((rule, index) => (
                <div key={rule.id} className={`p-4 border rounded-lg transition-all cursor-pointer group ${
                  editingRule?.id === rule.id 
                    ? 'border-primary bg-primary/5 shadow-md' 
                    : 'hover:border-gray-300 hover:shadow-sm hover:bg-muted/20'
                }`} onClick={() => !editingRule && handleEditRule(rule)} title={editingRule?.id === rule.id ? "Currently editing" : "Click to edit this rule"}>
                  <div className="flex items-center justify-between mb-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="group-hover:bg-primary/10 transition-colors">Rule #{index + 1}</Badge>
                      {editingRule?.id === rule.id && (
                        <Badge variant="secondary" className="text-xs">Editing</Badge>
                      )}
                      {!editingRule && (
                        <MousePointer2 className="w-3 h-3 opacity-0 group-hover:opacity-50 transition-opacity text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditRule(rule)}
                        className="text-muted-foreground hover:text-primary hover:bg-muted/50 transition-colors group"
                        title="Click to edit this rule"
                        disabled={editingRule?.id === rule.id}
                      >
                        <Edit className="w-4 h-4" />
                        <MousePointer2 className="w-3 h-3 ml-1 opacity-0 group-hover:opacity-50 transition-opacity" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteRule(rule.id)}
                        className="text-destructive hover:text-destructive/80 hover:bg-destructive/10 transition-colors"
                        title="Click to delete this rule"
                        disabled={editingRule?.id === rule.id}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">When:</span>
                      <span className="text-muted-foreground">
                        {getQuestionLabel(rule.sourceQuestionId)}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Condition:</span>
                      <span className="text-muted-foreground">
                        {getConditionText(rule)}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Then:</span>
                      <span className="text-muted-foreground capitalize">
                        {rule.action.replace('_', ' ').toLowerCase()}
                      </span>
                      {rule.targetQuestionId && (
                        <>
                          <ArrowRight className="w-4 h-4 text-muted-foreground" />
                          <span className="text-muted-foreground">
                            {getQuestionLabel(rule.targetQuestionId)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Rule Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Logic Rule</DialogTitle>
            <DialogDescription>
              Modify the conditions and actions for this logic rule
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {currentSurvey?.questions?.length ? (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium">When respondent answers...</label>
                  <Select 
                    value={editRule.sourceQuestionId} 
                    onValueChange={(value) => setEditRule({ ...editRule, sourceQuestionId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a question" />
                    </SelectTrigger>
                    <SelectContent>
                      {currentSurvey.questions.map((question) => (
                        <SelectItem key={question.id} value={question.id}>
                          Q{question.order}: {question.text.length > 50 ? question.text.slice(0, 50) + '...' : question.text}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {editRule.sourceQuestionId && (() => {
                  const sourceQuestion = currentSurvey.questions.find(q => q.id === editRule.sourceQuestionId);
                  return sourceQuestion ? (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">With condition...</label>
                      
                      {sourceQuestion.type === 'mcq' && (
                        <Select 
                          value={editRule.condition?.optionId} 
                          onValueChange={(value) => setEditRule({ 
                            ...editRule, 
                            condition: { ...editRule.condition!, optionId: value }
                          })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select an option" />
                          </SelectTrigger>
                          <SelectContent>
                            {sourceQuestion.options?.map((option) => (
                              <SelectItem key={option.id} value={option.id}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}

                      {sourceQuestion.type === 'rating' && (
                        <div className="flex items-center gap-2">
                          <Select 
                            value={editRule.condition?.operator} 
                            onValueChange={(value) => setEditRule({ 
                              ...editRule, 
                              condition: { ...editRule.condition!, operator: value }
                            })}
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="equals">equals</SelectItem>
                              <SelectItem value="greater_than">greater than</SelectItem>
                              <SelectItem value="less_than">less than</SelectItem>
                            </SelectContent>
                          </Select>
                          
                          <Select 
                            value={editRule.condition?.value?.toString()} 
                            onValueChange={(value) => setEditRule({ 
                              ...editRule, 
                              condition: { ...editRule.condition!, value: parseInt(value) }
                            })}
                          >
                            <SelectTrigger className="w-20">
                              <SelectValue placeholder="Value" />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: sourceQuestion.settings?.scale || 5 }, (_, i) => (
                                <SelectItem key={i + 1} value={(i + 1).toString()}>
                                  {i + 1}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                  ) : null;
                })()}

                <div className="space-y-2">
                  <label className="text-sm font-medium">Then...</label>
                  <Select 
                    value={editRule.action} 
                    onValueChange={(value) => setEditRule({ ...editRule, action: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="JUMP_TO">Jump to question</SelectItem>
                      <SelectItem value="SKIP_TO">Skip to question</SelectItem>
                      <SelectItem value="END_SURVEY">End survey</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {editRule.action === 'JUMP_TO' || editRule.action === 'SKIP_TO' ? (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Target question</label>
                    <Select 
                      value={editRule.targetQuestionId} 
                      onValueChange={(value) => setEditRule({ ...editRule, targetQuestionId: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select target question" />
                      </SelectTrigger>
                      <SelectContent>
                        {currentSurvey.questions
                          .filter(q => q.id !== editRule.sourceQuestionId)
                          .map((question) => (
                            <SelectItem key={question.id} value={question.id}>
                              Q{question.order}: {question.text.length > 40 ? question.text.slice(0, 40) + '...' : question.text}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : null}

                {validationError && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{validationError}</AlertDescription>
                  </Alert>
                )}

                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={handleCancelEdit}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleSaveEdit}
                    disabled={!editRule.sourceQuestionId || (!editRule.targetQuestionId && editRule.action !== 'END_SURVEY')}
                  >
                    Save Changes
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No questions available to edit logic rules</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Logic Tips */}
      <Card>
        <CardHeader>
          <CardTitle>Logic Tips</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>• Use logic rules to show relevant questions based on previous answers</p>
          <p>• Skip unnecessary questions to improve completion rates</p>
          <p>• End the survey early for certain respondent groups</p>
          <p>• Test your logic flow thoroughly before publishing</p>
          <p>• Duplicate rules are automatically prevented to avoid conflicts</p>
        </CardContent>
      </Card>
    </div>
  );
}