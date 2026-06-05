
const express = require('express');
const axios = require('axios');
const path = require('path');
const dotenv = require('dotenv');
const fs = require('fs');
const XLSX = require('xlsx');
const { transform } = require('sucrase');

// Load secure credentials from .env
dotenv.config();

const app = express();
app.use(express.json({ limit: '50mb' }));

const PROJECT_ROOT = process.cwd();
const LOGS_DIR = path.join(PROJECT_ROOT, 'Data');
const LOGS_FILE = path.join(LOGS_DIR, 'Volumelogs.xlsx');

// Dual data sources (per Report vs Data Logic spec).
// Canonical fixed names so new exports just need to be saved as these — no code edits,
// regardless of the date range in the original export filename.
//   Incident table -> Data/Incident_Dump.xlsx
//   Task SLA table -> Data/SLA_Dump.xlsx
const INCIDENT_FILE = path.join(LOGS_DIR, 'Incident_Dump.xlsx');
const SLA_FILE = path.join(LOGS_DIR, 'SLA_Dump.xlsx');

// Read a sheet by name (preferred) or by index 0 (fallback). Dates returned as JS Date objects.
function readSheet(filePath, preferredSheetName) {
    if (!fs.existsSync(filePath)) {
        const err = new Error(`File not found: ${path.basename(filePath)}`);
        err.statusCode = 404;
        throw err;
    }
    const wb = XLSX.readFile(filePath, { cellDates: true });
    const sheetName = (preferredSheetName && wb.SheetNames.includes(preferredSheetName))
        ? preferredSheetName
        : wb.SheetNames[0];
    return XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
}

/**
 * STARTUP DIAGNOSTICS
 * Critical for verifying GPT-4o/o1 connectivity settings
 */
console.log(`\n--- [ITSM Dashboard] Startup Diagnostics ---`);
console.log(`Endpoint:   ${process.env.AZURE_OPENAI_ENDPOINT ? '✔ Configured' : '✘ MISSING'}`);
console.log(`Deployment: ${process.env.AZURE_OPENAI_DEPLOYMENT ? '✔ (' + process.env.AZURE_OPENAI_DEPLOYMENT + ')' : '✘ MISSING'}`);
console.log(`API Key:    ${process.env.AZURE_OPENAI_KEY ? '✔ Configured' : '✘ MISSING'}`);
// Default updated to latest for max_completion_tokens support
console.log(`API Ver:    ${process.env.AZURE_OPENAI_VERSION || '2024-12-01-preview (Default)'}`);
console.log(`Port:       ${process.env.PORT || 3000}`);
console.log(`Incident:   ${fs.existsSync(INCIDENT_FILE) ? '✔ ' + path.basename(INCIDENT_FILE) : '✘ MISSING ' + path.basename(INCIDENT_FILE)}`);
console.log(`SLA:        ${fs.existsSync(SLA_FILE) ? '✔ ' + path.basename(SLA_FILE) : '✘ MISSING ' + path.basename(SLA_FILE)}`);
console.log(`-------------------------------------------\n`);

/**
 * LOGGING MIDDLEWARE
 */
app.use((req, res, next) => {
    if (!req.url.includes('hot-update') && !req.url.includes('.map')) {
        console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
    }
    next();
});

/**
 * SECURITY: Protect the usage logs from direct browser access
 */
app.get('/Data/Volumelogs.xlsx', (req, res) => {
    res.status(403).json({ error: "Access Denied. Internal Log File." });
});

/**
 * ON-THE-FLY TRANSPILER
 */
