// Canvas LMS Client Implementation

import { BaseLMSClient } from '../base-lms-client';
import { 
  LMSUser, 
  LMSCourse, 
  LMSAssignment, 
  LMSEnrollment, 
  LMSGrade,
  SyncResult
} from '../types';

export class CanvasClient extends BaseLMSClient {
  private accessToken?: string;

  async authenticate(): Promise<boolean> {
    try {
      // Canvas uses API token authentication
      if (!this.config.credentials.apiKey) {
        throw new Error('Canvas API token is required');
      }

      this.accessToken = this.config.credentials.apiKey;
      
      // Test authentication with a simple API call
      await this.makeRequest('GET', '/api/v1/users/self');
      return true;
    } catch (error) {
      this.handleError(error, 'authenticate');
    }
  }

  async refreshToken(): Promise<string> {
    // Canvas API tokens don't expire, so return the existing token
    if (!this.accessToken) {
      await this.authenticate();
    }
    return this.accessToken!;
  }

  protected async getAuthHeaders(): Promise<Record<string, string>> {
    return {
      'Authorization': `Bearer ${this.accessToken}`
    };
  }

  async getUsers(courseId?: string): Promise<LMSUser[]> {
    try {
      const endpoint = courseId 
        ? `/api/v1/courses/${courseId}/users`
        : '/api/v1/accounts/self/users';
      
      return await this.getAllPages(async (page, perPage) => {
        const response = await this.makeRequest('GET', 
          `${endpoint}?page=${page}&per_page=${perPage}&include[]=email`
        );
        
        const users = response.map(this.mapCanvasUser);
        return {
          data: users,
          hasMore: response.length === perPage
        };
      });
    } catch (error) {
      this.handleError(error, 'getUsers');
    }
  }

  async getUser(userId: string): Promise<LMSUser> {
    try {
      const response = await this.makeRequest('GET', `/api/v1/users/${userId}?include[]=email`);
      return this.mapCanvasUser(response);
    } catch (error) {
      this.handleError(error, 'getUser');
    }
  }

  async createUser(user: Partial<LMSUser>): Promise<LMSUser> {
    try {
      const userData = {
        user: {
          name: `${user.firstName} ${user.lastName}`,
          short_name: user.firstName,
          sortable_name: `${user.lastName}, ${user.firstName}`,
          email: user.email
        }
      };

      const response = await this.makeRequest('POST', '/api/v1/accounts/self/users', userData);
      return this.mapCanvasUser(response);
    } catch (error) {
      this.handleError(error, 'createUser');
    }
  }

  async updateUser(userId: string, user: Partial<LMSUser>): Promise<LMSUser> {
    try {
      const userData = {
        user: {
          name: user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : undefined,
          short_name: user.firstName,
          email: user.email
        }
      };

      const response = await this.makeRequest('PUT', `/api/v1/users/${userId}`, userData);
      return this.mapCanvasUser(response);
    } catch (error) {
      this.handleError(error, 'updateUser');
    }
  }

  async getCourses(): Promise<LMSCourse[]> {
    try {
      return await this.getAllPages(async (page, perPage) => {
        const response = await this.makeRequest('GET', 
          `/api/v1/courses?page=${page}&per_page=${perPage}&include[]=term`
        );
        
        const courses = response.map(this.mapCanvasCourse);
        return {
          data: courses,
          hasMore: response.length === perPage
        };
      });
    } catch (error) {
      this.handleError(error, 'getCourses');
    }
  }

  async getCourse(courseId: string): Promise<LMSCourse> {
    try {
      const response = await this.makeRequest('GET', `/api/v1/courses/${courseId}?include[]=term`);
      return this.mapCanvasCourse(response);
    } catch (error) {
      this.handleError(error, 'getCourse');
    }
  }

  async createCourse(course: Partial<LMSCourse>): Promise<LMSCourse> {
    try {
      const courseData = {
        course: {
          name: course.name,
          course_code: course.code,
          start_at: course.startDate?.toISOString(),
          end_at: course.endDate?.toISOString(),
          is_public: course.isActive
        }
      };

      const response = await this.makeRequest('POST', '/api/v1/accounts/self/courses', courseData);
      return this.mapCanvasCourse(response);
    } catch (error) {
      this.handleError(error, 'createCourse');
    }
  }

