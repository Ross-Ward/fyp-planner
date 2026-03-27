import { UserRole } from '../lib/generated/prisma';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      image?: string;
      role: UserRole;
      firstName: string;
      lastName: string;
      emailVerified: Date | null;
      student?: {
        id: string;
        studentNumber: string;
        program: string;
        year: string;
        department: string;
      } | null;
      lecturer?: {
        id: string;
        employeeNumber: string;
        department: string;
        title: string;
        specializations: any;
        maxStudents: number;
      } | null;
    };
  }

  interface User {
    id: string;
    email: string;
    name: string;
    image?: string;
    role: UserRole;
    firstName: string;
    lastName: string;
    emailVerified: Date | null;
    student?: {
      id: string;
      studentNumber: string;
      program: string;
      year: string;
      department: string;
    } | null;
    lecturer?: {
      id: string;
      employeeNumber: string;
      department: string;
      title: string;
      specializations: any;
      maxStudents: number;
    } | null;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role: UserRole;
    firstName: string;
    lastName: string;
    emailVerified: Date | null;
    student?: {
      id: string;
      studentNumber: string;
      program: string;
      year: string;
      department: string;
    } | null;
    lecturer?: {
      id: string;
      employeeNumber: string;
      department: string;
      title: string;
      specializations: any;
      maxStudents: number;
    } | null;
  }
}