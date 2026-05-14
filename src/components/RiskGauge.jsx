import { RadialBarChart, RadialBar, PolarAngleAxis } from 'recharts';

export default function RiskGauge({ score, label, size = 140 }) {
  const color = score < 30 ? '#4ade80' : score < 60 ? '#ffb938' : '#ff4f7b';
  const data = [{ name: label, value: score, fill: color }];

  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <RadialBarChart
        width={size} height={size}
        cx="50%" cy="50%"
        innerRadius="75%" outerRadius="100%"
        barSize={10} data={data}
        startAngle={90} endAngle={-270}
      >
        <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
        <RadialBar background={{ fill: 'rgba(255,255,255,0.06)' }} dataKey="value" cornerRadius={10} />
      </RadialBarChart>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <div className="font-display font-bold" style={{ color, fontSize: size * 0.22 }}>
          {score}%
        </div>
        <div className="text-xs text-muted uppercase tracking-wider mt-1">{label}</div>
      </div>
    </div>
  );
}