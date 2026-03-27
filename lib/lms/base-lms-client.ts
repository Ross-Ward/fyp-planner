// Base LMS Client Interface

import { 
  LMSConfig, 
  LMSUser, 
  LMSCourse, 
  LMSAssignment, 
  LMSEnrollment, 
  LMSGrade,
  LMSIntegrationError,
  SyncResult
} from './types';

export abstract class BaseLMSClient {
  protected config: LMSConfig;

  constructor(config: LMSConfig) {
    this.config = config;
  }

  // Authentication
  abstract authenticate(): Promise<boolean>;
  abstract refreshToken(): Promise<string>;

  // Users
  abstract getUsers(courseId?: string): Promise<LMSUser[]>;
  abstract getUser(userId: string): Promise<LMSUser>;
  abstract createUser(user: Partial<LMSUser>): Promise<LMSUser>;
  abstract updateUser(userId: string, user: Partial<LMSUser>): Promise<LMSUser>;

  // Courses
  abstract getCourses(): Promise<LMSCourse[]>;
  abstract getCourse(courseId: string): Promise<LMSCourse>;
  abstract createCourse(course: Partial<LMSCourse>): Promise<LMSCourse>;
  abstract updateCourse(courseId: string, course: Partial<LMSCourse>): Promise<LMSCourse>;

  // Enrollments
  abstract getEnrollments(courseId: string): Promise<LMSEnrollment[]>;
  abstract enrollUser(courseId: string, userId: string, role: string): Promise<LMSEnrollment>;
  abstract unenrollUser(courseId: string, userId: string): Promise<void>;

  // Assignments
  abstract getAssignments(courseId: string): Promise<LMSAssignment[]>;
  abstract getAssignment(assignmentId: string): Promise<LMSAssignment>;
  abstract createAssignment(assignment: Partial<LMSAssignment>): Promise<LMSAssignment>;
  abstract updateAssignment(assignmentId: string, assignment: Partial<LMSAssignment>): Promise<LMSAssignment>;

  // Grades
  abstract getGrades(assignmentId: string): Promise<LMSGrade[]>;
  abstract getGrade(assignmentId: string, userId: string): Promise<LMSGrade>;
  abstract setGrade(assignmentId: string, userId: string, grade: Partial<LMSGrade>): Promise<LMSGrade>;

  // Sync operations
  abstract syncUsers(courseId?: string): Promise<SyncResult>;
  abstract syncCourses(): Promise<SyncResult>;
  abstract syncEnrollments(courseId: string): Promise<SyncResult>;
  abstract syncAssignments(courseId: string): Promise<SyncResult>;
  abstract syncGrades(assignmentId: string): Promise<SyncResult>;

  // Health check
  abstract healthCheck(): Promise<boolean>;

  // Helper methods
  protected handleError(error: any, operation: string): never {
    const lmsError = new LMSIntegrationError(
      `${this.config.type.toUpperCase()} ${operation} failed: ${error.message}`
    ) as LMSIntegrationError;
    
    lmsError.code = error.code || 'LMS_ERROR';
    lmsError.statusCode = error.statusCode || error.status;
    lmsError.details = {
      operation,
      lmsType: this.config.type,
      originalError: error.message,
      ...error.details
    };

    throw lmsError;
  }

  protected async makeRequest(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    endpoint: string,
    data?: any,
    headers?: Record<string, string>
  ): Promise<any> {
    const url = `${this.config.baseUrl}${endpoint}`;
    
    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
          ...await this.getAuthHeaders()
        },
        body: data ? JSON.stringify(data) : undefined
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      this.handleError(error, `${method} ${endpoint}`);
    }
  }

  protected abstract getAuthHeaders(): Promise<Record<string, string>>;

  // Rate limiting helper
  protected async rateLimitDelay(): Promise<void> {
    // Default 100ms delay between requests
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  // Pagination helper
  protected async getAllPages<T>(
    fetchPage: (page: number, perPage: number) => Promise<{ data: T[]; hasMore: boolean }>,
    perPage: number = 100
  ): Promise<T[]> {
    const allItems: T[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const result = await fetchPage(page, perPage);
      allItems.push(...result.data);
      hasMore = result.hasMore;
      page++;
      
      if (hasMore) {
        await this.rateLimitDelay();
      }
    }

    return allItems;
  }
}