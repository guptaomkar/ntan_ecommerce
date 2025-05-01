import bcrypt from 'bcryptjs';
import { BaseService } from './base.service';
import User, { IUser } from '../models/user.model';
import { UserRole } from '../models';

export class UserService extends BaseService<IUser> {
  constructor() {
    super(User, 'profile');
  }

  /**
   * Register a new user
   */
  async register(userData: {
    email: string;
    name: string;
    password: string;
    role?: UserRole;
  }): Promise<IUser> {
    // Check if user with this email already exists
    const existingUser = await User.findOne({ email: userData.email });
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(userData.password, salt);

    // Create a new user with hashed password
    const user = new User({
      email: userData.email,
      name: userData.name,
      password: hashedPassword,
      role: userData.role || UserRole.USER,
      isEmailVerified: false, // Default to false until email is verified
    });

    return await user.save();
  }

  /**
   * Authenticate a user using email and password
   */
  async login(email: string, password: string): Promise<IUser | null> {
    // Find the user by email
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return null;
    }

    // Check if password matches
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    // Don't return the password
    user.password = undefined as any;
    
    return user;
  }

  /**
   * Update a user's role
   */
  async updateRole(userId: string, newRole: UserRole, currentUserRole: UserRole, currentUserId: string): Promise<IUser | null> {
    // Only company role or the same user can update roles
    if (currentUserRole !== UserRole.COMPANY && currentUserId !== userId) {
      throw new Error('Access denied: Cannot update user role');
    }

    // Company users can set any role, but regular users can only become sellers
    if (currentUserRole !== UserRole.COMPANY && newRole === UserRole.COMPANY) {
      throw new Error('Access denied: Cannot assign company role');
    }

    return await User.findByIdAndUpdate(
      userId,
      { role: newRole },
      { new: true }
    );
  }

  /**
   * Convert a regular user to an admin (seller) after application approval
   */
  async convertToAdmin(userId: string, currentUserRole: UserRole): Promise<IUser | null> {
    // Only company role can approve sellers
    if (currentUserRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Only company users can approve sellers');
    }

    return await this.updateRole(userId, UserRole.ADMIN, currentUserRole, '');
  }

  /**
   * Get user profile including role-specific fields
   */
  async getProfile(userId: string, userRole: UserRole, requestingUserId: string): Promise<IUser | null> {
    // Use the base service method which already has permission checks
    const user = await this.findById(userId, userRole, requestingUserId);
    
    // Don't return the password in any case
    if (user) {
      user.password = undefined as any;
    }
    
    return user;
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, profileData: Partial<IUser>, userRole: UserRole, requestingUserId: string): Promise<IUser | null> {
    // Check if user is trying to update their own profile or has proper permissions
    if (userId !== requestingUserId && userRole !== UserRole.COMPANY) {
      throw new Error('Access denied: Cannot update another user profile');
    }

    // Prevent updating sensitive fields
    const allowedFields: (keyof IUser)[] = [
      'name',
      'phoneNumber',
      'profileInfo',
      'addresses',
    ];

    // Filter out fields that aren't allowed
    const sanitizedData: Partial<IUser> = {};
    for (const field of allowedFields) {
      if (field in profileData) {
        sanitizedData[field] = profileData[field];
      }
    }

    return await User.findByIdAndUpdate(userId, sanitizedData, { new: true });
  }
}