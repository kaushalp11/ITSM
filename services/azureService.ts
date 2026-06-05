
import axios from 'axios';
import { getPromptForChart } from "./chartPrompts";
import { toastBus } from "./toastBus";

const summaryCache = new Map<string, string>();

/**
 * Clean and format AI response to remove markdown markers, conversational fluff,
 * and fix encoding artifacts or strange characters.
 */
const cleanAIResponse = (text: string): string => {
  if (!text) return "";
  
  return text
    // Remove the Unicode replacement character explicitly
    .replace(/\uFFFD/g, '')
    // Normalize curly quotes and dashes that often cause encoding issues
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\u2013/g, "-")
    .replace(/\u2014/g, "--")
    // Remove non-printable control characters
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, "")
    // Remove "Sure, here is..." or "Based on the data..." opening fluff
    .replace(/^(Sure|Certainly|Based on|Here is|According to|In summary|Analyzing),?.*?\n/i, '')
    // Remove markdown bold/italic stars
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    // Remove markdown headers
    .replace(/###\s+/g, '')
    .replace(/##\s+/g, '')
    .replace(/#\s+/g, '')
    // Remove markdown code blocks
    .replace(/```[a-z]*\n?/gi, '')
    // Standardize bullet points to a clean standard circle
    .replace(/^[-*•]\s+/gm, '• ')
    // Ensure section headers (Lines followed by colon) are clearly defined
    .replace(/^(.*?):$/gm, '$1')
    .trim();
};

const SYSTEM_PROMPT = `
### ROLE & PERSONA
You are a Lead IT Service Delivery Architect. 
You provide direct, high-impact executive narratives.

### OUTPUT CONSTRAINTS
- NO conversational filler. Start directly with the analysis.
- DO NOT use markdown characters like asterisks (**) or hashes (#).
- Use a structured, clean-text format.
- Use "•" for bullet points.
- NO complex Unicode symbols or emojis. Use standard ASCII where possible.
- Structure: 
  1. EXECUTIVE SUMMARY
  2. KEY ACHIEVEMENTS
  3. CRITICAL RISKS
  4. STRATEGIC RECOMMENDATIONS
`;

/**
 * Common call for Azure AI Proxy
 */
async function callAzureAI(messages: any[]): Promise<string> {
  try {
    const response = await axios.post('/api/ai-proxy', {
      messages: messages,
      temperature: 0.3,
      top_p: 0.95,
      // Newer Azure models (gpt-5.x / o-series) reject `max_tokens` and require
      // `max_completion_tokens`. Verified against the gpt-5.2 deployment.
      max_completion_tokens: 800
    });
    
    // Azure OpenAI chat completion response structure
    const content = response.data?.choices?.[0]?.message?.content || "";
    return cleanAIResponse(content);
  } catch (err: any) {
    // Extract a human-readable message instead of logging "[object Object]".
    const status = err?.response?.status;
    const apiErr = err?.response?.data?.error;
    const detail =
      (typeof apiErr === 'string' ? apiErr : apiErr?.message) ||
      err?.response?.data?.details ||
      err?.message ||
      'Unknown error';
    console.error(`Azure API Error${status ? ` [${status}]` : ''}: ${detail}`);
    toastBus.emit('error', `AI request failed${status ? ` (${status})` : ''}: ${detail}`);
    throw new Error("Failed to communicate with Azure OpenAI Proxy.");
  }
}

export const generateChartInsight = async (chartTitle: string, chartData: any[]): Promise<string> => {
  const sampleData = chartData.slice(0, 50); 
  const dataString = JSON.stringify(sampleData);
  const userPromptText = await getPromptForChart(chartTitle, dataString);

  const prompt = `Analyze the data for the chart titled "${chartTitle}".\nData:\n${dataString}\nSpecific Focus: ${userPromptText}`;
  
  const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt }
  ];

  return await callAzureAI(messages);
};

export const generateExecutiveSummary = async (tabName: string, metrics: any): Promise<string> => {
  const cacheKey = `${tabName}-${JSON.stringify(metrics)}`;
  if (summaryCache.has(cacheKey)) return summaryCache.get(cacheKey)!;

  const prompt = `Provide a concise 2-sentence executive analysis for the ${tabName} module using these metrics: ${JSON.stringify(metrics)}`;
  
  const messages = [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt }
  ];

  const text = await callAzureAI(messages);
  summaryCache.set(cacheKey, text);
  return text;
};

export const generateComprehensiveReport = async (dataContext: any, filtersApplied: string): Promise<string> => {
    const prompt = `Generate a Comprehensive Executive Operational Status Report.
    
    Filters Currently Applied: ${filtersApplied}
    Dashboard Data Metrics: ${JSON.stringify(dataContext)}`;
    
    const messages = [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt }
    ];

    return await callAzureAI(messages);
};
