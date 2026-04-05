// src/controllers/recordController.js
const recordService = require('../services/recordService');
const { successResponse, paginatedResponse } = require('../utils/response');

async function getRecords(req, res, next) {
  try {
    const { page = 1, limit = 20, type, category, startDate, endDate, search } = req.query;
    const { records, total } = await recordService.getRecords(
      { page: +page, limit: +limit, type, category, startDate, endDate, search }, req.user
    );
    return paginatedResponse(res, records, total, page, limit, 'Records fetched.');
  } catch (err) { next(err); }
}

async function getRecordById(req, res, next) {
  try {
    const record = await recordService.getRecordById(req.params.id, req.user);
    return successResponse(res, record, 'Record fetched.');
  } catch (err) { next(err); }
}

async function createRecord(req, res, next) {
  try {
    const record = await recordService.createRecord(req.body, req.user);
    return successResponse(res, record, 'Record created.', 201);
  } catch (err) { next(err); }
}

async function updateRecord(req, res, next) {
  try {
    const record = await recordService.updateRecord(req.params.id, req.body, req.user);
    return successResponse(res, record, 'Record updated.');
  } catch (err) { next(err); }
}

async function deleteRecord(req, res, next) {
  try {
    await recordService.deleteRecord(req.params.id, req.user);
    return successResponse(res, null, 'Record deleted.');
  } catch (err) { next(err); }
}

module.exports = { getRecords, getRecordById, createRecord, updateRecord, deleteRecord };
