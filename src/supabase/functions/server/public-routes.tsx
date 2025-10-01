import { Hono } from "npm:hono";
import * as kv from "./kv_store.tsx";

export const publicRoutes = new Hono();

// Get public survey (for live survey access)
publicRoutes.get("/surveys/:id", async (c) => {
  try {
    const surveyId = c.req.param('id');
    const survey = await kv.get(`survey:${surveyId}`);
    
    if (!survey || survey.status !== 'live') {
      return c.json({ error: 'Survey not found or not live' }, 404);
    }

    // Return public survey data without sensitive information
    const publicSurvey = {
      id: survey.id,
      title: survey.title,
      questions: survey.questions,
      logicRules: survey.logicRules
    };

    return c.json({ survey: publicSurvey });
  } catch (error) {
    console.log('Get public survey error:', error);
    return c.json({ error: 'Failed to fetch survey' }, 500);
  }
});

// Submit response to public survey
publicRoutes.post("/surveys/:id/responses", async (c) => {
  try {
    const surveyId = c.req.param('id');
    const { responses } = await c.req.json();
    
    const survey = await kv.get(`survey:${surveyId}`);
    if (!survey || survey.status !== 'live') {
      return c.json({ error: 'Survey not found or not live' }, 404);
    }

    const submissionId = crypto.randomUUID();
    const responseId = crypto.randomUUID();
    
    const responseData = {
      id: responseId,
      surveyId,
      submissionId,
      responses,
      createdAt: new Date().toISOString()
    };

    await kv.set(`response:${responseId}`, responseData);
    await kv.set(`survey_responses:${surveyId}:${responseId}`, responseId);

    return c.json({ message: 'Response submitted successfully', submissionId });
  } catch (error) {
    console.log('Submit response error:', error);
    return c.json({ error: 'Failed to submit response' }, 500);
  }
});

// Submit response (generic route for data service)
publicRoutes.post("/responses", async (c) => {
  try {
    const responseData = await c.req.json();
    
    const responseId = responseData.id || crypto.randomUUID();
    const finalResponseData = {
      ...responseData,
      id: responseId,
      submittedAt: responseData.submittedAt || new Date().toISOString()
    };

    await kv.set(`response:${responseId}`, finalResponseData);
    await kv.set(`survey_responses:${responseData.surveyId}:${responseId}`, responseId);

    return c.json({ message: 'Response saved successfully', response: finalResponseData });
  } catch (error) {
    console.log('Save response error:', error);
    return c.json({ error: 'Failed to save response' }, 500);
  }
});