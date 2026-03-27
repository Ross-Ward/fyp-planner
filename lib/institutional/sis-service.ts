// Student Information System (SIS) Integration Service

import { InstitutionalSystemConfig, SyncResult, IntegrationError } from '../integrations/calendar/types';
import { prisma } from '../prisma';

export interface SISStudent {
  id: string;
  studentNumber: string;
  email: string;
  firstName: string;
  lastName: string;
  program: string;
  year: string;
  department: string;
  enrollmentDate: Date;
  graduationDate?: Date;
  gpa?: number;
  status: 'active' | 'inactive' | 'graduated' | 'withdrawn';
  metadata?: Record<string, any>;
}

export interface SISCourse {
  id: string;
  code: string;
  name: string;
  description?: string;
  credits: number;
  department: string;
  semester: string;
  year: number;
  instructorId?: string;
  enrollmentLimit?: number;
  metadata?: Record<string, any>;
}

export interface SISEnrollment {
  studentId: string;
  courseId: string;
  semester: string;
  year: number;
  grade?: string;
  status: 'enrolled' | 'completed' | 'withdrawn' | 'failed';
  enrollmentDate: Date;
  completionDate?: Date;
}

export class SISService {
  private config: InstitutionalSystemConfig;

  constructor(config: InstitutionalSystemConfig) {
    this.config = config;
  }

