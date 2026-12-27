import * as broadcastsService from './broadcasts.service.js';

export async function getBroadcasts(req, res) {
  try {
    const broadcasts = await broadcastsService.getBroadcasts(req.validatedQuery || req.query);
    return res.status(200).json(broadcasts);
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export async function createBroadcast(req, res) {
  try {
    const broadcast = await broadcastsService.createBroadcast(req.body, req.user, req.ip);
    return res.status(201).json(broadcast);
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
}