app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || /\.(png|jpg|jpeg|gif|svg|css|json|html|js|xlsx|csv)$/i.test(req.path)) {
        return next();
    }

    const requestPath = req.path === '/' ? '/index.html' : req.path;
    let filePath = path.join(PROJECT_ROOT, requestPath);
    
    let actualFilePath = null;
    const candidates = [
        filePath,
        filePath + '.tsx',
        filePath + '.ts',
        path.join(filePath, 'index.tsx'),
        path.join(filePath, 'index.ts')
    ];

    for (const cand of candidates) {
        if (fs.existsSync(cand) && fs.lstatSync(cand).isFile()) {
            actualFilePath = cand;
            break;
        }
    }

    if (actualFilePath && (actualFilePath.endsWith('.tsx') || actualFilePath.endsWith('.ts'))) {
        res.type('application/javascript');
        res.setHeader('Cache-Control', 'no-store');

        try {
            const code = fs.readFileSync(actualFilePath, 'utf8');
            const result = transform(code, {
                transforms: ['typescript', 'jsx'],
                production: false,
                jsxRuntime: 'automatic', 
                jsxImportSource: 'react'
            });
            return res.send(result.code);
        } catch (err) {
            console.error(`!!! Transpilation Failed [${requestPath}]:`, err.message);
            return res.status(200).send(`console.error("Transpilation Error in ${requestPath}: ${err.message.replace(/"/g, "'")}");`);
        }
    }

    next();
});

/**
 * API: INCIDENT TABLE (Volume & Workload charts source)
 * Source file: "1st Jan 2024 till 10th April 2026_Incident Dump.xlsx", sheet "Page 1"
 */
app.get('/api/incident-data', (req, res) => {
    try {
        const jsonData = readSheet(INCIDENT_FILE, 'Page 1');
        res.json(jsonData);
    } catch (error) {
        console.error("Incident Data Error:", error.message);
        res.status(error.statusCode || 500).json({ error: error.message || "Failed to read incident file" });
    }
});

/**
 * API: TASK SLA TABLE (SLA Performance charts source)
 * Source file: "SLA_1st Jan 2025 till 19th April 2026.xlsx", sheet "SLA Dump"
 */
app.get('/api/sla-data', (req, res) => {
    try {
        const jsonData = readSheet(SLA_FILE, 'SLA Dump');
        res.json(jsonData);
    } catch (error) {
        console.error("SLA Data Error:", error.message);
        res.status(error.statusCode || 500).json({ error: error.message || "Failed to read SLA file" });
    }
});

/**
 * API: LEGACY ALIAS — kept so any older client still works. Returns incident data.
 */
app.get('/api/ticket-data', (req, res) => {
    try {
        const jsonData = readSheet(INCIDENT_FILE, 'Page 1');
        res.json(jsonData);
    } catch (error) {
        console.error("Ticket Data Error:", error.message);
        res.status(error.statusCode || 500).json({ error: error.message || "Failed to read incident file" });
    }
});

/**
 * API: SESSION LOGGING (APPEND TO Volumelogs.xlsx)
 */
app.post('/api/log-session', async (req, res) => {
    try {
        const session = req.body;
        let ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
        
        // Normalize IP
        if (ip.includes('::ffff:')) ip = ip.split(':').pop();
        if (ip === '::1') ip = '127.0.0.1';

        console.log(`[Logging] Received session data for ID: ${session.sessionId} from IP: ${ip}`);

        // Fetch Geo info for non-localhost IPs
        let geoInfo = { region: 'Internal/Dev', city: 'Localhost', country: 'Local' };
        if (ip !== '127.0.0.1') {
            try {
                const geoRes = await axios.get(`https://ipapi.co/${ip}/json/`, { timeout: 3000 });
                if (geoRes.data && !geoRes.data.error) {
                    geoInfo = {
                        region: geoRes.data.region || 'Unknown',
                        city: geoRes.data.city || 'Unknown',
                        country: geoRes.data.country_name || 'Unknown'
                    };
                }
            } catch (e) {
                console.warn("Geo IP lookup failed:", e.message);
            }
        }

        const logEntry = {
            "Session ID": session.sessionId,
            "Start Time": session.startTime,
            "Last Active": session.lastActive,
            "Duration (Mins)": session.durationMinutes,
            "Uploads": session.events.fileUploads,
            "AI Insights": session.events.aiInsightsGenerated,
            "Reports Exported": session.events.reportsExported,
            "Tabs Used": session.events.tabsVisited.join(', '),
            "Device": session.deviceInfo,
            "IP Address": ip,
            "IP Region": geoInfo.region,
            "Location": `${geoInfo.city}, ${geoInfo.country}`
        };

        if (!fs.existsSync(LOGS_DIR)) {
            fs.mkdirSync(LOGS_DIR, { recursive: true });
        }

        let workbook;
        let data = [];

        if (fs.existsSync(LOGS_FILE)) {
            workbook = XLSX.readFile(LOGS_FILE);
            const worksheet = workbook.Sheets[workbook.SheetNames[0]];
            data = XLSX.utils.sheet_to_json(worksheet);
        } else {
            workbook = XLSX.utils.book_new();
        }

        const existingIdx = data.findIndex(d => d["Session ID"] === logEntry["Session ID"]);
        if (existingIdx !== -1) {
            data[existingIdx] = { ...data[existingIdx], ...logEntry };
        } else {
            data.push(logEntry);
        }

        const newWs = XLSX.utils.json_to_sheet(data);
        const wscols = [
            {wch: 20}, {wch: 25}, {wch: 25}, {wch: 15}, 
            {wch: 10}, {wch: 12}, {wch: 10}, {wch: 40}, 
            {wch: 30}, {wch: 15}, {wch: 15}, {wch: 25}
        ];
        newWs['!cols'] = wscols;

        if (workbook.SheetNames.length > 0) {
            workbook.Sheets[workbook.SheetNames[0]] = newWs;
        } else {
            XLSX.utils.book_append_sheet(workbook, newWs, "SessionLogs");
        }

        XLSX.writeFile(workbook, LOGS_FILE);
        res.json({ success: true });
    } catch (err) {
        console.error("Session Log Error:", err);
        res.status(500).json({ error: "Failed to log session" });
    }
});