  async updateCourse(courseId: string, course: Partial<LMSCourse>): Promise<LMSCourse> {
    try {
      const courseData = {
        course: {
          name: course.name,
          course_code: course.code,
          start_at: course.startDate?.toISOString(),
          end_at: course.endDate?.toISOString(),
          is_public: course.isActive
        }
      };

      const response = await this.makeRequest('PUT', `/api/v1/courses/${courseId}`, courseData);
      return this.mapCanvasCourse(response);
    } catch (error) {
      this.handleError(error, 'updateCourse');
    }
  }

  async getEnrollments(courseId: string): Promise<LMSEnrollment[]> {
    try {
      return await this.getAllPages(async (page, perPage) => {
        const response = await this.makeRequest('GET', 
          `/api/v1/courses/${courseId}/enrollments?page=${page}&per_page=${perPage}`
        );
        
        const enrollments = response.map(this.mapCanvasEnrollment);
        return {
          data: enrollments,
          hasMore: response.length === perPage
        };
      });
    } catch (error) {
      this.handleError(error, 'getEnrollments');
    }
  }

  async enrollUser(courseId: string, userId: string, role: string): Promise<LMSEnrollment> {
    try {
      const enrollmentData = {
        enrollment: {
          user_id: userId,
          type: this.mapRoleToCanvas(role),
          enrollment_state: 'active'
        }
      };

      const response = await this.makeRequest('POST', 
        `/api/v1/courses/${courseId}/enrollments`, enrollmentData
      );
      return this.mapCanvasEnrollment(response);
    } catch (error) {
      this.handleError(error, 'enrollUser');
    }
  }

  async unenrollUser(courseId: string, userId: string): Promise<void> {
    try {
      // First get the enrollment ID
      const enrollments = await this.getEnrollments(courseId);
      const enrollment = enrollments.find(e => e.userId === userId);
      
      if (!enrollment) {
        throw new Error('Enrollment not found');
      }

      await this.makeRequest('DELETE', 
        `/api/v1/courses/${courseId}/enrollments/${enrollment.userId}?task=delete`
      );
    } catch (error) {
      this.handleError(error, 'unenrollUser');
    }
  }

  async getAssignments(courseId: string): Promise<LMSAssignment[]> {
    try {
      return await this.getAllPages(async (page, perPage) => {
        const response = await this.makeRequest('GET', 
          `/api/v1/courses/${courseId}/assignments?page=${page}&per_page=${perPage}`
        );
        
        const assignments = response.map(this.mapCanvasAssignment);
        return {
          data: assignments,
          hasMore: response.length === perPage
        };
      });
    } catch (error) {
      this.handleError(error, 'getAssignments');
    }
  }

  async getAssignment(assignmentId: string): Promise<LMSAssignment> {
    try {
      const response = await this.makeRequest('GET', `/api/v1/courses/*/assignments/${assignmentId}`);
      return this.mapCanvasAssignment(response);
    } catch (error) {
      this.handleError(error, 'getAssignment');
    }
  }

  async createAssignment(assignment: Partial<LMSAssignment>): Promise<LMSAssignment> {
    try {
      const assignmentData = {
        assignment: {
          name: assignment.name,
          description: assignment.description,
          due_at: assignment.dueDate?.toISOString(),
          points_possible: assignment.maxGrade,
          published: assignment.isPublished
        }
      };

      const response = await this.makeRequest('POST', 
        `/api/v1/courses/${assignment.courseId}/assignments`, assignmentData
      );
      return this.mapCanvasAssignment(response);
    } catch (error) {
      this.handleError(error, 'createAssignment');
    }
  }

  async updateAssignment(assignmentId: string, assignment: Partial<LMSAssignment>): Promise<LMSAssignment> {
    try {
      const assignmentData = {
        assignment: {
          name: assignment.name,
          description: assignment.description,
          due_at: assignment.dueDate?.toISOString(),
          points_possible: assignment.maxGrade,
          published: assignment.isPublished
        }
      };

      const response = await this.makeRequest('PUT', 
        `/api/v1/courses/${assignment.courseId}/assignments/${assignmentId}`, assignmentData
      );
      return this.mapCanvasAssignment(response);
    } catch (error) {
      this.handleError(error, 'updateAssignment');
    }
  }

