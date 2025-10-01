import { Hono } from "npm:hono";
import { GoogleGenerativeAI } from "npm:@google/generative-ai";

export const aiRoutes = new Hono();

// Utility: Improved prompt construction
const buildEnhancedPrompt = ({
  description,
  numQuestions,
  audience,
  tone,
  domain,
  keywords,
  types,
  additionalInfo,
}: any) => `
You are an elite survey design consultant with 15+ years of experience creating breakthrough questionnaires.

**MISSION:** Create ${numQuestions} sophisticated survey questions that gather deep insights about "${description}" for ${audience || 'diverse respondents'}.

**CONTEXT ANALYSIS:**
1. Discover the core intent and insight goals behind the survey topic.
2. Consider the audience’s psychology and domain-specific language.
3. Embody the required tone strictly via phrasing (not literal word insertion).

**FORBIDDEN:**
❌ Direct keyword/copy-paste insertion (Don't use "${keywords}" literally)
❌ Generic templates or rating-style questions
❌ Leading or assumptive questions

**REQUIRED:**
✅ Analyze underlying patterns and intent before framing questions
✅ Focus on behavioral, decision-making, and emotional evidence
✅ Tone must sound natural and authentic (${tone}), not mechanical or forced

**EXAMPLE TRANSFORMATION:**
Instead of "How satisfied are you with food quality?", create:
"Which specific aspect of your dining experience this week made you feel most valued as a guest?"

**OUTPUT FORMAT:** Return ONLY valid JSON:
{
  "questions": [
    {
      "id": "unique-id",
      "internalId": "@q1", 
      "order": 1,
      "text": "Carefully crafted question text.",
      "type": "mcq|rating|text|upload|calendar",
      "options": [{ "id": "opt1", "label": "Option 1" }],
      "settings": { "required": true }
    }
  ]
}
Generate ${numQuestions} unique questions now.
`;

