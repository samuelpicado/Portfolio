import { think as chess } from '../tableros/rules-chess.js';
import { think as culprit } from '../asesino/rules-culprit.js';
import { think as draughts } from '../tableros/rules-draughts.js';
import { think as mancala } from '../tableros/rules-mancala.js';
import { think as pool } from '../billar/rules-pool.js';
import { think as reversi } from '../tableros/rules-reversi.js';

const MINDS = {
  chess, culprit, draughts, mancala, pool, reversi,
};
self.onmessage = ({ data: { id, game, state, level } }) => self.postMessage({ id, move: MINDS[game](state, level) });
