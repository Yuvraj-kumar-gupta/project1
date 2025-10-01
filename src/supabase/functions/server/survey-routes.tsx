import { Hono } from "npm:hono";
import * as kv from "./kv_store.tsx";
import { MOCK_USER_ID } from "./utils.tsx";

export const surveyRoutes = new Hono();

// Create or update survey
surveyRoutes.post("/", async (c) => {
  try {
    const surveyData = await c.req.json();
    const surveyId = surveyData.id || crypto.randomUUID();
    
    const survey = {
      id: surveyId,
      title: surveyData.title || "Untitled Survey",
      status: surveyData.status || "draft",
      userId: surveyData.userId || MOCK_USER_ID,
      createdAt: surveyData.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      questions: surveyData.questions || [],
      logicRules: surveyData.logicRules || []
    };

    await kv.set(`survey:${surveyId}`, survey);
    await kv.set(`user_surveys:${survey.userId}:${surveyId}`, surveyId);

    return c.json({ survey });
  } catch (error) {
    console.log('Create survey error:', error);
    return c.json({ error: 'Failed to create survey' }, 500);
  }
});

// Get all surveys
surveyRoutes.get("/", async (c) => {
  try {
    const userSurveyEntries = await kv.getByPrefix(`user_surveys:${MOCK_USER_ID}:`);
    const surveys = [];
    
    for (const entry of userSurveyEntries) {
      const surveyId = entry.value;
      const survey = await kv.get(`survey:${surveyId}`);
      if (survey) {
        surveys.push(survey);
      }
    }

    return c.json({ surveys });
  } catch (error) {
    console.log('Get surveys error:', error);
    return c.json({ error: 'Failed to fetch surveys' }, 500);
  }
});

// Get specific survey
surveyRoutes.get("/:id", async (c) => {
  try {
    const surveyId = c.req.param('id');
    const survey = await kv.get(`survey:${surveyId}`);
    
    if (!survey) {
      return c.json({ error: 'Survey not found' }, 404);
    }

    return c.json({ survey });
  } catch (error) {
    console.log('Get survey error:', error);
    return c.json({ error: 'Failed to fetch survey' }, 500);
  }
});

// Update survey
surveyRoutes.put("/:id", async (c) => {
  try {
    const surveyId = c.req.param('id');
    const updateData = await c.req.json();
    
    const existingSurvey = await kv.get(`survey:${surveyId}`);
    if (!existingSurvey) {
      return c.json({ error: 'Survey not found' }, 404);
    }

    const updatedSurvey = {
      ...existingSurvey,
      ...updateData,
      updatedAt: new Date().toISOString()
    };

    await kv.set(`survey:${surveyId}`, updatedSurvey);

    return c.json({ survey: updatedSurvey });
  } catch (error) {
    console.log('Update survey error:', error);
    return c.json({ error: 'Failed to update survey' }, 500);
  }
});

// Delete survey
surveyRoutes.delete("/:id", async (c) => {
  try {
    const surveyId = c.req.param('id');
    const survey = await kv.get(`survey:${surveyId}`);
    
    if (!survey) {
      return c.json({ error: 'Survey not found' }, 404);
    }

    await kv.del(`survey:${surveyId}`);
    await kv.del(`user_surveys:${survey.userId}:${surveyId}`);

    return c.json({ message: 'Survey deleted successfully' });
  } catch (error) {
    console.log('Delete survey error:', error);
    return c.json({ error: 'Failed to delete survey' }, 500);
  }
});