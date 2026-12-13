const mongoose = require('mongoose');
const StudyTask = require('../models/StudyTask');

const priorities = ['High', 'Medium', 'Low'];

function getTaskFields(body, isCreate = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be an object.' };
  }

  const fields = {};

  if (isCreate || Object.hasOwn(body, 'title')) {
    if (typeof body.title !== 'string' || body.title.trim() === '') {
      return { error: 'Task title is required.' };
    }

    fields.title = body.title.trim();
  }

  if (isCreate || Object.hasOwn(body, 'subject')) {
    if (typeof body.subject !== 'string' || body.subject.trim() === '') {
      return { error: 'Task subject is required.' };
    }

    fields.subject = body.subject.trim();
  }

  if (Object.hasOwn(body, 'dueDate')) {
    if (typeof body.dueDate !== 'string') {
      return { error: 'Due date must be a string.' };
    }

    fields.dueDate = body.dueDate;
  }

  if (Object.hasOwn(body, 'priority')) {
    if (!priorities.includes(body.priority)) {
      return { error: 'Priority must be High, Medium, or Low.' };
    }

    fields.priority = body.priority;
  }

  if (Object.hasOwn(body, 'description')) {
    if (typeof body.description !== 'string') {
      return { error: 'Description must be a string.' };
    }

    fields.description = body.description;
  }

  if (Object.hasOwn(body, 'completed')) {
    if (typeof body.completed !== 'boolean') {
      return { error: 'Completed must be true or false.' };
    }

    fields.completed = body.completed;
  }

  if (!isCreate && Object.keys(fields).length === 0) {
    return { error: 'Provide at least one valid task field to update.' };
  }

  return { fields };
}

async function createTask(req, res) {
  const { fields, error } = getTaskFields(req.body, true);

  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  try {
    const task = await StudyTask.create({
      ...fields,
      student: req.student._id,
    });

    return res.status(201).json({
      success: true,
      task,
    });
  } catch (createError) {
    console.error('Study task creation failed:', createError);
    return res.status(500).json({
      success: false,
      message: 'Unable to create study task.',
    });
  }
}

async function getTasks(req, res) {
  try {
    const tasks = await StudyTask.find({ student: req.student._id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      tasks,
    });
  } catch (error) {
    console.error('Study task retrieval failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve study tasks.',
    });
  }
}

async function updateTask(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid task ID.',
    });
  }

  const { fields, error } = getTaskFields(req.body);

  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  try {
    const task = await StudyTask.findOneAndUpdate(
      { _id: req.params.id, student: req.student._id },
      { $set: fields },
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Study task not found.',
      });
    }

    return res.status(200).json({
      success: true,
      task,
    });
  } catch (updateError) {
    console.error('Study task update failed:', updateError);
    return res.status(500).json({
      success: false,
      message: 'Unable to update study task.',
    });
  }
}

async function deleteTask(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid task ID.',
    });
  }

  try {
    const task = await StudyTask.findOneAndDelete({
      _id: req.params.id,
      student: req.student._id,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Study task not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Study task deleted successfully.',
    });
  } catch (deleteError) {
    console.error('Study task deletion failed:', deleteError);
    return res.status(500).json({
      success: false,
      message: 'Unable to delete study task.',
    });
  }
}

module.exports = { createTask, getTasks, updateTask, deleteTask };
