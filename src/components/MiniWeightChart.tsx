// src/components/MiniWeightChart.tsx
import { ResponsiveContainer, LineChart, Line, YAxis, Tooltip, XAxis, CartesianGrid } from 'recharts';

interface MiniWeightChartProps {
  data: { weightKg: number; date: string }[];
}

export default function MiniWeightChart({ data }: MiniWeightChartProps) {
  if (!data || data.length < 2) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400 text-sm">
        Log more weight to see trend
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
        
        <XAxis 
          dataKey="date" 
          tick={{ fontSize: 10, fill: '#6b7280' }}
          tickFormatter={(val) => new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        />
        
        <YAxis 
          domain={['dataMin - 2', 'dataMax + 2']} 
          tick={{ fontSize: 10, fill: '#6b7280' }}
          width={35}
        />
        
        <Tooltip 
          formatter={(value) => [`${value} kg`, 'Weight']}
          labelFormatter={(label) => new Date(String(label)).toLocaleDateString()}
          contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}
        />
        
        <Line 
          type="monotone" 
          dataKey="weightKg" 
          stroke="#22c55e" 
          strokeWidth={3} 
          dot={{ r: 3, fill: '#22c55e' }}
          activeDot={{ r: 6 }} 
        />
      </LineChart>
    </ResponsiveContainer>
  );
}