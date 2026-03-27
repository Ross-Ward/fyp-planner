// LTI Launch Handler API

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../lib/prisma';
import { LMSManager } from '../../../../../lib/lms/lms-manager';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../auth/[...nextauth]/route';

const lmsManager = new LMSManager();

// POST /api/lms/lti/launch - Handle LTI launch requests
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const params: Record<string, string> = {};
    
    // Convert FormData to object
    for (const [key, value] of formData.entries()) {
      params[key] = value.toString();
    }

    // Validate required LTI parameters
    if (!params.oauth_consumer_key || !params.oauth_signature) {
      return NextResponse.json({ error: 'Invalid LTI request' }, { status: 400 });
    }

    // Find integration by LTI consumer key
    const integration = await prisma.lMSIntegration.findFirst({
      where: {
        ltiKey: params.oauth_consumer_key,
        isActive: true
      }
    });

    if (!integration) {
      return NextResponse.json({ error: 'Invalid consumer key' }, { status: 401 });
    }

    // Get LTI service and validate signature
    const ltiService = lmsManager.getLTIService(integration.id);
    if (!ltiService) {
      return NextResponse.json({ error: 'LTI not configured' }, { status: 500 });
    }

    const requestUrl = new URL(request.url);
    const isValidSignature = ltiService.validateLaunchRequest(params, requestUrl.toString());
    
    if (!isValidSignature) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    // Parse LTI launch request
    const launchRequest = ltiService.parseLaunchRequest(params);
    
    // Check LTI version compatibility
    if (!ltiService.isVersionSupported(launchRequest.lti_version)) {
      return NextResponse.json({ error: 'Unsupported LTI version' }, { status: 400 });
    }

    // Extract user and context information
    const userInfo = ltiService.extractUserInfo(launchRequest);
    const contextInfo = ltiService.extractContextInfo(launchRequest);

    // Find or create user
    let user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: userInfo.email },
          {
            ssoUsers: {
              some: {
                externalId: userInfo.externalId,
                provider: {
                  domain: integration.baseUrl
                }
              }
            }
          }
        ]
      }
    });

    if (!user && userInfo.email) {
      // Create new user from LTI launch
      const role = userInfo.roles.includes('instructor') ? 'LECTURER' : 'STUDENT';
      
      user = await prisma.user.create({
        data: {
          email: userInfo.email,
          firstName: userInfo.firstName,
          lastName: userInfo.lastName,
          role,
          emailVerified: new Date(), // Trust LMS verification
          avatar: userInfo.image
        }
      });

      // Create student or lecturer profile
      if (role === 'STUDENT') {
        await prisma.student.create({
          data: {
            userId: user.id,
            studentNumber: userInfo.externalId,
            program: 'Unknown', // Will be updated later
            year: 'Unknown',
            department: 'Unknown',
            enrollmentDate: new Date()
          }
        });
      } else if (role === 'LECTURER') {
        await prisma.lecturer.create({
          data: {
            userId: user.id,
            employeeNumber: userInfo.externalId,
            department: 'Unknown',
            title: 'Unknown'
          }
        });
      }
    }

    if (!user) {
      return NextResponse.json({ error: 'Unable to create or find user' }, { status: 400 });
    }

    // Create or update SSO user record
    await prisma.sSOUser.upsert({
      where: {
        providerId_externalId: {
          providerId: integration.id, // Using integration as SSO provider
          externalId: userInfo.externalId
        }
      },
      create: {
        providerId: integration.id,
        userId: user.id,
        externalId: userInfo.externalId,
        attributes: {
          roles: userInfo.roles,
          contextId: contextInfo.contextId,
          resourceLinkId: contextInfo.resourceLinkId,
          launchData: params
        },
        lastLoginAt: new Date()
      },
      update: {
        attributes: {
          roles: userInfo.roles,
          contextId: contextInfo.contextId,
          resourceLinkId: contextInfo.resourceLinkId,
          launchData: params
        },
        lastLoginAt: new Date()
      }
    });

    // Find or create course if context is provided
    let course = null;
    if (contextInfo.contextId) {
      course = await prisma.lMSCourse.findFirst({
        where: {
          integrationId: integration.id,
          lmsId: contextInfo.contextId
        }
      });

      if (!course && contextInfo.contextTitle) {
        course = await prisma.lMSCourse.create({
          data: {
            integrationId: integration.id,
            lmsId: contextInfo.contextId,
            name: contextInfo.contextTitle,
            code: contextInfo.contextLabel,
            isActive: true,
            lastSyncAt: new Date()
          }
        });
      }
    }

    // Create assignment if resource link is provided
    let assignment = null;
    if (contextInfo.resourceLinkId && course) {
      assignment = await prisma.lMSAssignment.findFirst({
        where: {
          integrationId: integration.id,
          lmsId: contextInfo.resourceLinkId
        }
      });

      if (!assignment && contextInfo.resourceLinkTitle) {
        assignment = await prisma.lMSAssignment.create({
          data: {
            integrationId: integration.id,
            lmsId: contextInfo.resourceLinkId,
            courseId: course.id,
            name: contextInfo.resourceLinkTitle,
            description: contextInfo.resourceLinkDescription,
            isPublished: true,
            metadata: {
              outcomeServiceUrl: launchRequest.lis_outcome_service_url,
              sourcedId: launchRequest.lis_result_sourcedid,
              ltiLaunch: true
            },
            lastSyncAt: new Date()
          }
        });
      }
    }

    // Generate session token or redirect URL
    // For now, we'll redirect to the dashboard with LTI context
    const redirectUrl = new URL('/dashboard', requestUrl.origin);
    
    if (contextInfo.contextId) {
      redirectUrl.searchParams.set('lti_context', contextInfo.contextId);
    }
    
    if (contextInfo.resourceLinkId) {
      redirectUrl.searchParams.set('lti_resource', contextInfo.resourceLinkId);
    }

    // Set return URL if provided
    if (launchRequest.launch_presentation_return_url) {
      redirectUrl.searchParams.set('return_url', launchRequest.launch_presentation_return_url);
    }

    // Log successful LTI launch
    console.log('LTI launch successful:', {
      integrationId: integration.id,
      userId: user.id,
      contextId: contextInfo.contextId,
      resourceLinkId: contextInfo.resourceLinkId
    });

    // Return redirect response
    return NextResponse.redirect(redirectUrl.toString());
  } catch (error) {
    console.error('LTI launch failed:', error);
    return NextResponse.json(
      { error: 'LTI launch failed' },
      { status: 500 }
    );
  }
}