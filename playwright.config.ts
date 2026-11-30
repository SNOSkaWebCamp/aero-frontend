import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5184';

export default defineConfig({
  testDir: './tests',
  testIgnore: ['catalog.spec.ts', 'equipment.spec.ts', 'booking.spec.ts', 'renter-bookings.spec.ts', 'owner-requests.spec.ts', 'booking-dispute.spec.ts'],
  use: { baseURL },
  webServer: {
    command: 'pnpm dev:mock',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
