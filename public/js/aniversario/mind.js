import { think as chess } from './rules-chess.js';
import { think as draughts } from './rules-draughts.js';
import { think as mancala } from './rules-mancala.js';
import { think as reversi } from './rules-reversi.js';

const MINDS = { chess, draughts, mancala, reversi };
self.onmessage = ({ data: { id, game, state, level } }) => self.postMessage({ id, move: MINDS[game](state, level) });
