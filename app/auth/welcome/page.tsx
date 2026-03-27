'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Loader2, CheckCircle, User, GraduationCap, Building } from 'lucide-react';

interface ProfileData {
  role: 'STUDENT' | 'LECTURER' | '';
  studentNumber?: string;
  employeeNumber?: string;
  department: string;
  program?: string;
  year?: string;
  title?: string;
}

export default function WelcomePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [profileData, setProfileData] = useState<ProfileData>({
    role: '',
    department: '',
  });

  useEffect(() => {
    if (status === 'loading') return;
    
    if (!session) {
      router.push('/auth/signin');
      return;
    }

    // Check if user already has a complete profile
    if (session.user?.role) {
      router.push('/dashboard');
    }
  }, [session, status, router]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfileData(prev => ({
      ...prev,
      [name]: value,
    }));
    setError('');
  };

  const handleSelectChange = (name: string, value: string) => {
    setProfileData(prev => ({
      ...prev,
      [name]: value,
    }));
    setError('');
  };

  const validateStep = (step: number): string | null => {
    switch (step) {
      case 1:
        if (!profileData.role) return 'Please select your role';
        break;
      case 2:
        if (!profileData.department.trim()) return 'Department is required';
        if (profileData.role === 'STUDENT') {
          if (!profileData.studentNumber?.trim()) return 'Student number is required';
          if (!profileData.program?.trim()) return 'Program is required';
          if (!profileData.year?.trim()) return 'Year is required';
        }
        if (profileData.role === 'LECTURER') {
          if (!profileData.employeeNumber?.trim()) return 'Employee number is required';
          if (!profileData.title?.trim()) return 'Title is required';
        }
        break;
    }
    return null;
  };

  const handleNext = () => {
    const validationError = validateStep(currentStep);
    if (validationError) {
      setError(validationError);
      return;
    }
    setCurrentStep(prev => prev + 1);
    setError('');
  };

  const handleBack = () => {
    setCurrentStep(prev => prev - 1);
    setError('');
  };

  const handleSubmit = async () => {
    const validationError = validateStep(2);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/complete-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profileData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'Failed to complete profile');
      }

      // Redirect to dashboard
      router.push('/dashboard');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const progress = (currentStep / 2) * 100;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">
            Welcome, {session?.user?.name}!
          </CardTitle>
          <CardDescription className="text-center">
            Let's set up your profile to get started
          </CardDescription>
          <Progress value={progress} className="w-full" />
        </CardHeader>

        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="text-center">
                <User className="mx-auto h-12 w-12 text-primary mb-4" />
                <h3 className="text-lg font-semibold">What's your role?</h3>
                <p className="text-sm text-muted-foreground">
                  This helps us customize your experience
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Select your role</Label>
                <Select
                  value={profileData.role}
                  onValueChange={(value) => handleSelectChange('role', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose your role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="STUDENT">
                      <div className="flex items-center">
                        <GraduationCap className="mr-2 h-4 w-4" />
                        Student
                      </div>
                    </SelectItem>
                    <SelectItem value="LECTURER">
                      <div className="flex items-center">
                        <Building className="mr-2 h-4 w-4" />
                        Lecturer
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={handleNext} className="w-full">
                Continue
              </Button>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="text-center">
                <CheckCircle className="mx-auto h-12 w-12 text-primary mb-4" />
                <h3 className="text-lg font-semibold">Complete your profile</h3>
                <p className="text-sm text-muted-foreground">
                  Just a few more details to get you started
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Input
                    id="department"
                    name="department"
                    type="text"
                    required
                    value={profileData.department}
                    onChange={handleInputChange}
                    placeholder="e.g., Computer Science"
                    disabled={isLoading}
                  />
                </div>

                {profileData.role === 'STUDENT' && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="studentNumber">Student Number</Label>
                      <Input
                        id="studentNumber"
                        name="studentNumber"
                        type="text"
                        required
                        value={profileData.studentNumber || ''}
                        onChange={handleInputChange}
                        placeholder="STU123456"
                        disabled={isLoading}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="program">Program</Label>
                        <Input
                          id="program"
                          name="program"
                          type="text"
                          required
                          value={profileData.program || ''}
                          onChange={handleInputChange}
                          placeholder="Computer Science"
                          disabled={isLoading}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="year">Year</Label>
                        <Select
                          value={profileData.year || ''}
                          onValueChange={(value) => handleSelectChange('year', value)}
                          disabled={isLoading}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Year" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1">1st Year</SelectItem>
                            <SelectItem value="2">2nd Year</SelectItem>
                            <SelectItem value="3">3rd Year</SelectItem>
                            <SelectItem value="4">4th Year</SelectItem>
                            <SelectItem value="5">5th Year</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </>
                )}

                {profileData.role === 'LECTURER' && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="employeeNumber">Employee Number</Label>
                      <Input
                        id="employeeNumber"
                        name="employeeNumber"
                        type="text"
                        required
                        value={profileData.employeeNumber || ''}
                        onChange={handleInputChange}
                        placeholder="EMP123456"
                        disabled={isLoading}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="title">Title</Label>
                      <Select
                        value={profileData.title || ''}
                        onValueChange={(value) => handleSelectChange('title', value)}
                        disabled={isLoading}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select title" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Mr.">Mr.</SelectItem>
                          <SelectItem value="Ms.">Ms.</SelectItem>
                          <SelectItem value="Dr.">Dr.</SelectItem>
                          <SelectItem value="Prof.">Prof.</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}
              </div>

              <div className="flex space-x-2">
                <Button variant="outline" onClick={handleBack} className="flex-1">
                  Back
                </Button>
                <Button onClick={handleSubmit} disabled={isLoading} className="flex-1">
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Completing...
                    </>
                  ) : (
                    'Complete Setup'
                  )}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}