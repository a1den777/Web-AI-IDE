import React, { useEffect, useState } from 'react';
import { Line, Bar, Pie } from 'react-chartjs-2';
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);

function ProgressReport({ userId }) {
  const [records, setRecords] = useState([]);
  const [achievements, setAchievements] = useState([]);

  useEffect(() => {
    fetch(`/progress-report?userId=${userId}`)
      .then(res => res.json())
      .then(data => setRecords(data.records || []));
    fetch(`/achievements?userId=${userId}`)
      .then(res => res.json())
      .then(data => setAchievements(data.achievements || []));
  }, [userId]);

  const dates = records.map(r => new Date(r.timestamp).toLocaleDateString());
  const correctRates = records.map(r => r.correct);
  const times = records.map(r => r.timeSpent);
  const syntaxCount = {};
  records.forEach(r => {
    (JSON.parse(r.usedSyntax) || []).forEach(s => {
      syntaxCount[s] = (syntaxCount[s] || 0) + 1;
    });
  });

  return (
    <div>
      <h2>Progress Report</h2>
      <Line
        data={{
          labels: dates,
          datasets: [{ label: 'Correct Rate', data: correctRates }]
        }}
      />
      <Bar
        data={{
          labels: dates,
          datasets: [{ label: 'Time Spent (seconds)', data: times }]
        }}
      />
      <Pie
        data={{
          labels: Object.keys(syntaxCount),
          datasets: [{ data: Object.values(syntaxCount) }]
        }}
      />
      <h3>Achievements</h3>
      <ul>
        {achievements.map(a => (
          <li key={a.id}>{a.achievement} ({new Date(a.achievedAt).toLocaleDateString()})</li>
        ))}
      </ul>
    </div>
  );
}

export default ProgressReport;
