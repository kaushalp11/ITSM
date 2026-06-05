
import { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, HeadingLevel, AlignmentType, BorderStyle, Footer } from "docx";
import saveAs from "file-saver";
import html2canvas from "html2canvas";
import { RawTicket, ReportChartConfig } from "../types";
import * as DP from "./dataProcessor";
import { generateChartInsight } from "./azureService";

// Each processor now receives (incidents, slaRows). Incident-based charts use the
// first arg; SLA-based charts use the second (the Task SLA table) so the exported
// .docx matches the corrected dual-source logic shown in the live UI.
const REPORT_CONFIG: ReportChartConfig[] = [
    // --- VOLUME (Incident table) ---
    { id: 'rep-chart-opened-closed', title: 'Opened vs Closed Trend', processor: (inc) => DP.processMonthlyTrend(inc) },
    { id: 'rep-chart-account-vol', title: 'Volume by Account', processor: (inc) => DP.groupTicketsByField(inc, 'account', 10) },
    { id: 'rep-chart-status', title: 'Ticket Status Breakdown', processor: (inc) => DP.processStatusData(inc) },
    { id: 'rep-chart-priority', title: 'Priority Distribution', processor: (inc) => DP.processPriorityData(inc) },
    { id: 'rep-chart-aging', title: 'Aging Distribution', processor: (inc) => DP.processAgingData(inc) },
    { id: 'rep-chart-aging-forecast', title: 'Aging Forecast (30 Days)', processor: (inc) => DP.processAgingForecast(inc) },
    { id: 'rep-chart-assign', title: 'Assignment Group Volume', processor: (inc) => DP.groupTicketsByField(inc, 'assignment_group', 10) },

    // --- SLA (Task SLA table) ---
    { id: 'rep-chart-sla-prio', title: 'SLA Status by Priority', processor: (inc, sla) => DP.processSlaStatusByPriority(sla) },
    { id: 'rep-chart-breach-group', title: 'Top Breaching Groups', processor: (inc, sla) => DP.processBreachByAssignmentGroup(sla) },
    { id: 'rep-chart-resp-perf', title: 'Response SLA Performance', processor: (inc, sla) => DP.processSLAPerformanceTrendV2(sla, inc, 'Response') },
    { id: 'rep-chart-res-perf', title: 'Resolution SLA Performance', processor: (inc, sla) => DP.processSLAPerformanceTrendV2(sla, inc, 'Resolution') },
    { id: 'rep-chart-breach-region', title: 'Breaches by Region', processor: (inc, sla) => DP.processBreachCountByRegion(sla, 'Resolution') },

    // --- EFFICIENCY ---
    { id: 'rep-chart-avg-res-region', title: 'Avg Resolution by Region', processor: (inc, sla) => DP.processAvgResolutionByDimensionV2(sla, 'region') },
    { id: 'rep-chart-agent-alloc', title: 'Agent Account Allocation', processor: (inc) => DP.processAgentAccountAllocation(inc) },
    { id: 'rep-chart-agent-scatter', title: 'Agent Efficiency Matrix', processor: (inc, sla) => DP.processAgentDetailedPerformanceV2(inc, sla) },
    { id: 'rep-chart-met-breach', title: 'Time: Met vs Breached', processor: (inc, sla) => DP.processResolutionTimeBySLAStatus(sla) },

    // --- TRENDS (Incident table) ---
    { id: 'rep-chart-backlog-trend', title: 'Backlog Growth Trend', processor: (inc) => DP.processBacklogTrend(inc) },
    { id: 'rep-chart-heatmap', title: 'Heatmap of Ticket Creation', processor: (inc) => DP.processTicketHeatmap(inc) },

    // --- PLANNING (FORECASTS, Incident table) ---
    { id: 'rep-chart-burndown', title: 'Backlog Burn-Down Forecast', processor: (inc) => DP.processBurnDownForecast(inc) },
    { id: 'rep-chart-forecast', title: 'Overall Volume Forecast', processor: (inc) => DP.processForecast(inc) },
    { id: 'rep-chart-eff-trend', title: 'Efficiency Trend Forecast', processor: (inc) => DP.processEfficiencyTrend(inc) },
    { id: 'rep-chart-prio-forecast', title: 'High Priority Forecast', processor: (inc) => DP.processPriorityForecast(inc) },
    { id: 'rep-chart-sla-risk', title: 'SLA Breach Risk Index', processor: (inc) => DP.processSlaRiskForecast(inc) },
];

export const generateWordReport = async (incidents: RawTicket[], slaRows: RawTicket[], withAI: boolean, progressCallback: (msg: string) => void) => {
  try {
    const docChildren: any[] = [];
    progressCallback("Compiling Strategic Operational Metrics...");
    
    // Cover Header
    docChildren.push(new Paragraph({ text: "Strategic Operational KPI Report", heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }));
    docChildren.push(new Paragraph({ text: `Mastek ServiceNow CSM Intelligence Briefing`, alignment: AlignmentType.CENTER }));
    docChildren.push(new Paragraph({ text: `Analysis period ending ${new Date().toLocaleDateString()}`, alignment: AlignmentType.CENTER, spacing: { after: 400 } }));

    for (let i = 0; i < REPORT_CONFIG.length; i++) {
        const config = REPORT_CONFIG[i];
        const element = document.getElementById(config.id);
        
        if (element) {
            progressCallback(`Capturing ${config.title} (${i+1}/${REPORT_CONFIG.length})...`);
            const canvas = await html2canvas(element, { scale: 1.5 });
            const imgData = canvas.toDataURL("image/png");
            const imageBuffer = Uint8Array.from(atob(imgData.split(',')[1]), c => c.charCodeAt(0));

            docChildren.push(new Paragraph({ text: config.title, heading: HeadingLevel.HEADING_2, spacing: { before: 400, after: 200 }, pageBreakBefore: true }));
            
            docChildren.push(new Paragraph({ 
                children: [new ImageRun({ 
                    data: imageBuffer, 
                    transformation: { width: 550, height: (canvas.height / canvas.width) * 550 }, 
                    type: "png" 
                })], 
                alignment: AlignmentType.CENTER 
            }));

            if (withAI) {
                try {
                    progressCallback(`Synthesizing Insight: ${config.title}`);
                    const insightText = await generateChartInsight(config.title, config.processor(incidents, slaRows));
                    docChildren.push(new Paragraph({ 
                        children: [new TextRun({ text: "Strategic Narrative:", bold: true, color: "1E40AF" })], 
                        spacing: { before: 200 } 
                    }));
                    
                    insightText.split('\n').filter(l => l.trim()).forEach(line => {
                        docChildren.push(new Paragraph({ 
                            children: [new TextRun({ text: line, size: 20 })], 
                            spacing: { after: 80 } 
                        }));
                    });
                } catch (err) {
                    docChildren.push(new Paragraph({ 
                        children: [new TextRun({ text: "Narrative processing timeout.", italics: true })] 
                    }));
                }
            }
        }
    }

    const doc = new Document({ 
        sections: [{ 
            children: docChildren,
            footers: {
                default: new Footer({
                    children: [new Paragraph({
                        text: "Mastek Confidential - Strategic Ops Report - Internal Use Only",
                        alignment: AlignmentType.CENTER,
                        style: "Footer"
                    })]
                })
            }
        }] 
    });
    
    const blob = await Packer.toBlob(doc);
    saveAs(blob, `ITSM_Strategic_Report_${Date.now()}.docx`);
    progressCallback("Download Complete.");
  } catch (error) {
    console.error("Report Generation Error:", error);
    progressCallback("An error occurred during export.");
  }
};