  async getGrades(assignmentId: string): Promise<LMSGrade[]> {
    try {
      // Canvas requires course ID, so we need to get it from the assignment
      const assignment = await this.getAssignment(assignmentId);
      
      return await this.getAllPages(async (page, perPage) => {
        const response = await this.makeRequest('GET', 
          `/api/v1/courses/${assignment.courseId}/assignments/${assignmentId}/submissions?page=${page}&per_page=${perPage}&include[]=grade`
        );
        
        const grades = response.map((submission: any) => this.mapCanvasGrade(submission, assignmentId));
        return {
          data: grades,
          hasMore: response.length === perPage
        };
      });
    } catch (error) {
      this.handleError(error, 'getGrades');
    }
  }

  async getGrade(assignmentId: string, userId: string): Promise<LMSGrade> {
    try {
      const assignment = await this.getAssignment(assignmentId);
      const response = await this.makeRequest('GET', 
        `/api/v1/courses/${assignment.courseId}/assignments/${assignmentId}/submissions/${userId}?include[]=grade`
      );
      return this.mapCanvasGrade(response, assignmentId);
    } catch (error) {
      this.handleError(error, 'getGrade');
    }
  }

  async setGrade(assignmentId: string, userId: string, grade: Partial<LMSGrade>): Promise<LMSGrade> {
    try {
      const assignment = await this.getAssignment(assignmentId);
      const gradeData = {
        submission: {
          posted_grade: grade.grade,
          comment: grade.comment ? {
            text_comment: grade.comment
          } : undefined
        }
      };

      const response = await this.makeRequest('PUT', 
        `/api/v1/courses/${assignment.courseId}/assignments/${assignmentId}/submissions/${userId}`, 
        gradeData
      );
      return this.mapCanvasGrade(response, assignmentId);
    } catch (error) {
      this.handleError(error, 'setGrade');
    }
  }

  async syncUsers(courseId?: string): Promise<SyncResult> {
    try {
      const users = await this.getUsers(courseId);
      return {
        operation: 'syncUsers',
        status: 'completed',
        recordsProcessed: users.length,
        recordsSucceeded: users.length,
        recordsFailed: 0
      };
    } catch (error) {
      return {
        operation: 'syncUsers',
        status: 'failed',
        recordsProcessed: 0,
        recordsSucceeded: 0,
        recordsFailed: 0,
        errors: [error.message]
      };
    }
  }

  async syncCourses(): Promise<SyncResult> {
    try {
      const courses = await this.getCourses();
      return {
        operation: 'syncCourses',
        status: 'completed',
        recordsProcessed: courses.length,
        recordsSucceeded: courses.length,
        recordsFailed: 0
      };
    } catch (error) {
      return {
        operation: 'syncCourses',
        status: 'failed',
        recordsProcessed: 0,
        recordsSucceeded: 0,
        recordsFailed: 0,
        errors: [error.message]
      };
    }
  }

  async syncEnrollments(courseId: string): Promise<SyncResult> {
    try {
      const enrollments = await this.getEnrollments(courseId);
      return {
        operation: 'syncEnrollments',
        status: 'completed',
        recordsProcessed: enrollments.length,
        recordsSucceeded: enrollments.length,
        recordsFailed: 0
      };
    } catch (error) {
      return {
        operation: 'syncEnrollments',
        status: 'failed',
        recordsProcessed: 0,
        recordsSucceeded: 0,
        recordsFailed: 0,
        errors: [error.message]
      };
    }
  }

  async syncAssignments(courseId: string): Promise<SyncResult> {
    try {
      const assignments = await this.getAssignments(courseId);
      return {
        operation: 'syncAssignments',
        status: 'completed',
        recordsProcessed: assignments.length,
        recordsSucceeded: assignments.length,
        recordsFailed: 0
      };
    } catch (error) {
      return {
        operation: 'syncAssignments',
        status: 'failed',
        recordsProcessed: 0,
        recordsSucceeded: 0,
        recordsFailed: 0,
        errors: [error.message]
      };
    }
  }

  async syncGrades(assignmentId: string): Promise<SyncResult> {
    try {
      const grades = await this.getGrades(assignmentId);
      return {
        operation: 'syncGrades',
        status: 'completed',
        recordsProcessed: grades.length,
        recordsSucceeded: grades.length,
        recordsFailed: 0
      };
    } catch (error) {
      return {
        operation: 'syncGrades',
        status: 'failed',
        recordsProcessed: 0,
        recordsSucceeded: 0,
        recordsFailed: 0,
        errors: [error.message]
      };
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.makeRequest('GET', '/api/v1/users/self');
      return true;
    } catch (error) {
      return false;
    }
  }

