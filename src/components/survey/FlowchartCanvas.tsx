import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Move, Calendar, Upload, Star, FileText, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { useSurvey, Question, LogicRule } from './SurveyContext';

interface QuestionCard {
  id: string;
  question: Question;
  position: { x: number; y: number };
}

interface FlowchartCanvasProps {
  className?: string;
}

export function FlowchartCanvas({ className = '' }: FlowchartCanvasProps) {
  const { currentSurvey } = useSurvey();
  const [questionCards, setQuestionCards] = useState<QuestionCard[]>([]);
  const [draggedCard, setDraggedCard] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Zoom controls - defined first before useEffects that reference them
  const handleZoomIn = useCallback(() => {
    setZoom(prev => Math.min(prev + 0.2, 2));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom(prev => Math.max(prev - 0.2, 0.5));
  }, []);

  const handleResetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  // Initialize question cards with default positions
  useEffect(() => {
    if (currentSurvey?.questions) {
      const cards = currentSurvey.questions.map((question, index) => ({
        id: question.id,
        question,
        position: {
          x: 100 + (index % 3) * 350,
          y: 100 + Math.floor(index / 3) * 280
        }
      }));
      setQuestionCards(cards);
    }
  }, [currentSurvey?.questions]);

  // Keyboard shortcuts for zoom
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === '+' || e.key === '=') {
          e.preventDefault();
          handleZoomIn();
        } else if (e.key === '-') {
          e.preventDefault();
          handleZoomOut();
        } else if (e.key === '0') {
          e.preventDefault();
          setZoom(1);
          setPan({ x: 0, y: 0 });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleZoomIn, handleZoomOut]);

  // Mouse wheel zoom
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        if (e.deltaY < 0) {
          handleZoomIn();
        } else {
          handleZoomOut();
        }
      }
    };

    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('wheel', handleWheel, { passive: false });
      return () => canvas.removeEventListener('wheel', handleWheel);
    }
  }, [handleZoomIn, handleZoomOut]);

  // Panning functionality
  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.target === canvasRef.current || (e.target as Element).closest('.canvas-background')) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      });
    } else if (draggedCard) {
      handleCardDrag(e);
    }
  };

  const handleCanvasMouseUp = () => {
    setIsPanning(false);
    setDraggedCard(null);
    setDragOffset({ x: 0, y: 0 });
  };

  // Card dragging functionality
  const handleCardMouseDown = (e: React.MouseEvent, cardId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const card = questionCards.find(c => c.id === cardId);
    if (!card) return;

    const rect = e.currentTarget.getBoundingClientRect();
    setDragOffset({
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom
    });
    setDraggedCard(cardId);
  };

  const handleCardDrag = (e: React.MouseEvent) => {
    if (!draggedCard || !canvasRef.current) return;

    const canvasRect = canvasRef.current.getBoundingClientRect();
    const newX = (e.clientX - canvasRect.left - pan.x) / zoom - dragOffset.x;
    const newY = (e.clientY - canvasRect.top - pan.y) / zoom - dragOffset.y;

    setQuestionCards(prev => 
      prev.map(card => 
        card.id === draggedCard 
          ? { 
              ...card, 
              position: { 
                x: Math.max(20, Math.min(newX, 2000)), 
                y: Math.max(20, Math.min(newY, 1500)) 
              } 
            }
          : card
      )
    );
  };

  const getCardPosition = (questionId: string) => {
    const card = questionCards.find(c => c.id === questionId);
    return card ? card.position : { x: 0, y: 0 };
  };

  const renderLogicWires = () => {
    if (!currentSurvey?.logicRules || !canvasRef.current) return null;

    return currentSurvey.logicRules.map((rule) => {
      const sourcePos = getCardPosition(rule.sourceQuestionId);
      const targetPos = rule.targetQuestionId ? getCardPosition(rule.targetQuestionId) : null;

      if (!targetPos) return null;

      // Calculate more precise connection points
      const sourceQuestion = currentSurvey.questions.find(q => q.id === rule.sourceQuestionId);
      let startY = sourcePos.y + 120; // Default middle position

      // Adjust start position based on question type and specific option
      if (sourceQuestion?.type === 'mcq' && rule.condition.optionId) {
        const optionIndex = sourceQuestion.options?.findIndex(o => o.id === rule.condition.optionId) || 0;
        startY = sourcePos.y + 120 + (optionIndex * 44); // Approximate option spacing
      } else {
        startY = sourcePos.y + 160; // Position for single-port questions
      }

      const startX = sourcePos.x + 288; // Right edge of source card
      const endX = targetPos.x + 144;   // Center of target card
      const endY = targetPos.y + 20;    // Top of target card

      // Create smooth curved path
      const deltaX = endX - startX;
      const deltaY = endY - startY;
      const controlOffset = Math.max(Math.abs(deltaX) * 0.3, 50);
      
      const controlX1 = startX + controlOffset;
      const controlY1 = startY;
      const controlX2 = endX - controlOffset;
      const controlY2 = endY;

      const conditionText = getConditionText(rule, sourceQuestion);

      return (
        <g key={rule.id}>
          <path
            d={`M ${startX} ${startY} C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${endX} ${endY}`}
            stroke="#3b82f6"
            strokeWidth={2.5 / zoom}
            fill="none"
            markerEnd="url(#arrowhead)"
            className="drop-shadow-sm"
          />
          <foreignObject 
            x={startX + deltaX * 0.5 - 65} 
            y={startY + deltaY * 0.5 - 12} 
            width="130" 
            height="24"
          >
            <div className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-md text-center truncate border border-blue-200 shadow-sm font-medium">
              {conditionText}
            </div>
          </foreignObject>
        </g>
      );
    });
  };

  const getConditionText = (rule: LogicRule, sourceQuestion?: Question) => {
    if (!sourceQuestion) return 'Unknown';

    if (sourceQuestion.type === 'mcq' && rule.condition.optionId) {
      const option = sourceQuestion.options?.find(o => o.id === rule.condition.optionId);
      return option ? `"${option.label}"` : 'Unknown option';
    }

    if (sourceQuestion.type === 'rating') {
      return `Rating ${rule.condition.operator} ${rule.condition.value}`;
    }

    return 'On submit';
  };

  const renderMCQCard = (card: QuestionCard) => (
    <div className="space-y-2">
      {card.question.options?.slice(0, 4).map((option, index) => (
        <div key={option.id} className="flex items-center justify-between p-2 bg-gray-50 rounded hover:bg-gray-100 transition-colors">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 border-2 border-gray-400 rounded-full flex-shrink-0"></div>
            <span className="text-sm truncate max-w-[180px]">{option.label}</span>
          </div>
          {/* Connection port */}
          <div className="w-3 h-3 bg-blue-500 rounded-full cursor-pointer hover:bg-blue-600 transition-colors flex-shrink-0 shadow-sm"></div>
        </div>
      )) || []}
      {(card.question.options?.length || 0) > 4 && (
        <div className="text-xs text-gray-500 text-center py-1">
          +{(card.question.options?.length || 0) - 4} more options
        </div>
      )}
    </div>
  );

  const renderTextCard = (card: QuestionCard) => (
    <div className="space-y-3">
      <div className="flex items-center gap-2 p-3 bg-gray-50 rounded border-2 border-dashed">
        <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
        <span className="text-sm text-gray-600">[User text input]</span>
      </div>
      <div className="flex items-center justify-between p-2 bg-blue-50 rounded hover:bg-blue-100 transition-colors">
        <span className="text-sm text-blue-700 font-medium">On Submit</span>
        <div className="w-3 h-3 bg-blue-500 rounded-full cursor-pointer hover:bg-blue-600 transition-colors shadow-sm"></div>
      </div>
    </div>
  );

  const renderCalendarCard = (card: QuestionCard) => (
    <div className="space-y-3">
      <div className="flex items-center gap-2 p-3 bg-gray-50 rounded border-2 border-dashed">
        <Calendar className="w-4 h-4 text-gray-500 flex-shrink-0" />
        <span className="text-sm text-gray-600">[Date selection]</span>
      </div>
      <div className="flex items-center justify-between p-2 bg-blue-50 rounded hover:bg-blue-100 transition-colors">
        <span className="text-sm text-blue-700 font-medium">After Date Selected</span>
        <div className="w-3 h-3 bg-blue-500 rounded-full cursor-pointer hover:bg-blue-600 transition-colors shadow-sm"></div>
      </div>
    </div>
  );

  const renderRatingCard = (card: QuestionCard) => (
    <div className="space-y-3">
      <div className="flex items-center gap-2 p-3 bg-gray-50 rounded border-2 border-dashed">
        <Star className="w-4 h-4 text-gray-500 flex-shrink-0" />
        <span className="text-sm text-gray-600">[User rating]</span>
      </div>
      <div className="flex items-center justify-between p-2 bg-blue-50 rounded hover:bg-blue-100 transition-colors">
        <span className="text-sm text-blue-700 font-medium">After Rating</span>
        <div className="w-3 h-3 bg-blue-500 rounded-full cursor-pointer hover:bg-blue-600 transition-colors shadow-sm"></div>
      </div>
    </div>
  );

  const renderUploadCard = (card: QuestionCard) => (
    <div className="space-y-3">
      <div className="flex items-center gap-2 p-3 bg-gray-50 rounded border-2 border-dashed">
        <Upload className="w-4 h-4 text-gray-500 flex-shrink-0" />
        <span className="text-sm text-gray-600">[File upload]</span>
      </div>
      <div className="flex items-center justify-between p-2 bg-blue-50 rounded hover:bg-blue-100 transition-colors">
        <span className="text-sm text-blue-700 font-medium">After Upload</span>
        <div className="w-3 h-3 bg-blue-500 rounded-full cursor-pointer hover:bg-blue-600 transition-colors shadow-sm"></div>
      </div>
    </div>
  );

  const renderQuestionContent = (card: QuestionCard) => {
    switch (card.question.type) {
      case 'mcq':
        return renderMCQCard(card);
      case 'text':
        return renderTextCard(card);
      case 'calendar':
        return renderCalendarCard(card);
      case 'rating':
        return renderRatingCard(card);
      case 'upload':
        return renderUploadCard(card);
      default:
        return renderTextCard(card);
    }
  };

  if (!currentSurvey?.questions?.length) {
    return (
      <div className={`flex items-center justify-center h-full text-muted-foreground ${className}`}>
        <div className="text-center space-y-4">
          <div className="text-6xl opacity-20">🔗</div>
          <div>
            <p className="mb-2 text-lg font-medium">No questions to display</p>
            <p className="text-sm">Add questions in the Questions tab to see the logic flow</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className={`relative w-full h-full bg-gray-50 rounded-lg overflow-hidden select-none ${className}`}
      style={{ cursor: isPanning ? 'grabbing' : 'grab' }}
    >
      {/* Zoom Controls */}
      <div className="absolute top-4 right-4 z-50 flex flex-col gap-2">
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleZoomOut}
            className="h-8 w-8 p-0 bg-white shadow-md hover:shadow-lg"
            title="Zoom Out (Ctrl + -)"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <div className="flex items-center justify-center bg-white border rounded px-2 h-8 text-sm font-medium shadow-md min-w-[3rem]">
            {Math.round(zoom * 100)}%
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={handleZoomIn}
            className="h-8 w-8 p-0 bg-white shadow-md hover:shadow-lg"
            title="Zoom In (Ctrl + +)"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={handleResetView}
          className="h-8 px-3 bg-white shadow-md hover:shadow-lg text-xs"
          title="Reset View (Ctrl + 0)"
        >
          <RotateCcw className="h-3 w-3 mr-1" />
          Reset
        </Button>
      </div>

      {/* Instructions Overlay */}
      {questionCards.length > 0 && questionCards.length <= 2 && (
        <div className="absolute bottom-4 left-4 z-50 bg-white border rounded-lg p-4 shadow-lg max-w-sm">
          <h4 className="font-medium text-sm mb-2">💡 Navigation Tips</h4>
          <ul className="text-xs text-muted-foreground space-y-1">
            <li>• Drag cards to organize your flow</li>
            <li>• Pan canvas by dragging the background</li>
            <li>• Use Ctrl + scroll to zoom</li>
            <li>• Create logic rules in the left panel</li>
          </ul>
        </div>
      )}

      {/* Canvas Container */}
      <div
        ref={canvasRef}
        className="w-full h-full canvas-background"
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        onMouseLeave={handleCanvasMouseUp}
        style={{ 
          cursor: isPanning ? 'grabbing' : draggedCard ? 'grabbing' : 'grab'
        }}
      >
        {/* Transformed Content */}
        <div
          className="relative"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            width: '2500px',
            height: '2000px'
          }}
        >
          {/* Grid background */}
          <div 
            className="absolute inset-0 opacity-30 pointer-events-none"
            style={{
              backgroundImage: `
                linear-gradient(rgba(156, 163, 175, 0.4) 1px, transparent 1px),
                linear-gradient(90deg, rgba(156, 163, 175, 0.4) 1px, transparent 1px)
              `,
              backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
              backgroundPosition: `${pan.x % (20 * zoom)}px ${pan.y % (20 * zoom)}px`
            }}
          />

          {/* SVG for logic wires */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            <defs>
              <marker
                id="arrowhead"
                markerWidth="10"
                markerHeight="7"
                refX="10"
                refY="3.5"
                orient="auto"
                markerUnits="strokeWidth"
              >
                <polygon
                  points="0 0, 10 3.5, 0 7"
                  fill="#3b82f6"
                />
              </marker>
            </defs>
            {renderLogicWires()}
          </svg>
          
          {/* Question cards */}
          {questionCards.map((card) => (
            <Card
              key={card.id}
              className={`absolute w-72 cursor-move transition-all hover:shadow-lg border-2 ${
                draggedCard === card.id 
                  ? 'shadow-xl scale-105 z-50 border-blue-500' 
                  : 'z-10 border-gray-200 hover:border-gray-300'
              }`}
              style={{
                left: card.position.x,
                top: card.position.y,
              }}
              onMouseDown={(e) => handleCardMouseDown(e, card.id)}
            >
              <CardHeader className="pb-3">
                {/* Universal Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs px-2 py-1">
                      {card.question.type.toUpperCase()}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      @{card.question.internalId || `q${questionCards.findIndex(c => c.id === card.id) + 1}`}
                    </span>
                  </div>
                  <Move className="w-4 h-4 text-muted-foreground" />
                </div>
                
                {/* Question text */}
                <div className="pt-2">
                  <p className="text-sm font-medium leading-tight">
                    {card.question.text}
                  </p>
                </div>
              </CardHeader>
              
              <CardContent className="pt-0">
                {renderQuestionContent(card)}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}