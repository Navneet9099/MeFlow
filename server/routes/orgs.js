import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import Organization from '../models/Organization.js';
import User from '../models/User.js';
import Task from '../models/Task.js';
import { sendInviteEmail } from '../services/emailService.js';

const router = express.Router();

router.use(verifyFirebaseToken);

// POST /api/orgs - create org (creator becomes admin)
router.post('/', async (req, res) => {
  try {
    const { name, description } = req.body;
    const mongoId = req.user.mongoId;

    if (!name) {
      return res.status(400).json({ error: 'Organization name is required' });
    }

    if (!mongoId) {
      return res.status(400).json({ error: 'User is not registered in DB' });
    }

    // Generate unique invite token
    const inviteToken = uuidv4();

    const org = new Organization({
      name,
      description: description || '',
      adminId: mongoId,
      members: [{ userId: mongoId, role: 'admin', joinedAt: new Date() }],
      inviteToken
    });

    await org.save();

    // Link org to the creator user profile
    await User.findByIdAndUpdate(mongoId, {
      $addToSet: { orgIds: org._id }
    });

    res.status(201).json({ success: true, org });
  } catch (error) {
    console.error('Error creating organization:', error);
    res.status(500).json({ error: 'Failed to create organization' });
  }
});

// GET /api/orgs - get all orgs for logged-in user
router.get('/', async (req, res) => {
  try {
    const mongoId = req.user.mongoId;
    if (!mongoId) {
      return res.status(400).json({ error: 'User is not registered in DB' });
    }

    // Find orgs where this user is a member
    const orgs = await Organization.find({
      'members.userId': mongoId
    }).populate('adminId', 'name email').populate('members.userId', 'name email photoURL').lean();

    res.json({ success: true, orgs });
  } catch (error) {
    console.error('Error fetching organizations:', error);
    res.status(500).json({ error: 'Failed to fetch organizations' });
  }
});

// GET /api/orgs/join/:token - join org via invite token (adds user to members)
router.get('/join/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const mongoId = req.user.mongoId;

    if (!mongoId) {
      return res.status(400).json({ error: 'User is not registered in DB' });
    }

    const org = await Organization.findOne({ inviteToken: token });
    if (!org) {
      return res.status(404).json({ error: 'Invalid invitation link or organization not found' });
    }

    const isAlreadyMember = org.members.some(m => m.userId.toString() === mongoId.toString());
    
    if (!isAlreadyMember) {
      org.members.push({
        userId: mongoId,
        role: 'member',
        joinedAt: new Date()
      });
      await org.save();

      await User.findByIdAndUpdate(mongoId, {
        $addToSet: { orgIds: org._id }
      });
    }

    res.json({ 
      success: true, 
      message: `Successfully joined ${org.name}`,
      orgName: org.name,
      orgId: org._id
    });
  } catch (error) {
    console.error('Error joining organization:', error);
    res.status(500).json({ error: 'Failed to join organization' });
  }
});

// GET /api/orgs/:id - get single org with members + tasks
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const mongoId = req.user.mongoId;

    const org = await Organization.findById(id)
      .populate('members.userId', 'name email photoURL')
      .populate('adminId', 'name email photoURL');

    if (!org) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    // Security check: Verify that user is a member of the org
    const isMember = org.members.some(m => m.userId._id.toString() === mongoId.toString());
    if (!isMember) {
      return res.status(403).json({ error: 'Unauthorized to view this organization' });
    }

    // Fetch tasks for the organization
    const tasks = await Task.find({ orgId: id })
      .populate('assignedTo', 'name email photoURL')
      .populate('createdBy', 'name email photoURL')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, org, tasks });
  } catch (error) {
    console.error('Error fetching organization details:', error);
    res.status(500).json({ error: 'Failed to fetch organization details' });
  }
});

// POST /api/orgs/:id/invite - send invite email to a given email address
router.post('/:id/invite', async (req, res) => {
  try {
    const { id } = req.params;
    const { email } = req.body;
    const mongoId = req.user.mongoId;

    if (!email) {
      return res.status(400).json({ error: 'Invitee email address is required' });
    }

    const org = await Organization.findById(id);
    if (!org) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    // Verify if user is in org to invite others
    const isMember = org.members.some(m => m.userId.toString() === mongoId.toString());
    if (!isMember) {
      return res.status(403).json({ error: 'Unauthorized to invite members to this organization' });
    }

    // Build the invitation accept link
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const inviteLink = `${clientUrl}/join/${org.inviteToken}`;

    // Send the email
    await sendInviteEmail(email, org.name, inviteLink);

    res.json({ success: true, message: `Invite email dispatched successfully to ${email}` });
  } catch (error) {
    console.error('Error sending invite email:', error);
    res.status(500).json({ error: 'Failed to dispatch invite email' });
  }
});

// DELETE /api/orgs/:id/member/:userId - admin removes a member
router.delete('/:id/member/:userId', async (req, res) => {
  try {
    const { id, userId } = req.params;
    const mongoId = req.user.mongoId;

    const org = await Organization.findById(id);
    if (!org) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    // Check if request is sent by org admin
    if (org.adminId.toString() !== mongoId.toString()) {
      return res.status(403).json({ error: 'Admin role is required to remove members' });
    }

    // Cannot remove yourself (admin)
    if (userId.toString() === mongoId.toString()) {
      return res.status(400).json({ error: 'Cannot remove the admin from the organization' });
    }

    // Remove user from org members array
    org.members = org.members.filter(m => m.userId.toString() !== userId.toString());
    await org.save();

    // Remove org ID from user profile orgIds array
    await User.findByIdAndUpdate(userId, {
      $pull: { orgIds: id }
    });

    // Unassign tasks of this user under this org
    await Task.updateMany(
      { orgId: id, assignedTo: userId },
      { $set: { assignedTo: null } }
    );

    res.json({ success: true, message: 'Member successfully removed' });
  } catch (error) {
    console.error('Error removing organization member:', error);
    res.status(500).json({ error: 'Failed to remove member' });
  }
});

export default router;
