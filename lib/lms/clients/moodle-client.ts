// Moodle LMS Client Implementation

import { BaseLMSClient } from '../base-lms-client';
import { 
  LMSUser, 
  LMSCourse, 
  LMSAssignment, 
  LMSEnrollment, 
  LMSGrade,
  SyncResult
} from '../types';

export class MoodleClient extends BaseLMSClient {
  private token?: string;

  async authenticate(): Promise<boolean> {
    try {
      if (!this.config.credentials.username || !this.config.credentials.password) {
        throw new Error('Moodle username and password are required');
      }

      const response = await fetch(`${this.config.baseUrl}/login/token.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          username: this.config.credentials.username,
          password: this.config.credentials.password,
          service: 'moodle_mobile_app'
        })
      });

      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }

      this.token = data.token;
      return true;
    } catch (error) {
      this.handleError(error, 'authenticate');
    }
  }

  async refreshToken(): Promise<string> {
    await this.authenticate();
    return this.token!;
  }

  protected async getAuthHeaders(): Promise<Record<string, string>> {
    return {};
  }

  private async callMoodleAPI(wsfunction: string, params: Record<string, any> = {}): Promise<any> {
    if (!this.token) {
      await this.authenticate();
    }

    const url = new URL(`${this.config.baseUrl}/webservice/rest/server.php`);
    url.searchParams.set('wstoken', this.token!);
    url.searchParams.set('wsfunction', wsfunction);
    url.searchParams.set('moodlewsrestformat', 'json');

    // Add parameters
    Object.entries(params).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((item, index) => {
          if (typeof item === 'object') {
            Object.entries(item).forEach(([subKey, subValue]) => {
              url.searchParams.set(`${key}[${index}][${subKey}]`, String(subValue));
            });
          } else {
            url.searchParams.set(`${key}[${index}]`, String(item));
          }
        });
      } else if (typeof value === 'object' && value !== null) {
        Object.entries(value).forEach(([subKey, subValue]) => {
          url.searchParams.set(`${key}[${subKey}]`, String(subValue));
        });
      } else {
        url.searchParams.set(key, String(value));
      }
    });

    const response = await fetch(url.toString(), {
      method: 'POST'
    });

    const data = await response.json();

    if (data.exception) {
      throw new Error(data.message || data.exception);
    }

    return data;
  }

  async getUsers(courseId?: string): Promise<LMSUser[]> {
    try {
      if (courseId) {
        const response = await this.callMoodleAPI('core_enrol_get_enrolled_users', {
          courseid: parseInt(courseId)
        });
        return response.map(this.mapMoodleUser);
      } else {
        const response = await this.callMoodleAPI('core_user_get_users');
        return response.users.map(this.mapMoodleUser);
      }
    } catch (error) {
      this.handleError(error, 'getUsers');
    }
  }

  async getUser(userId: string): Promise<LMSUser> {
    try {
      const response = await this.callMoodleAPI('core_user_get_users_by_field', {
        field: 'id',
        values: [parseInt(userId)]
      });
      
      if (!response || response.length === 0) {
        throw new Error('User not found');
      }
      
      return this.mapMoodleUser(response[0]);
    } catch (error) {
      this.handleError(error, 'getUser');
    }
  }

  async createUser(user: Partial<LMSUser>): Promise<LMSUser> {
    try {
      const userData = {
        username: user.email?.split('@')[0] || `user_${Date.now()}`,
        password: 'TempPassword123!', // Should be changed on first login
        firstname: user.firstName,
        lastname: user.lastName,
        email: user.email,
        auth: 'manual'
      };

      const response = await this.callMoodleAPI('core_user_create_users', {
        users: [userData]
      });

      if (response && response.length > 0) {
        return await this.getUser(response[0].id.toString());
      }
      
      throw new Error('Failed to create user');
    } catch (error) {
      this.handleError(error, 'createUser');
    }
  }

  async updateUser(userId: string, user: Partial<LMSUser>): Promise<LMSUser> {
    try {
      const userData = {
        id: parseInt(userId),
        firstname: user.firstName,
        lastname: user.lastName,
        email: user.email
      };

      await this.callMoodleAPI('core_user_update_users', {
        users: [userData]
      });

      return await this.getUser(userId);
    } catch (error) {
      this.handleError(error, 'updateUser');
    }
  }

  async getCourses(): Promise<LMSCourse[]> {
    try {
      const response = await this.callMoodleAPI('core_course_get_courses');
      return response.map(this.mapMoodleCourse);
    } catch (error) {
      this.handleError(error, 'getCourses');
    }
  }

  async getCourse(courseId: string): Promise<LMSCourse> {
    try {
      const response = await this.callMoodleAPI('core_course_get_courses_by_field', {
        field: 'id',
        value: parseInt(courseId)
      });
      
      if (!response.courses || response.courses.length === 0) {
        throw new Error('Course not found');
      }
      
      return this.mapMoodleCourse(response.courses[0]);
    } catch (error) {
      this.handleError(error, 'getCourse');
    }
  }

  async createCourse(course: Partial<LMSCourse>): Promise<LMSCourse> {
    try {
      const courseData = {
        fullname: course.name,
        shortname: course.code || course.name?.replace(/\s+/g, '_').toLowerCase(),
        summary: course.description || '',
        categoryid: 1, // Default category
        startdate: course.startDate ? Math.floor(course.startDate.getTime() / 1000) : undefined,
        enddate: course.endDate ? Math.floor(course.endDate.getTime() / 1000) : undefined,
        visible: course.isActive ? 1 : 0
      };

      const response = await this.callMoodleAPI('core_course_create_courses', {
        courses: [courseData]
      });

      if (response && response.length > 0) {
        return await this.getCourse(response[0].id.toString());
      }
      
      throw new Error('Failed to create course');
    } catch (error) {
      this.handleError(error, 'createCourse');
    }
  }

  async updateCourse(courseId: string, course: Partial<LMSCourse>): Promise<LMSCourse> {
    try {
      const courseData = {
        id: parseInt(courseId),
        fullname: course.name,
        shortname: course.code,
        summary: course.description,
        startdate: course.startDate ? Math.floor(course.startDate.getTime() / 1000) : undefined,
        enddate: course.endDate ? Math.floor(course.endDate.getTime() / 1000) : undefined,
        visible: course.isActive ? 1 : 0
      };

      await this.callMoodleAPI('core_course_update_courses', {
        courses: [courseData]
      });

      return await this.getCourse(courseId);
    } catch (error) {
      this.handleError(error, 'updateCourse');
    }
  }

  async getEnrollments(courseId: string): Promise<LMSEnrollment[]> {
    try {
      const response = await this.callMoodleAPI('core_enrol_get_enrolled_users', {
        courseid: parseInt(courseId)
      });
      
      return response.map((user: any) => this.mapMoodleEnrollment(user, courseId));
    } catch (error) {
      this.handleError(error, 'getEnrollments');
    }
  }

  async enrollUser(courseId: string, userId: string, role: string): Promise<LMSEnrollment> {
    try {
      const roleId = this.mapRoleToMoodle(role);
      
      const enrollmentData = {
        roleid: roleId,
        userid: parseInt(userId),
        courseid: parseInt(courseId)
      };

      await this.callMoodleAPI('enrol_manual_enrol_users', {
        enrolments: [enrollmentData]
      });

      return {
        courseId,
        userId,
        role,
        status: 'active',
        enrolledAt: new Date()
      };
    } catch (error) {
      this.handleError(error, 'enrollUser');
    }
  }

  async unenrollUser(courseId: string, userId: string): Promise<void> {
    try {
      await this.callMoodleAPI('enrol_manual_unenrol_users', {
        enrolments: [{
          userid: parseInt(userId),
          courseid: parseInt(courseId)
        }]
      });
    } catch (error) {
      this.handleError(error, 'unenrollUser');
    }
  }

  async getAssignments(courseId: string): Promise<LMSAssignment[]> {
    try {
      const response = await this.callMoodleAPI('mod_assign_get_assignments', {
        courseids: [parseInt(courseId)]
      });
      
      const assignments: LMSAssignment[] = [];
      if (response.courses && response.courses.length > 0) {
        response.courses[0].assignments.forEach((assignment: any) => {
          assignments.push(this.mapMoodleAssignment(assignment, courseId));
        });
      }
      
      return assignments;
    } catch (error) {
      this.handleError(error, 'getAssignments');
    }
  }

  async getAssignment(assignmentId: string): Promise<LMSAssignment> {
    try {
      const response = await this.callMoodleAPI('mod_assign_get_assignments', {
        assignmentids: [parseInt(assignmentId)]
      });
      
      if (!response.courses || response.courses.length === 0 || 
          !response.courses[0].assignments || response.courses[0].assignments.length === 0) {
        throw new Error('Assignment not found');
      }
      
      const assignment = response.courses[0].assignments[0];
      return this.mapMoodleAssignment(assignment, response.courses[0].id.toString());
    } catch (error) {
      this.handleError(error, 'getAssignment');
    }
  }

  async createAssignment(assignment: Partial<LMSAssignment>): Promise<LMSAssignment> {
    // Moodle doesn't have a direct API for creating assignments via web services
    // This would typically require admin privileges and course management
    throw new Error('Creating assignments via API is not supported in Moodle');
  }

  async updateAssignment(assignmentId: string, assignment: Partial<LMSAssignment>): Promise<LMSAssignment> {
    // Moodle doesn't have a direct API for updating assignments via web services
    throw new Error('Updating assignments via API is not supported in Moodle');
  }

  async getGrades(assignmentId: string): Promise<LMSGrade[]> {
    try {
      const response = await this.callMoodleAPI('mod_assign_get_grades', {
        assignmentids: [parseInt(assignmentId)]
      });
      
      const grades: LMSGrade[] = [];
      if (response.assignments && response.assignments.length > 0) {
        response.assignments[0].grades.forEach((grade: any) => {
          grades.push(this.mapMoodleGrade(grade, assignmentId));
        });
      }
      
      return grades;
    } catch (error) {
      this.handleError(error, 'getGrades');
    }
  }

  async getGrade(assignmentId: string, userId: string): Promise<LMSGrade> {
    try {
      const grades = await this.getGrades(assignmentId);
      const grade = grades.find(g => g.userId === userId);
      
      if (!grade) {
        throw new Error('Grade not found');
      }
      
      return grade;
    } catch (error) {
      this.handleError(error, 'getGrade');
    }
  }

  async setGrade(assignmentId: string, userId: string, grade: Partial<LMSGrade>): Promise<LMSGrade> {
    try {
      const gradeData = {
        assignmentid: parseInt(assignmentId),
        userid: parseInt(userId),
        grade: grade.grade,
        attemptnumber: -1, // Latest attempt
        addattempt: false,
        workflowstate: 'released',
        plugindata: {
          assignfeedbackcomments_editor: {
            text: grade.comment || '',
            format: 1
          }
        }
      };

      await this.callMoodleAPI('mod_assign_save_grade', gradeData);
      
      return await this.getGrade(assignmentId, userId);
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
      await this.callMoodleAPI('core_webservice_get_site_info');
      return true;
    } catch (error) {
      return false;
    }
  }

  // Moodle-specific mapping functions
  private mapMoodleUser(moodleUser: any): LMSUser {
    return {
      id: moodleUser.id.toString(),
      email: moodleUser.email,
      firstName: moodleUser.firstname,
      lastName: moodleUser.lastname,
      role: this.mapMoodleRole(moodleUser.roles?.[0]?.shortname || 'student'),
      isActive: !moodleUser.suspended,
      metadata: {
        moodleId: moodleUser.id,
        username: moodleUser.username,
        idnumber: moodleUser.idnumber,
        department: moodleUser.department,
        institution: moodleUser.institution
      }
    };
  }

  private mapMoodleCourse(moodleCourse: any): LMSCourse {
    return {
      id: moodleCourse.id.toString(),
      name: moodleCourse.fullname,
      code: moodleCourse.shortname,
      description: moodleCourse.summary,
      startDate: moodleCourse.startdate ? new Date(moodleCourse.startdate * 1000) : undefined,
      endDate: moodleCourse.enddate ? new Date(moodleCourse.enddate * 1000) : undefined,
      isActive: moodleCourse.visible === 1,
      metadata: {
        moodleId: moodleCourse.id,
        categoryId: moodleCourse.categoryid,
        idnumber: moodleCourse.idnumber,
        format: moodleCourse.format
      }
    };
  }

  private mapMoodleEnrollment(moodleUser: any, courseId: string): LMSEnrollment {
    const role = moodleUser.roles?.[0]?.shortname || 'student';
    return {
      courseId,
      userId: moodleUser.id.toString(),
      role: this.mapMoodleRole(role),
      status: 'active',
      enrolledAt: moodleUser.firstaccess ? new Date(moodleUser.firstaccess * 1000) : undefined
    };
  }

  private mapMoodleAssignment(moodleAssignment: any, courseId: string): LMSAssignment {
    return {
      id: moodleAssignment.id.toString(),
      courseId,
      name: moodleAssignment.name,
      description: moodleAssignment.intro,
      dueDate: moodleAssignment.duedate ? new Date(moodleAssignment.duedate * 1000) : undefined,
      maxGrade: moodleAssignment.grade,
      isPublished: true, // Moodle assignments are published when visible
      metadata: {
        moodleId: moodleAssignment.id,
        allowsubmissionsfromdate: moodleAssignment.allowsubmissionsfromdate,
        cutoffdate: moodleAssignment.cutoffdate,
        submissiondrafts: moodleAssignment.submissiondrafts
      }
    };
  }

  private mapMoodleGrade(moodleGrade: any, assignmentId: string): LMSGrade {
    return {
      assignmentId,
      userId: moodleGrade.userid.toString(),
      grade: parseFloat(moodleGrade.grade) || 0,
      maxGrade: parseFloat(moodleGrade.grademax) || 0,
      comment: moodleGrade.plugindata?.assignfeedbackcomments_editor?.text,
      submittedAt: moodleGrade.timemodified ? new Date(moodleGrade.timemodified * 1000) : undefined
    };
  }

  private mapMoodleRole(moodleRole: string): 'student' | 'instructor' | 'admin' {
    switch (moodleRole?.toLowerCase()) {
      case 'editingteacher':
      case 'teacher':
        return 'instructor';
      case 'manager':
      case 'coursecreator':
        return 'admin';
      case 'student':
      default:
        return 'student';
    }
  }

  private mapRoleToMoodle(role: string): number {
    // Default Moodle role IDs (may vary by installation)
    switch (role.toLowerCase()) {
      case 'instructor':
      case 'teacher':
        return 3; // editingteacher
      case 'admin':
      case 'manager':
        return 1; // manager
      case 'student':
      default:
        return 5; // student
    }
  }
}