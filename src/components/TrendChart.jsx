import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts';

const defaultData = [
  { month: 'Oct', diabetes: 79, heart: 30, kidney: 21 },
  { month: 'Nov', diabetes: 82, heart: 32, kidney: 19 },
  { month: 'Dec', diabetes: 78, heart: 30, kidney: 21 },
  { month: 'Jan', diabetes: 82, heart: 35, kidney: 19 },
  { month: 'Feb', diabetes: 78, heart: 32, kidney: 18 },
  { month: 'Mar', diabetes: 71, heart: 22, kidney: 16 },
  { month: 'Apr', diabetes: 68, heart: 21, kidney: 15 },
  { month: 'May', diabetes: 65, heart: 20, kidney: 14 },
];

export default function TrendChart({ data = defaultData }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis dataKey="month" stroke="#5d9476" fontSize={12} />
        <YAxis stroke="#5d9476" fontSize={12} />
        <Tooltip
          content={<TrendTooltip />}
          cursor={{ stroke: '#10d996', strokeWidth: 1, strokeDasharray: '3 3' }}
        />
        <Legend wrapperStyle={{ fontSize: '12px' }} />
        <Line type="monotone" dataKey="diabetes" stroke="#ffb938" strokeWidth={2} dot={{ r: 4 }} />
        <Line type="monotone" dataKey="heart" stroke="#4ade80" strokeWidth={2} dot={{ r: 4 }} />
        <Line type="monotone" dataKey="kidney" stroke="#38b6ff" strokeWidth={2} dot={{ r: 4 }} strokeDasharray="5 3" />
      </LineChart>
    </ResponsiveContainer>
  );
}