// Route
aiRoutes.post("/generate-questions", async (c) => {
  try {
    const {
      description, numQuestions, audience, tone, types, domain, keywords, additionalInfo, aiModel
    } = await c.req.json();

    let aiResponse: string | undefined;

    if (aiModel && aiModel !== "mock") {
      const prompt = buildEnhancedPrompt({
        description, numQuestions, audience, tone, domain, keywords, types, additionalInfo,
      });

      if (aiModel === "google/gemini-1.5-flash") {
        const genAI = new GoogleGenerativeAI(Deno.env.get('GOOGLE_AI_API_KEY')!);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
        const result = await model.generateContent(prompt);
        aiResponse = await result.response.text();
      } else if (aiModel === "mistralai/mistral-7b-instruct") {
        const response = await fetch("https://api.mistral.ai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${Deno.env.get('MISTRAL_API_KEY')}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "mistral-7b-instruct-v0.3",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.7,
            max_tokens: 4000,
          }),
        });
        if (!response.ok) {
          console.log(`Mistral API error: ${response.status} - ${response.statusText}`);
          if (response.status === 402) {
            console.log('Mistral API: Insufficient credits, falling back to mock generation');
          }
          throw new Error(`Mistral API error: ${response.status}`);
        }
        const data = await response.json();
        aiResponse = data.choices[0].message.content;
      } else {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${Deno.env.get('OPENROUTER_API_KEY')}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: aiModel,
            messages: [{ role: "user", content: prompt }],
            temperature: 0.7,
            max_tokens: 4000,
          }),
        });
        if (!response.ok) {
          console.log(`OpenRouter API error: ${response.status} - ${response.statusText}`);
          if (response.status === 402) {
            console.log('OpenRouter API: Insufficient credits, falling back to mock generation');
          }
          throw new Error(`OpenRouter API error: ${response.status}`);
        }
        const data = await response.json();
        aiResponse = data.choices[0].message.content;
      }

      try {
        const parsed = JSON.parse(aiResponse);
        if (parsed?.questions && Array.isArray(parsed.questions)) {
          const processedQuestions = parsed.questions.map((q: any, idx: number) => ({
            ...q,
            id: q.id || crypto.randomUUID(),
            internalId: q.internalId || `@q${idx + 1}`,
            order: idx + 1,
            settings: {
              required: true,
              ...(q.settings || {}),
            },
          }));
          return c.json({ questions: processedQuestions });
        }
      } catch {
        // fallthrough to mock below
      }
    }

    // --- ENHANCED MOCK GENERATION FALLBACK ---
    const generateContextualQuestion = (
      type: string, index: number
    ) => {
      // Create intelligent questions based on context analysis
      const questionTemplates = {
        mcq: [
          `When thinking about ${description}, which specific moment stands out as most significant to you?`,
          `If you were describing your experience with ${description} to a colleague, what would be the first thing you'd mention?`,
          `What single factor most influenced your decision regarding ${description}?`,
          `Among all aspects of ${description}, which one had the greatest impact on your overall experience?`,
          `When you think about ${description}, what comes to mind first?`
        ],
        rating: [
          `Considering your recent experience with ${description}, how would you rate its effectiveness?`,
          `Based on your expectations, how well did ${description} perform for you?`,
          `Looking at the overall value of ${description}, how satisfied are you?`,
          `Thinking about ${description} compared to alternatives, how would you rate it?`,
          `From your perspective, how successful was ${description} in meeting your needs?`
        ],
        text: [
          `Can you share a specific example of how ${description} impacted your experience?`,
          `What would you change about ${description} if you had the opportunity?`,
          `Describe a moment when ${description} either exceeded or fell short of your expectations.`,
          `What advice would you give to others considering ${description}?`,
          `Tell us about the most memorable aspect of your experience with ${description}.`
        ],
        upload: [
          `Please share any materials that illustrate your experience with ${description}.`,
          `Upload any documentation that supports your feedback about ${description}.`,
          `Share visual examples that relate to your ${description} experience.`,
          `Provide any files that help explain your perspective on ${description}.`,
          `Upload materials that demonstrate the impact of ${description}.`
        ],
        calendar: [
          `When did your experience with ${description} first begin?`,
          `What date would work best for follow-up regarding ${description}?`,
          `When would you like to schedule further discussion about ${description}?`,
          `Select the timeframe that best represents your ${description} experience.`,
          `Choose when you'd prefer to revisit ${description}.`
        ]
      };

      const templates = questionTemplates[type as keyof typeof questionTemplates] || questionTemplates.text;
      const questionText = templates[index % templates.length];
      
      // Generate contextual options for MCQ
      const options = type === "mcq"
        ? [
            { id: "opt1", label: "The personal attention and care I received" },
            { id: "opt2", label: "How well it solved my specific problem" },
            { id: "opt3", label: "The overall quality and reliability" },
            { id: "opt4", label: "How it compared to my previous experiences" },
            { id: "opt5", label: "The convenience and ease of use" }
          ]
        : undefined;

      // Settings by type (simplified)
      const settings: any = { required: true };
      if (type === "rating") {
        Object.assign(settings, {
          scale: 5,
          style: "stars",
          lowerLabel: "Poor",
          higherLabel: "Excellent"
        });
      }
      if (type === "text") {
        Object.assign(settings, {
          placeholder: "Share details relevant to your recent experience",
          charLimit: 500,
          inputType: "short-text"
        });
      }
      if (type === "upload") {
        Object.assign(settings, {
          maxFiles: 3,
          allowedFileTypes: ["images", "documents"]
        });
      }
      if (type === "calendar") {
        Object.assign(settings, {
          dateRange: false
        });
      }
      return {
        id: crypto.randomUUID(),
        internalId: `@q${index + 1}`,
        order: index + 1,
        text: questionText,
        type,
        options,
        settings
      };
    };

    const questions = [];
    for (let i = 0; i < numQuestions; i++) {
      const questionType = types?.[i % types.length] || "text";
      questions.push(generateContextualQuestion(questionType, i));
    }
    return c.json({ questions });

  } catch (error) {
    console.error("Survey Question Generation error:", error);
    
    // If there's an API-related error, provide more context
    if (error instanceof Error && error.message.includes('OpenRouter API error: 402')) {
      return c.json({ 
        error: "AI service temporarily unavailable due to billing. Using fallback generation.",
        fallback: true 
      }, 200);
    }
    
    return c.json({ error: "Failed to generate questions" }, 500);
  }
});

