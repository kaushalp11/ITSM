
import React from 'react';
import { DataQualityMetric } from '../types';
import { AlertTriangle, CheckCircle, AlertCircle } from 'lucide-react';

interface Props {
  metrics: DataQualityMetric[];
}

const DataQualityTable: React.FC<Props> = ({ metrics }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-800">Data Quality Health Check</h3>
          <p className="text-sm text-gray-500">Completeness of critical fields</p>
      </div>
      <table className="w-full text-left text-sm text-gray-600">
        <thead className="bg-gray-50 text-xs uppercase font-medium text-gray-500">
          <tr>
            <th className="px-6 py-3">Field Name</th>
            <th className="px-6 py-3">Missing / Unknown</th>
            <th className="px-6 py-3">Completeness</th>
            <th className="px-6 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {metrics.map((m) => (
            <tr key={m.field} className="hover:bg-gray-50">
              <td className="px-6 py-4 font-medium text-gray-900">{m.field}</td>
              <td className="px-6 py-4 text-red-600">{m.missingCount}</td>
              <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                    <span className="w-8 text-right">{m.completeness}%</span>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full w-24">
                        <div 
                            className={`h-2 rounded-full ${m.status === 'Good' ? 'bg-green-500' : m.status === 'Warning' ? 'bg-yellow-500' : 'bg-red-500'}`}
                            style={{ width: `${m.completeness}%` }}
                        ></div>
                    </div>
                </div>
              </td>
              <td className="px-6 py-4">
                {m.status === 'Good' && <span className="flex items-center gap-1 text-green-600 bg-green-50 px-2 py-1 rounded text-xs"><CheckCircle className="w-3 h-3"/> Good</span>}
                {m.status === 'Warning' && <span className="flex items-center gap-1 text-yellow-600 bg-yellow-50 px-2 py-1 rounded text-xs"><AlertTriangle className="w-3 h-3"/> Warning</span>}
                {m.status === 'Critical' && <span className="flex items-center gap-1 text-red-600 bg-red-50 px-2 py-1 rounded text-xs"><AlertCircle className="w-3 h-3"/> Critical</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DataQualityTable;