  // Canvas-specific mapping functions
  private mapCanvasUser(canvasUser: any): LMSUser {
    return {
      id: canvasUser.id.toString(),
      email: canvasUser.email || canvasUser.login_id,
      firstName: canvasUser.short_name || canvasUser.name?.split(' ')[0] || '',
      lastName: canvasUser.sortable_name?.split(',')[0] || canvasUser.name?.split(' ').slice(1).join(' ') || '',
      role: this.mapCanvasRole(canvasUser.enrollments?.[0]?.type || 'student'),
      isActive: canvasUser.workflow_state === 'active',
      metadata: {
        canvasId: canvasUser.id,
        loginId: canvasUser.login_id,
        sisUserId: canvasUser.sis_user_id,
        workflowState: canvasUser.workflow_state
      }
    };
  }

  private mapCanvasCourse(canvasCourse: any): LMSCourse {
    return {
      id: canvasCourse.id.toString(),
      name: canvasCourse.name,
      code: canvasCourse.course_code,
      description: canvasCourse.public_description,
      startDate: canvasCourse.start_at ? new Date(canvasCourse.start_at) : undefined,
      endDate: canvasCourse.end_at ? new Date(canvasCourse.end_at) : undefined,
      isActive: canvasCourse.workflow_state === 'available',
      metadata: {
        canvasId: canvasCourse.id,
        sisId: canvasCourse.sis_course_id,
        workflowState: canvasCourse.workflow_state,
        term: canvasCourse.term
      }
    };
  }

  private mapCanvasEnrollment(canvasEnrollment: any): LMSEnrollment {
    return {
      courseId: canvasEnrollment.course_id.toString(),
      userId: canvasEnrollment.user_id.toString(),
      role: this.mapCanvasRole(canvasEnrollment.type),
      status: canvasEnrollment.enrollment_state === 'active' ? 'active' : 'inactive',
      enrolledAt: canvasEnrollment.created_at ? new Date(canvasEnrollment.created_at) : undefined
    };
  }

  private mapCanvasAssignment(canvasAssignment: any): LMSAssignment {
    return {
      id: canvasAssignment.id.toString(),
      courseId: canvasAssignment.course_id?.toString(),
      name: canvasAssignment.name,
      description: canvasAssignment.description,
      dueDate: canvasAssignment.due_at ? new Date(canvasAssignment.due_at) : undefined,
      maxGrade: canvasAssignment.points_possible,
      isPublished: canvasAssignment.published,
      metadata: {
        canvasId: canvasAssignment.id,
        htmlUrl: canvasAssignment.html_url,
        submissionTypes: canvasAssignment.submission_types
      }
    };
  }

  private mapCanvasGrade(canvasSubmission: any, assignmentId: string): LMSGrade {
    return {
      assignmentId,
      userId: canvasSubmission.user_id.toString(),
      grade: parseFloat(canvasSubmission.score) || 0,
      maxGrade: parseFloat(canvasSubmission.points_possible) || 0,
      comment: canvasSubmission.submission_comments?.[0]?.comment,
      submittedAt: canvasSubmission.submitted_at ? new Date(canvasSubmission.submitted_at) : undefined
    };
  }

  private mapCanvasRole(canvasRole: string): 'student' | 'instructor' | 'admin' {
    switch (canvasRole?.toLowerCase()) {
      case 'teacherenrollment':
      case 'teacher':
        return 'instructor';
      case 'taenrollment':
      case 'ta':
        return 'instructor';
      case 'designerenrollment':
      case 'designer':
        return 'instructor';
      case 'observerenrollment':
      case 'observer':
        return 'student';
      case 'studentenrollment':
      case 'student':
      default:
        return 'student';
    }
  }

  private mapRoleToCanvas(role: string): string {
    switch (role.toLowerCase()) {
      case 'instructor':
      case 'teacher':
        return 'TeacherEnrollment';
      case 'ta':
      case 'assistant':
        return 'TaEnrollment';
      case 'observer':
        return 'ObserverEnrollment';
      case 'student':
      default:
        return 'StudentEnrollment';
    }
  }
}