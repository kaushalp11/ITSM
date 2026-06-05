
import * as XLSX from 'xlsx';

/**
 * This service fetches prompts from a CSV file located in the same directory.
 * The CSV allows for easy editing of prompts while keeping them bundled with the solution.
 */

let promptsMap: Map<string, string> | null = null;

// Helper to fetch and parse the CSV
const loadPrompts = async (): Promise<Map<string, string>> => {
  if (promptsMap) return promptsMap;

  promptsMap = new Map();

  try {
    // Resolve the CSV path relative to this module
    // This works in modern bundlers (Vite, Webpack 5) and native browser ESM
    const csvUrl = new URL('./chart_prompts.csv', import.meta.url).href;
    
    const response = await fetch(csvUrl);
    
    if (response.ok) {
        const csvText = await response.text();
        const wb = XLSX.read(csvText, { type: 'string' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws) as any[];

        data.forEach(row => {
            // Flexible matching for CSV headers
            const title = row['Chart Title'] || row['chart title'] || row['Title'];
            const prompt = row['Prompt'] || row['prompt'];
            
            if (title && prompt) {
                promptsMap?.set(title.trim(), prompt.trim());
            }
        });
        console.log(`Loaded ${promptsMap.size} prompts from local CSV.`);
    } else {
        console.warn(`Could not load local chart prompts. Status: ${response.status}. Using default system prompt.`);
    }
  } catch (error) {
    console.error("Error loading chart prompts CSV:", error);
  }

  return promptsMap;
};

export const getPromptForChart = async (chartTitle: string, dataJSON: string): Promise<string> => {
  
  // 1. Load Prompts (Cached after first load)
  const map = await loadPrompts();
  
  // 2. Global Context & Persona
  const roleDefinition = `You are a senior data analyst analyzing ServiceNow SLA ticket data.`;
  const outputFormat = `Provide a concise, bulleted list of 3 key insights or anomalies. Focus on business impact. Do not use markdown headers, just plain bullet points.`;

  // 3. Get Specific Prompt from CSV or Fallback
  let specificInstruction = map.get(chartTitle);

  if (!specificInstruction) {
     specificInstruction = `Analyze the trends, patterns, and anomalies in the chart titled "${chartTitle}".`;
  } else {
     specificInstruction = `Specific Focus: ${specificInstruction}`;
  }

  // 4. Construct Final Prompt
  return `
    ${roleDefinition}
    
    Context: I am looking at a chart titled "${chartTitle}".
    ${specificInstruction}
    
    Data (JSON):
    ${dataJSON}
    
    ${outputFormat}
  `;
};
