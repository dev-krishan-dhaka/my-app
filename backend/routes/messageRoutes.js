const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const MessageLog = require('../models/MessageLog');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');
const { Sequelize } = require('sequelize');

// POST /api/messages/send - Send message
router.post('/send', protect, async (req, res) => {
  try {
    const { receiverId, message } = req.body;
    const senderId = req.user.id;

    if (!receiverId || !message) {
      return res.status(400).json({ message: 'receiverId and message are required' });
    }

    // Create message
    const newMessage = await Message.create({
      senderId,
      receiverId,
      message,
      isRead: false
    });

    // Create message log
    await MessageLog.create({
      messageId: newMessage.id,
      action: 'sent',
      details: null
    });

    // Fetch message with sender info
    const messageWithSender = await Message.findByPk(newMessage.id, {
      include: [
        { model: User, as: 'sender', attributes: { exclude: ['password'] } },
        { model: User, as: 'receiver', attributes: { exclude: ['password'] } }
      ]
    });

    res.status(201).json(messageWithSender);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/messages/:userId - Get conversation with specific user
router.get('/:userId', protect, async (req, res) => {
  try {
    const loggedInUserId = req.user.id;
    const otherUserId = parseInt(req.params.userId);

    const messages = await Message.findAll({
      where: {
        [Sequelize.Op.or]: [
          { senderId: loggedInUserId, receiverId: otherUserId },
          { senderId: otherUserId, receiverId: loggedInUserId }
        ]
      },
      include: [
        { model: User, as: 'sender', attributes: { exclude: ['password'] } },
        { model: User, as: 'receiver', attributes: { exclude: ['password'] } }
      ],
      order: [['createdAt', 'ASC']]
    });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/messages/:messageId/read - Mark message as read
router.put('/:messageId/read', protect, async (req, res) => {
  try {
    const message = await Message.findByPk(req.params.messageId);

    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (message.receiverId !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized to mark this message as read' });
    }

    await message.update({ isRead: true });

    res.json({ message: 'Message marked as read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/messages - Get all conversations (inbox)
router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get latest message from each conversation
    const conversations = await Message.findAll({
      where: {
        [Sequelize.Op.or]: [
          { senderId: userId },
          { receiverId: userId }
        ]
      },
      include: [
        { model: User, as: 'sender', attributes: { exclude: ['password'] } },
        { model: User, as: 'receiver', attributes: { exclude: ['password'] } }
      ],
      order: [['createdAt', 'DESC']],
      subQuery: false
    });

    // Group by conversation partner and get latest message
    const conversationMap = {};
    conversations.forEach(msg => {
      const otherUserId = msg.senderId === userId ? msg.receiverId : msg.senderId;
      const otherUser = msg.senderId === userId ? msg.receiver : msg.sender;
      
      if (!conversationMap[otherUserId]) {
        conversationMap[otherUserId] = {
          otherUserId,
          otherUser,
          lastMessage: msg.message.substring(0, 50),
          lastMessageTime: msg.createdAt,
          isRead: msg.isRead
        };
      }
    });

    const conversationList = Object.values(conversationMap).sort((a, b) => 
      new Date(b.lastMessageTime) - new Date(a.lastMessageTime)
    );

    res.json(conversationList);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/messages/:messageId - Delete message
router.delete('/:messageId', protect, async (req, res) => {
  try {
    const message = await Message.findByPk(req.params.messageId);

    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (message.senderId !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized to delete this message' });
    }

    // Create delete log before deleting
    await MessageLog.create({
      messageId: message.id,
      action: 'deleted',
      details: null
    });

    // Hard delete
    await message.destroy();

    res.json({ message: 'Message deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/messages/:messageId/read - Mark message as read
router.put('/:messageId/read', protect, async (req, res) => {
  try {
    const message = await Message.findByPk(req.params.messageId);

    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (message.receiverId !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await message.update({ isRead: true });

    // Create read log
    await MessageLog.create({
      messageId: message.id,
      action: 'read',
      details: null
    });

    res.json({ message: 'Message marked as read' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
