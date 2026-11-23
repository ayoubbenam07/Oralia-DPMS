import * as broadcastsService from './broadcasts.service.js';

export async function getBroadcasts(req, res) {
  try {
    const broadcasts = await broadcastsService.getBroadcasts(req.query);
    res.status(200).json(broadcasts);
  } catch (err) {
    console.error('Error fetching broadcasts:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

export async function createBroadcast(req, res) {
  try {
    const broadcast = await broadcastsService.createBroadcast(req.body);
    res.status(201).json(broadcast);
  } catch (err) {
    console.error('Error creating broadcast:', err.message);
    res.status(err.statusCode || 500).json({ error: err.message });
  }
}

