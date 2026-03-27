import React from 'react';
import { NextResponse } from 'next/server';
import logger from './logger';

// Custom error classes
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public code?: string;

  constructor(message: string, statusCode: number = 500, code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.code = code;
    
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, field?: string) {
    super(message, 400, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 401, 'AUTHENTICATION_ERROR');
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 403, 'AUTHORIZATION_ERROR');
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 404, 'NOT_FOUND_ERROR');
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT_ERROR');
    this.name = 'ConflictError';
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests') {
    super(message, 429, 'RATE_LIMIT_ERROR');
    this.name = 'RateLimitError';
  }
}

export class DatabaseError extends AppError {
  constructor(message: string = 'Database operation failed') {
    super(message, 500, 'DATABASE_ERROR');
    this.name = 'DatabaseError';
  }
}

export class ExternalServiceError extends AppError {
  constructor(service: string, message?: string) {
    super(message || `${service} service unavailable`, 503, 'EXTERNAL_SERVICE_ERROR');
    this.name = 'ExternalServiceError';
  }
}

// Error handler for API routes
export const handleApiError = (error: unknown): NextResponse => {
  // Log the error
  logger.error('API Error:', error);

  // Handle known error types
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          message: error.message,
          code: error.code,
          statusCode: error.statusCode,
        },
      },
      { status: error.statusCode }
    );
  }

  // Handle Prisma errors
  if (error && typeof error === 'object' && 'code' in error) {
    const prismaError = error as any;
    
    switch (prismaError.code) {
      case 'P2002':
        return NextResponse.json(
          {
            error: {
              message: 'A record with this information already exists',
              code: 'DUPLICATE_RECORD',
              statusCode: 409,
            },
          },
          { status: 409 }
        );
      case 'P2025':
        return NextResponse.json(
          {
            error: {
              message: 'Record not found',
              code: 'NOT_FOUND',
              statusCode: 404,
            },
          },
          { status: 404 }
        );
      case 'P2003':
        return NextResponse.json(
          {
            error: {
              message: 'Foreign key constraint failed',
              code: 'CONSTRAINT_ERROR',
              statusCode: 400,
            },
          },
          { status: 400 }
        );
      default:
        return NextResponse.json(
          {
            error: {
              message: 'Database operation failed',
              code: 'DATABASE_ERROR',
              statusCode: 500,
            },
          },
          { status: 500 }
        );
    }
  }

  // Handle validation errors (e.g., from Zod)
  if (error && typeof error === 'object' && 'issues' in error) {
    const validationError = error as any;
    return NextResponse.json(
      {
        error: {
          message: 'Validation failed',
          code: 'VALIDATION_ERROR',
          statusCode: 400,
          details: validationError.issues,
        },
      },
      { status: 400 }
    );
  }

  // Handle generic errors
  if (error instanceof Error) {
    return NextResponse.json(
      {
        error: {
          message: process.env.NODE_ENV === 'production' 
            ? 'Internal server error' 
            : error.message,
          code: 'INTERNAL_ERROR',
          statusCode: 500,
        },
      },
      { status: 500 }
    );
  }

  // Fallback for unknown errors
  return NextResponse.json(
    {
      error: {
        message: 'An unexpected error occurred',
        code: 'UNKNOWN_ERROR',
        statusCode: 500,
      },
    },
    { status: 500 }
  );
};

// Async error wrapper for API routes
export const asyncHandler = (fn: Function) => {
  return async (req: Request, context?: any) => {
    try {
      return await fn(req, context);
    } catch (error) {
      return handleApiError(error);
    }
  };
};

// Error boundary for React components
export const ErrorBoundary: React.FC<{ 
  children: React.ReactNode; 
  fallback?: React.ComponentType<{ error: Error }> 
}> = ({ children, fallback }) => {
  return React.createElement(ErrorBoundaryClass, { fallback }, children);
};

class ErrorBoundaryClass extends React.Component<
  { children: React.ReactNode; fallback?: React.ComponentType<{ error: Error }> },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    logger.error('React Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        const FallbackComponent = this.props.fallback;
        return React.createElement(FallbackComponent, { error: this.state.error });
      }
      
      return React.createElement('div', { className: "min-h-screen flex items-center justify-center bg-gray-50" },
        React.createElement('div', { className: "max-w-md w-full bg-white shadow-lg rounded-lg p-6" },
          React.createElement('div', { className: "flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full" },
            React.createElement('svg', { className: "w-6 h-6 text-red-600", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24" },
              React.createElement('path', { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: "2", d: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" })
            )
          ),
          React.createElement('div', { className: "mt-4 text-center" },
            React.createElement('h3', { className: "text-lg font-medium text-gray-900" }, "Something went wrong"),
            React.createElement('p', { className: "mt-2 text-sm text-gray-500" },
              process.env.NODE_ENV === 'development' 
                ? this.state.error.message 
                : 'An unexpected error occurred. Please try refreshing the page.'
            ),
            React.createElement('button', {
              onClick: () => window.location.reload(),
              className: "mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            }, "Refresh Page")
          )
        )
      );
    }

    return this.props.children;
  }
}

// Utility functions for error handling
export const isOperationalError = (error: Error): boolean => {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
};

export const logError = (error: Error, context?: any) => {
  logger.error('Application error:', {
    message: error.message,
    stack: error.stack,
    context,
  });
};

export const createErrorResponse = (
  message: string,
  statusCode: number = 500,
  code?: string
) => {
  return NextResponse.json(
    {
      error: {
        message,
        code,
        statusCode,
      },
    },
    { status: statusCode }
  );
};