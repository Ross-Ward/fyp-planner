'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { LecturerLayout } from '@/components/layouts/lecturer-layout';
import { AdvancedFeedback } from '@/components/lecturer/advanced-feedback';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function AdvancedFeedbackPage({ params }: { params: { id: string } }) {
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
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Advanced Feedback Tools</h1>
            <p className="text-muted-foreground">
              Comprehensive feedback and review system with collaboration features
            </p>
          </div>
        </div>

        <AdvancedFeedback submissionId={params.id} />
      </div>
    </LecturerLayout>
  );
}