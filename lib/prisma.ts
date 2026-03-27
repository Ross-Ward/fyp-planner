import { PrismaClient } from './generated/prisma';
import logger from './logger';

// Prevent multiple instances of Prisma Client in development
declare global {
  var __prisma: PrismaClient | undefined;
}

// Create Prisma Client instance
const createPrismaClient = () => {
  return new PrismaClient({
    log: [
      {
        emit: 'event',
        level: 'query',
      },
      {
        emit: 'event',
        level: 'error',
      },
      {
        emit: 'event',
        level: 'info',
      },
      {
        emit: 'event',
        level: 'warn',
      },
    ],
    errorFormat: 'pretty',
  });
};

// Use global instance in development to prevent hot reload issues
const prisma = globalThis.__prisma ?? createPrismaClient();

if (process.env.NODE_ENV === 'development') {
  globalThis.__prisma = prisma;
}

// Event listeners for logging
prisma.$on('query', (e) => {
  if (process.env.NODE_ENV === 'development') {
    logger.debug('Prisma Query:', {
      query: e.query,
      params: e.params,
      duration: `${e.duration}ms`,
    });
  }
});

prisma.$on('error', (e) => {
  logger.error('Prisma Error:', e);
});

prisma.$on('info', (e) => {
  logger.info('Prisma Info:', e.message);
});

prisma.$on('warn', (e) => {
  logger.warn('Prisma Warning:', e.message);
});

// Connection test
export const testConnection = async (): Promise<boolean> => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    logger.info('Database connection successful');
    return true;
  } catch (error) {
    logger.error('Database connection failed:', error);
    return false;
  }
};

// Graceful shutdown
export const disconnectPrisma = async (): Promise<void> => {
  try {
    await prisma.$disconnect();
    logger.info('Prisma client disconnected');
  } catch (error) {
    logger.error('Error disconnecting Prisma client:', error);
  }
};

// Database health check
export const getDatabaseHealth = async () => {
  try {
    const start = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const responseTime = Date.now() - start;
    
    return {
      status: 'healthy',
      responseTime: `${responseTime}ms`,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    };
  }
};

// Transaction helper
export const withTransaction = async <T>(
  callback: (prisma: PrismaClient) => Promise<T>
): Promise<T> => {
  return await prisma.$transaction(callback);
};

// Batch operations helper
export const batchOperations = async (operations: any[]) => {
  try {
    const results = await prisma.$transaction(operations);
    logger.info(`Batch operation completed: ${operations.length} operations`);
    return results;
  } catch (error) {
    logger.error('Batch operation failed:', error);
    throw error;
  }
};

// Soft delete helper
export const softDelete = async (
  model: string,
  id: string,
  userId?: string
) => {
  try {
    const result = await (prisma as any)[model].update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        ...(userId && { deletedBy: userId }),
      },
    });
    
    logger.info(`Soft deleted ${model} with id: ${id}`);
    return result;
  } catch (error) {
    logger.error(`Error soft deleting ${model}:`, error);
    throw error;
  }
};

// Pagination helper
export const paginate = async (
  model: any,
  page: number = 1,
  limit: number = 10,
  where?: any,
  orderBy?: any
) => {
  const skip = (page - 1) * limit;
  
  const [data, total] = await Promise.all([
    model.findMany({
      where,
      orderBy,
      skip,
      take: limit,
    }),
    model.count({ where }),
  ]);
  
  const totalPages = Math.ceil(total / limit);
  
  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
};

// Search helper
export const searchRecords = async (
  model: any,
  searchTerm: string,
  searchFields: string[],
  page: number = 1,
  limit: number = 10
) => {
  const where = {
    OR: searchFields.map(field => ({
      [field]: {
        contains: searchTerm,
        mode: 'insensitive' as const,
      },
    })),
  };
  
  return await paginate(model, page, limit, where);
};

// Audit log helper
export const createAuditLog = async (
  action: string,
  entityType: string,
  entityId: string,
  userId: string,
  changes?: any
) => {
  try {
    await prisma.analytics.create({
      data: {
        userId,
        event: `audit_${action}`,
        data: {
          action,
          entityType,
          entityId,
          changes,
          timestamp: new Date().toISOString(),
        },
      },
    });
  } catch (error) {
    logger.error('Error creating audit log:', error);
  }
};

export default prisma;