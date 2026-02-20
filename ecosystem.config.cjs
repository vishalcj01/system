module.exports = {
  apps: [
    {
      name: 'voxyz-worker',
      cwd: './worker',
      script: 'src/index.js',
      instances: 1,
      autorestart: true,
      watch: false,
      env: {
        NODE_ENV: 'production',
        WORKER_ID: 'voxyz-worker-1',
        POLL_INTERVAL_MS: '3000',
        LOCK_TTL_MS: '15000'
      }
    },
    {
      name: 'voxyz-dashboard',
      cwd: './dashboard',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      autorestart: true,
      watch: false,
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