  /**
   * Sync students from SIS
   */
  async syncStudents(): Promise<SyncResult> {
    try {
      const students = await this.getStudents();
      
      let succeeded = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const sisStudent of students) {
        try {
          await this.upsertStudent(sisStudent);
          succeeded++;
        } catch (error) {
          failed++;
          errors.push(`Failed to sync student ${sisStudent.studentNumber}: ${error.message}`);
        }
      }

      return {
        operation: 'syncStudents',
        status: failed === 0 ? 'completed' : (succeeded > 0 ? 'partial' : 'failed'),
        recordsProcessed: students.length,
        recordsSucceeded: succeeded,
        recordsFailed: failed,
        errors: errors.length > 0 ? errors : undefined
      };
    } catch (error) {
      throw new IntegrationError(`Student sync failed: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Sync courses from SIS
   */
  async syncCourses(): Promise<SyncResult> {
    try {
      const courses = await this.getCourses();
      
      let succeeded = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const sisCourse of courses) {
        try {
          await this.upsertCourse(sisCourse);
          succeeded++;
        } catch (error) {
          failed++;
          errors.push(`Failed to sync course ${sisCourse.code}: ${error.message}`);
        }
      }

      return {
        operation: 'syncCourses',
        status: failed === 0 ? 'completed' : (succeeded > 0 ? 'partial' : 'failed'),
        recordsProcessed: courses.length,
        recordsSucceeded: succeeded,
        recordsFailed: failed,
        errors: errors.length > 0 ? errors : undefined
      };
    } catch (error) {
      throw new IntegrationError(`Course sync failed: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Sync enrollments from SIS
   */
  async syncEnrollments(): Promise<SyncResult> {
    try {
      const enrollments = await this.getEnrollments();
      
      let succeeded = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const enrollment of enrollments) {
        try {
          await this.upsertEnrollment(enrollment);
          succeeded++;
        } catch (error) {
          failed++;
          errors.push(`Failed to sync enrollment ${enrollment.studentId}-${enrollment.courseId}: ${error.message}`);
        }
      }

      return {
        operation: 'syncEnrollments',
        status: failed === 0 ? 'completed' : (succeeded > 0 ? 'partial' : 'failed'),
        recordsProcessed: enrollments.length,
        recordsSucceeded: succeeded,
        recordsFailed: failed,
        errors: errors.length > 0 ? errors : undefined
      };
    } catch (error) {
      throw new IntegrationError(`Enrollment sync failed: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Get students from SIS
   */
  private async getStudents(): Promise<SISStudent[]> {
    const response = await this.makeRequest('GET', '/students');
    return response.students || response.data || response;
  }

  /**
   * Get courses from SIS
   */
  private async getCourses(): Promise<SISCourse[]> {
    const response = await this.makeRequest('GET', '/courses');
    return response.courses || response.data || response;
  }

  /**
   * Get enrollments from SIS
   */
  private async getEnrollments(): Promise<SISEnrollment[]> {
    const response = await this.makeRequest('GET', '/enrollments');
    return response.enrollments || response.data || response;
  }

  /**
   * Get student by ID
   */
  async getStudent(studentId: string): Promise<SISStudent | null> {
    try {
      const response = await this.makeRequest('GET', `/students/${studentId}`);
      return response.student || response.data || response;
    } catch (error) {
      if (error.statusCode === 404) return null;
      throw error;
    }
  }

  /**
   * Update student grades
   */
  async updateGrades(studentId: string, courseId: string, grade: string): Promise<void> {
    await this.makeRequest('PUT', `/students/${studentId}/courses/${courseId}/grade`, {
      grade
    });
  }

  /**
   * Get student transcript
   */
  async getTranscript(studentId: string): Promise<any> {
    const response = await this.makeRequest('GET', `/students/${studentId}/transcript`);
    return response.transcript || response.data || response;
  }

  /**
   * Test SIS connection
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.makeRequest('GET', '/health');
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Make authenticated request to SIS API
   */
  private async makeRequest(method: string, endpoint: string, data?: any): Promise<any> {
    const url = `${this.config.baseUrl}${endpoint}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };

    // Add authentication headers
    if (this.config.credentials.apiKey) {
      headers['Authorization'] = `Bearer ${this.config.credentials.apiKey}`;
    } else if (this.config.credentials.username && this.config.credentials.password) {
      headers['Authorization'] = `Basic ${Buffer.from(`${this.config.credentials.username}:${this.config.credentials.password}`).toString('base64')}`;
    }

    const response = await fetch(url, {
      method,
      headers,
      body: data ? JSON.stringify(data) : undefined
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const error = new IntegrationError(`SIS API error: ${response.status} ${response.statusText}`) as IntegrationError;
      error.statusCode = response.status;
      error.details = errorData;
      throw error;
    }

    return await response.json();
  }

  /**
   * Upsert student in our database
   */
  private async upsertStudent(sisStudent: SISStudent): Promise<void> {
    // Find or create user
    let user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: sisStudent.email },
          {
            student: {
              studentNumber: sisStudent.studentNumber
            }
          }
        ]
      }
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: sisStudent.email,
          firstName: sisStudent.firstName,
          lastName: sisStudent.lastName,
          role: 'STUDENT',
          emailVerified: new Date()
        }
      });
    }

    // Upsert student record
    await prisma.student.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        studentNumber: sisStudent.studentNumber,
        program: sisStudent.program,
        year: sisStudent.year,
        department: sisStudent.department,
        enrollmentDate: sisStudent.enrollmentDate,
        graduationDate: sisStudent.graduationDate,
        gpa: sisStudent.gpa
      },
      update: {
        program: sisStudent.program,
        year: sisStudent.year,
        department: sisStudent.department,
        graduationDate: sisStudent.graduationDate,
        gpa: sisStudent.gpa
      }
    });
  }

  /**
   * Upsert course in our database
   */
  private async upsertCourse(sisCourse: SISCourse): Promise<void> {
    // For now, we'll store course information in the metadata
    // In a full implementation, you might have a separate Course model
    await prisma.systemSetting.upsert({
      where: { key: `sis_course_${sisCourse.id}` },
      create: {
        key: `sis_course_${sisCourse.id}`,
        value: {
          id: sisCourse.id,
          code: sisCourse.code,
          name: sisCourse.name,
          description: sisCourse.description,
          credits: sisCourse.credits,
          department: sisCourse.department,
          semester: sisCourse.semester,
          year: sisCourse.year,
          instructorId: sisCourse.instructorId,
          enrollmentLimit: sisCourse.enrollmentLimit,
          metadata: sisCourse.metadata
        }
      },
      update: {
        value: {
          id: sisCourse.id,
          code: sisCourse.code,
          name: sisCourse.name,
          description: sisCourse.description,
          credits: sisCourse.credits,
          department: sisCourse.department,
          semester: sisCourse.semester,
          year: sisCourse.year,
          instructorId: sisCourse.instructorId,
          enrollmentLimit: sisCourse.enrollmentLimit,
          metadata: sisCourse.metadata
        }
      }
    });
  }

  /**
   * Upsert enrollment in our database
   */
  private async upsertEnrollment(enrollment: SISEnrollment): Promise<void> {
    // Store enrollment information in system settings
    // In a full implementation, you might have a separate Enrollment model
    await prisma.systemSetting.upsert({
      where: { key: `sis_enrollment_${enrollment.studentId}_${enrollment.courseId}` },
      create: {
        key: `sis_enrollment_${enrollment.studentId}_${enrollment.courseId}`,
        value: {
          studentId: enrollment.studentId,
          courseId: enrollment.courseId,
          semester: enrollment.semester,
          year: enrollment.year,
          grade: enrollment.grade,
          status: enrollment.status,
          enrollmentDate: enrollment.enrollmentDate.toISOString(),
          completionDate: enrollment.completionDate?.toISOString()
        }
      },
      update: {
        value: {
          studentId: enrollment.studentId,
          courseId: enrollment.courseId,
          semester: enrollment.semester,
          year: enrollment.year,
          grade: enrollment.grade,
          status: enrollment.status,
          enrollmentDate: enrollment.enrollmentDate.toISOString(),
          completionDate: enrollment.completionDate?.toISOString()
        }
      }
    });
  }
}