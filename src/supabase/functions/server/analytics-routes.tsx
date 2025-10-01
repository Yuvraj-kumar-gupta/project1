import { Hono } from "npm:hono";
import * as kv from "./kv_store.tsx";
import { MOCK_USER_ID } from "./utils.tsx";

export const analyticsRoutes = new Hono();

// Get survey responses for analytics
analyticsRoutes.get("/surveys/:id/responses", async (c) => {
  try {
    const surveyId = c.req.param('id');
    const survey = await kv.get(`survey:${surveyId}`);
    
    if (!survey || survey.userId !== MOCK_USER_ID) {
      return c.json({ error: 'Survey not found' }, 404);
    }

    const responseIds = await kv.getByPrefix(`survey_responses:${surveyId}:`);
    const responses = [];
    
    for (const responseId of responseIds) {
      const response = await kv.get(`response:${responseId}`);
      if (response) {
        responses.push(response);
      }
    }

    return c.json({ responses });
  } catch (error) {
    console.log('Get responses error:', error);
    return c.json({ error: 'Failed to fetch responses' }, 500);
  }
});