/**
 * API: SECURE AZURE AI PROXY
 * Updated for GPT-4o/o1 and potential high-tier models
 */
app.post('/api/ai-proxy', async (req, res) => {
    const { 
        AZURE_OPENAI_ENDPOINT, 
        AZURE_OPENAI_KEY, 
        AZURE_OPENAI_DEPLOYMENT, 
        AZURE_OPENAI_VERSION 
    } = process.env;

    if (!AZURE_OPENAI_KEY || !AZURE_OPENAI_ENDPOINT || !AZURE_OPENAI_DEPLOYMENT) {
        return res.status(500).json({ error: "Azure Configuration Missing in .env" });
    }

    // 1. Clean Endpoint: Ensure no double /openai/ paths
    let cleanEndpoint = AZURE_OPENAI_ENDPOINT.trim().replace(/\/+$/, "");
    if (cleanEndpoint.includes("/openai/deployments")) {
        cleanEndpoint = cleanEndpoint.split("/openai/deployments")[0];
    }

    // 2. Determine Version: Use 2024-12-01-preview for best GPT-4o/o1 compatibility
    // Older versions like 2023-05-15 do not support 'max_completion_tokens'
    const apiVersion = AZURE_OPENAI_VERSION || "2024-12-01-preview";
    
    const url = `${cleanEndpoint}/openai/deployments/${AZURE_OPENAI_DEPLOYMENT}/chat/completions?api-version=${apiVersion}`;
    
    console.log(`[AI Proxy Request] Method: POST, URL: ${url}`);

    try {
        const response = await axios.post(url, req.body, {
            headers: { 
                'Content-Type': 'application/json', 
                'api-key': AZURE_OPENAI_KEY 
            },
            timeout: 60000 
        });
        
        console.log(`[AI Proxy Success] Azure responded 200 OK.`);
        res.json(response.data);
    } catch (error) {
        const status = error.response?.status || 500;
        const msg = error.response?.data?.error?.message || error.message;
        const code = error.response?.data?.error?.code || "GATEWAY_ERROR";
        
        console.error(`[AI Proxy Error] Status ${status} (${code}): ${msg}`);
        
        // Detailed logging for PM2 troubleshooting
        if (error.response) {
            console.error(`[AI Proxy Response Body]:`, JSON.stringify(error.response.data));
        }

        res.status(status).json({ 
            error: msg,
            code: code,
            details: "Please check your deployment name and API version in .env."
        });
    }
});

app.use(express.static(PROJECT_ROOT));

app.get('*', (req, res) => {
    if (req.path.startsWith('/api') || req.path.includes('.')) return res.status(404).end();
    res.sendFile(path.join(PROJECT_ROOT, 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`✔ Dashboard Server Ready on port ${PORT}`);
});
