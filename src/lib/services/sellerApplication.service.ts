import { BaseService } from './base.service';
import SellerApplication, { ISellerApplication } from '../models/sellerApplication.model';
import { UserService } from './user.service';
import { SellerApplicationStatus, UserRole } from '../models';

export class SellerApplicationService extends BaseService<ISellerApplication> {
  private userService: UserService;

  constructor() {
    super(SellerApplication, 'sellerApplications');
    this.userService = new UserService();
  }

  /**
   * Submit a new seller application
   */
  async submitApplication(applicationData: {
    userId: string;
    businessName: string;
    businessType: string;
    firstName: string;
    lastName: string;
    email: string;
    mobileNumber: string;
    gstNumber: string;
    panNumber: string;
    address: string;
  }, userRole: UserRole, userId: string): Promise<ISellerApplication> {
    // Check if user already has an application
    const existingApplication = await SellerApplication.findOne({ userId: applicationData.userId });
    if (existingApplication) {
      throw new Error('You already have an application in progress');
    }

    // Create a new seller application
    return await this.create({
      ...applicationData,
      status: SellerApplicationStatus.PENDING,
    }, userRole, userId);
  }

  /**
   * Approve a seller application and convert the user to admin role
   */
  async approveApplication(applicationId: string, tag: string, userRole: UserRole, userId: string): Promise<ISellerApplication | null> {
    // Only company users can approve applications
    if (userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Only company users can approve applications');
    }

    // Get the application
    const application = await this.findById(applicationId, userRole, userId);
    if (!application) {
      throw new Error('Application not found');
    }

    // Update the application status
    const updatedApplication = await SellerApplication.findByIdAndUpdate(
      applicationId,
      {
        status: SellerApplicationStatus.APPROVED,
        approvedAt: new Date(),
        tag: tag
      },
      { new: true }
    );

    // Convert the user to admin role
    if (updatedApplication) {
      await this.userService.convertToAdmin(updatedApplication.userId.toString(), userRole);
    }

    return updatedApplication;
  }

  /**
   * Reject a seller application
   */
  async rejectApplication(applicationId: string, userRole: UserRole, userId: string): Promise<ISellerApplication | null> {
    // Only company users can reject applications
    if (userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Only company users can reject applications');
    }

    // Get the application
    const application = await this.findById(applicationId, userRole, userId);
    if (!application) {
      throw new Error('Application not found');
    }

    // Update the application status
    return await SellerApplication.findByIdAndUpdate(
      applicationId,
      {
        status: SellerApplicationStatus.REJECTED,
        rejectedAt: new Date()
      },
      { new: true }
    );
  }

  /**
   * Get all pending seller applications (for company admins)
   */
  async getPendingApplications(userRole: UserRole, userId: string): Promise<ISellerApplication[]> {
    // Only company users can see all pending applications
    if (userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Only company users can view all applications');
    }

    return await SellerApplication.find({ status: SellerApplicationStatus.PENDING });
  }

  /**
   * Get a user's own application
   */
  async getUserApplication(userId: string, userRole: UserRole, requestUserId: string): Promise<ISellerApplication | null> {
    // Users can only see their own applications, company users can see any
    if (userRole !== UserRole.COMPANY && userId !== requestUserId) {
      throw new Error('Access denied: Cannot view another user\'s application');
    }

    return await SellerApplication.findOne({ userId });
  }
}