'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { LecturerLayout } from '@/components/layouts/lecturer-layout';
import { GradingInterface } from '@/components/lecturer/grading-interface';

export default function GradingPage({ params }: { params: { id: string } }) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    } else if (session?.user?.role !== 'LECTURER') {
      router.push('/dashboard');
    }
  }, [status, session, router]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!session || session.user.role !== 'LECTURER') {
    return null;
  }

  return (
    <LecturerLayout>
      <GradingInterface submissionId={params.id} />
    </LecturerLayout>
  );
}