const response = await fetch('http://localhost:5000/api/agents/run-demo', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    service: 'notification-service',
    cpu: 92,
    memory: 76,
    latencyMs: 1800
  })
});

console.log('HTTP status:', response.status);
console.log(JSON.stringify(await response.json(), null, 2));
