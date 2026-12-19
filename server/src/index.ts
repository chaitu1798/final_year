import { app } from './app';
import { config } from './config/env';
import { connectDB } from './config/db';
import { seedVerifiedSchemes } from './data/seedDatabase';
import { Scheme } from './models/Scheme';
import { NotificationService } from './services/notificationService';

async function bootstrap() {
  try {
    await connectDB();

    // Initialize notification mailer & deadline scheduler
    NotificationService.initMailer();
    NotificationService.startDeadlineScheduler();

    // Auto-seed verified Central & Andhra Pradesh Government schemes if DB is empty
    const count = await Scheme.countDocuments();
    if (count === 0) {
      console.log('[Bootstrap] Scheme catalog is empty. Auto-seeding verified Central & AP Government schemes...');
      await seedVerifiedSchemes();
    } else {
      console.log(`[Bootstrap] Scheme catalog contains ${count} schemes.`);
    }

    app.listen(config.port, () => {
      console.log(`=======================================================`);
      console.log(`🚀 YojanaSahayak Server running on port ${config.port}`);
      console.log(`   Health Check: http://localhost:${config.port}/api/v1/health`);
      console.log(`   Schemes API: http://localhost:${config.port}/api/v1/schemes`);
      console.log(`   Eligibility API: http://localhost:${config.port}/api/v1/eligibility`);
      console.log(`   Environment: ${config.nodeEnv}`);
      console.log(`=======================================================`);
    });
  } catch (err) {
    console.error('Fatal Server Boot Error:', err);
    process.exit(1);
  }
}

bootstrap();