// Generate question variants using AI
aiRoutes.post("/generate-variants", async (c) => {
  try {
    const { originalQuestion, questionType, context, tone, aiModel } = await c.req.json();
    
    // If AI model is provided, use either Gemini or OpenRouter API
    if (aiModel && aiModel !== 'mock') {
      try {
        const prompt = `You are a master survey linguist and question optimization specialist. Create 5 sophisticated variations of this survey question that maintain identical research intent while offering completely different approaches.

**ORIGINAL QUESTION TO TRANSFORM:**
"${originalQuestion}"

**CONTEXT:**
- Question Type: ${questionType}
- Survey Purpose: ${context?.description || 'General feedback collection'}
- Target Audience: ${context?.audience || 'General respondents'}
- Domain/Industry: ${context?.domain || 'General'}
- Required Tone: ${tone || 'Professional'}

**TRANSFORMATION REQUIREMENTS:**
🎯 Each variation must gather the exact same information as the original question
🚫 Don't simply swap synonyms or use templates
✅ Use completely different psychological approaches and structures

**VARIATION STRATEGIES:**
1. Cognitive Reframing: Transform the mental model
2. Temporal Repositioning: Shift time focus 
3. Perspective Transformation: Change viewpoint
4. Emotional Resonance Shift: Alter emotional engagement
5. Contextual Anchoring: Ground in specific scenarios

**OUTPUT FORMAT:** Return ONLY this JSON structure:
{
  "variants": [
    "First variation with completely different cognitive approach?",
    "Second variation using different temporal framing?", 
    "Third variation with alternative perspective?",
    "Fourth variation employing unique positioning?",
    "Fifth variation with innovative structural approach?"
  ]
}

Create 5 masterfully crafted variations now.`;

        let aiResponse: string | undefined;

        if (aiModel === "google/gemini-1.5-flash") {
          const genAI = new GoogleGenerativeAI(Deno.env.get('GOOGLE_AI_API_KEY')!);
          const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
          const result = await model.generateContent(prompt);
          aiResponse = await result.response.text();
        } else if (aiModel === "mistralai/mistral-7b-instruct") {
          const response = await fetch("https://api.mistral.ai/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${Deno.env.get('MISTRAL_API_KEY')}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: "mistral-7b-instruct-v0.3",
              messages: [{ role: "user", content: prompt }],
              temperature: 0.7,
              max_tokens: 2000,
            }),
          });
          
          if (!response.ok) {
            console.log(`Mistral API error for variants: ${response.status} - ${response.statusText}`);
            if (response.status === 402) {
              console.log('Mistral API: Insufficient credits for variants, falling back to mock generation');
            }
            throw new Error(`Mistral API error: ${response.status}`);
          }
          const data = await response.json();
          aiResponse = data.choices[0].message.content;
        } else {
          const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${Deno.env.get('OPENROUTER_API_KEY')}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              model: aiModel,
              messages: [{ role: "user", content: prompt }],
              temperature: 0.7,
              max_tokens: 2000,
            }),
          });
          
          if (!response.ok) {
            console.log(`OpenRouter API error for variants: ${response.status} - ${response.statusText}`);
            if (response.status === 402) {
              console.log('OpenRouter API: Insufficient credits for variants, falling back to mock generation');
            }
            throw new Error(`OpenRouter API error: ${response.status}`);
          }
          const data = await response.json();
          aiResponse = data.choices[0].message.content;
        }

        try {
          const parsed = JSON.parse(aiResponse!);
          if (parsed?.variants && Array.isArray(parsed.variants)) {
            return c.json({ variants: parsed.variants });
          }
        } catch {
          // fallthrough to mock below
        }
      } catch (apiError) {
        console.log('AI API failed for variants, falling back to mock generation:', apiError);
      }
    }
    
    // Enhanced variant generation using context
    const generateVariants = (question: string, type: string, ctx: any, tone: string) => {
      const questionStarters = {
        professional: ['Please indicate', 'Could you specify', 'Would you be able to', 'How would you assess'],
        casual: ['What do you think about', 'How do you feel about', 'Tell us about', 'What\'s your take on'],
        friendly: ['We\'d love to know', 'Help us understand', 'Share with us', 'Let us know about'],
        formal: ['Please provide information regarding', 'Kindly indicate your position on', 'Please evaluate', 'Provide your assessment of']
      };

      const variants = [];
      const starters = questionStarters[tone as keyof typeof questionStarters] || questionStarters.professional;
      
      // Generate 5 different variants
      for (let i = 0; i < 5; i++) {
        let variant = question;
        
        if (i === 0) {
          // Reword with different starter
          const starter = starters[i % starters.length];
          variant = `${starter} ${question.toLowerCase().replace(/^[^a-z]*/, '')}`;
        } else if (i === 1) {
          // Add context specificity
          if (ctx?.domain) {
            variant = question.replace(/your experience/i, `your experience in ${ctx.domain}`);
          }
        } else if (i === 2) {
          // Make it more specific to audience
          if (ctx?.audience) {
            variant = `As someone in your position, ${question.toLowerCase()}`;
          }
        } else if (i === 3) {
          // Add urgency or importance based on tone
          if (tone === 'professional') {
            variant = `It's important that we understand: ${question.toLowerCase()}`;
          } else {
            variant = `We really want to know: ${question.toLowerCase()}`;
          }
        } else {
          // Simplify or complicate based on tone
          if (tone === 'casual') {
            variant = question.replace(/Please|Could you|Would you/gi, '').replace(/\?$/, ' - what do you think?');
          } else {
            variant = `We would greatly appreciate your input on: ${question.toLowerCase()}`;
          }
        }
        
        // Ensure proper capitalization
        variant = variant.charAt(0).toUpperCase() + variant.slice(1);
        
        // Ensure it ends with appropriate punctuation
        if (!variant.match(/[.!?]$/)) {
          variant += '?';
        }
        
        variants.push(variant);
      }
      
      return variants.filter(v => v !== question); // Remove duplicates of original
    };

    const variants = generateVariants(originalQuestion, questionType, context, tone);

    return c.json({ variants });
  } catch (error) {
    console.log('AI variant generation error:', error);
    return c.json({ error: 'Failed to generate variants' }, 500);
  }
});

export default aiRoutes;
