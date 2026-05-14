import { BarChart, Bar, XAxis, YAxis, Cell, ResponsiveContainer } from 'recharts';

export default function ShapBars({ features, maxDomain = 0.5 }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={features} layout="vertical" margin={{ left: 10, right: 40 }}>
        <XAxis type="number" hide domain={[0, maxDomain]} />
        <YAxis type="category" dataKey="name" stroke="#5d9476" fontSize={12} width={90} />
        <Bar dataKey="value" radius={[0, 6, 6, 0]} label={{ position: 'right', fill: '#5d9476', fontSize: 11 }}>
          {features.map((f, i) => (
            <Cell key={i} fill={f.value > 0.3 ? '#ffb938' : f.value > 0.15 ? '#38b6ff' : '#4ade80'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}