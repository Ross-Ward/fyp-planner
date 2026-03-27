'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { StudentLayout } from '@/components/layouts/student-layout';
import { LecturerLayout } from '@/components/layouts/lecturer-layout';
import { AdminLayout } from '@/components/layouts/admin-layout';
import { StudentDashboard } from '@/components/student/student-dashboard';
import { LecturerDashboard } from '@/components/lecturer/lecturer-dashboard';

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    }
  }, [status, router]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  // Render role-specific dashboard
  if (session.user.role === 'STUDENT') {
    return (
      <StudentLayout>
        <StudentDashboard />
      </StudentLayout>
    );
  }

  if (session.user.role === 'LECTURER') {
    return (
      <LecturerLayout>
        <LecturerDashboard />
      </LecturerLayout>
    );
  }

  if (session.user.role === 'ADMIN') {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg p-6">
            <h1 className="text-2xl font-bold mb-2">
              Welcome back, {session.user.firstName}!
            </h1>
            <p className="text-purple-100">
              Admin dashboard is under development. Coming soon!
            </p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return null;
}