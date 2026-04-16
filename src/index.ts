import { UnlikeService } from './unlikeService';
import { logger } from './logger';

async function main() {
  const service = new UnlikeService();

  try {
    await service.initialize();
    await service.run();
  } catch (error) {
    logger.error(`💥 Application crashed: ${(error as Error).message}`);
    process.exit(1);
  } finally {
    await service.close();
  }
}

main().catch((err) => {
  logger.error(`Critical Error: ${err.message}`);
  process.exit(1);
});
