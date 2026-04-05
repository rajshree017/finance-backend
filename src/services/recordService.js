// src/services/recordService.js
const { v4: uuidv4 } = require('uuid');
const recordModel = require('../models/recordModel');

async function getRecords(filters, requestingUser) {
  if (requestingUser.role !== 'admin') filters.userId = requestingUser.id;
  return recordModel.findAll(filters);
}

async function getRecordById(id, requestingUser) {
  const record = await recordModel.findById(id);
  if (!record) {
    const err = new Error('Record not found.');
    err.statusCode = 404;
    throw err;
  }
  if (requestingUser.role !== 'admin' && record.user_id !== requestingUser.id) {
    const err = new Error('Access denied.');
    err.statusCode = 403;
    throw err;
  }
  return record;
}

async function createRecord({ amount, type, category, date, notes }, requestingUser) {
  return recordModel.create({
    id: uuidv4(),
    userId: requestingUser.id,
    amount: parseFloat(amount),
    type,
    category: category.toLowerCase().trim(),
    date,
    notes,
  });
}

async function updateRecord(id, fields, requestingUser) {
  const record = await recordModel.findById(id);
  if (!record) {
    const err = new Error('Record not found.');
    err.statusCode = 404;
    throw err;
  }
  if (requestingUser.role !== 'admin' && record.user_id !== requestingUser.id) {
    const err = new Error('Access denied.');
    err.statusCode = 403;
    throw err;
  }
  if (fields.amount !== undefined) fields.amount = parseFloat(fields.amount);
  if (fields.category !== undefined) fields.category = fields.category.toLowerCase().trim();
  return recordModel.update(id, fields);
}

async function deleteRecord(id, requestingUser) {
  const record = await recordModel.findById(id);
  if (!record) {
    const err = new Error('Record not found.');
    err.statusCode = 404;
    throw err;
  }
  if (requestingUser.role !== 'admin' && record.user_id !== requestingUser.id) {
    const err = new Error('Access denied.');
    err.statusCode = 403;
    throw err;
  }
  return recordModel.softDelete(id);
}

module.exports = { getRecords, getRecordById, createRecord, updateRecord, deleteRecord };
