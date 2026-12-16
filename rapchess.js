var version = '2026-11-02';
var piecePawn = 0x01;
var pieceKnight = 0x02;
var pieceBishop = 0x03;
var pieceRook = 0x04;
var pieceQueen = 0x05;
var pieceKing = 0x06;
var colorBlack = 0x08;
var colorWhite = 0x10;
var moveflagPassing = 0x02 << 16;
var moveflagCastleKing = 0x04 << 16;
var moveflagCastleQueen = 0x08 << 16;
var moveflagPromotion = 0xf0 << 16;
var moveflagPromoteQueen = 0x10 << 16;
var moveflagPromoteRook = 0x20 << 16;
var moveflagPromoteBishop = 0x40 << 16;
var moveflagPromoteKnight = 0x80 << 16;
var maskCastle = moveflagCastleKing | moveflagCastleQueen;
var maskColor = colorBlack | colorWhite;
var g_countMove = 0;
var g_captured = 0;
var g_hash = 0;
var g_baseEval = 0;
var g_castleRights = 0xf; //&1 = wk, &2 = wq, &4 = bk, &8 = bq
var g_depth = 0;
var adjInsufficient = false;
var g_passing = 65;
var g_move50 = 0;
var g_moveNumber = 0;
var g_totalNodes = 0;
var g_startTime = 0;
var g_inCheck = false;
var g_depthout = 0;
var g_timeout = 0;
var g_nodeout = 0;
var g_pv = '';
var g_stop = false;
var g_scoreFm = '';
var g_lastCastle = 0;
var g_phase = 32;
var undoStack = [];
var undoIndex = 0;
var g_board = new Array(65);
var g_hashBoard = new Array(65);
var g_pieceIndex = new Array(256);
var g_pieceList = new Array(2 * 8 * 16);
var g_pieceCount = new Array(2 * 8);
var g_destiny = new Array(8);
var whiteTurn = 1;
var colorEnemy = colorBlack;
var colorUs = colorWhite;
boardCastle = [
	7, 15, 15, 15, 3, 15, 15, 11,
	15, 15, 15, 15, 15, 15, 15, 15,
	15, 15, 15, 15, 15, 15, 15, 15,
	15, 15, 15, 15, 15, 15, 15, 15,
	15, 15, 15, 15, 15, 15, 15, 15,
	15, 15, 15, 15, 15, 15, 15, 15,
	15, 15, 15, 15, 15, 15, 15, 15,
	13, 15, 15, 15, 12, 15, 15, 14];
boardCheck = [
	0, 0, 0, colorBlack | moveflagCastleQueen, colorBlack | maskCastle, colorBlack | moveflagCastleKing, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, colorWhite | moveflagCastleQueen, colorWhite | maskCastle, colorWhite | moveflagCastleKing, 0, 0];
boardPromotion = [
	1, 1, 1, 1, 1, 1, 1, 1,
	0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0,
	1, 1, 1, 1, 1, 1, 1, 1];
boardOutpost = [
	0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0,
	0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10,
	0x18, 0x18, 0x18, 0x18, 0x18, 0x18, 0x18, 0x18,
	0x18, 0x18, 0x18, 0x18, 0x18, 0x18, 0x18, 0x18,
	0x08, 0x08, 0x08, 0x08, 0x08, 0x08, 0x08, 0x08,
	0, 0, 0, 0, 0, 0, 0, 0,
	0, 0, 0, 0, 0, 0, 0, 0];
var adjOutpost = [0, 8, 32, 16, 4, 2, 0];
var tmpCenter = [[4, 2], [8, 8], [4, 8], [-8, 8], [8, 0xf], [-8, 8]];
var tmpMaterial = [[171, 240], [764, 848], [826, 891], [1282, 1373], [2526, 2646], [0xffff, 0xffff]];
var tmpPassed = [[5, 7], [5, 14], [31, 38], [73, 73], [166, 166], [252, 252]];
var tmpMobility = [[],
[[-75, -76], [-57, -54], [-9, -28], [-2, -10], [6, 5], [14, 12], [22, 26], [29, 29], [36, 29]],//knight
[[-48, -59], [-20, -23], [16, -3], [26, 13], [38, 24], [51, 42], [55, 54], [63, 57], [63, 65], [68, 73], [81, 78], [81, 86], [91, 88], [98, 97]],//bishop
[[-58, -76], [-27, -18], [-15, 28], [-10, 55], [-5, 69], [-2, 82], [9, 112], [16, 118], [30, 132], [29, 142], [32, 155], [38, 165], [46, 166], [48, 169], [58, 171]],//rook
[[-39, -36], [-21, -15], [3, 8], [3, 18], [14, 34], [22, 54], [28, 61], [41, 73], [43, 79], [48, 92], [56, 94], [60, 104], [60, 113], [66, 120], [67, 123], [70, 126], [71, 133], [73, 136], [79, 140], [88, 143], [88, 148], [99, 166], [102, 170], [102, 175], [106, 184], [109, 191], [113, 206], [116, 212]],//queen
[[90, 9], [80, 8], [70, 7], [60, 6], [50, 5], [40, 4], [30, 3], [20, 2], [10, 1]]];//king
var arrMobility = [];
var adjMobility = 0;
var pieceValue = [];
var optCenter = 0;

// ---------------------------------------------------------------- constants
var MATE = 32000;
var MAX_PLY = 64;
var MAX_MOVE = 256;
var KEYS_COUNT = 896;
var NAME = "Rapchess";
var VERSION = "2026-03-24";
var START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
var TTCOUNT = 1 << 21;
var ttMask = TTCOUNT - 1;
var now = function now() {
  return Date.now();
};
var EMPTY = 0,
  WHITE = 8,
  BLACK = 16,
  COLOR_MASK = 24;
var PAWN = 0,
  KNIGHT = 1,
  BISHOP = 2,
  ROOK = 3,
  QUEEN = 4,
  KING = 5,
  PT_NB = 6;
var WHITE_PAWN = 8,
  WHITE_KNIGHT = 9,
  WHITE_BISHOP = 10,
  WHITE_ROOK = 11,
  WHITE_QUEEN = 12,
  WHITE_KING = 13;
var BLACK_PAWN = 16,
  BLACK_KNIGHT = 17,
  BLACK_BISHOP = 18,
  BLACK_ROOK = 19,
  BLACK_QUEEN = 20,
  BLACK_KING = 21;
var CWK = 1,
  CWQ = 2,
  CBK = 4,
  CBQ = 8;
var TT_UPPER = 0,
  TT_LOWER = 1,
  TT_EXACT = 2;
var SQ_A8 = 0,
  SQ_B8 = 1,
  SQ_C8 = 2,
  SQ_D8 = 3,
  SQ_E8 = 4,
  SQ_F8 = 5,
  SQ_G8 = 6,
  SQ_H8 = 7;
var SQ_A1 = 56,
  SQ_B1 = 57,
  SQ_C1 = 58,
  SQ_D1 = 59,
  SQ_E1 = 60,
  SQ_F1 = 61,
  SQ_G1 = 62,
  SQ_H1 = 63;
var SQ_NB = 64;

// directions: 0-3 diagonals, 4-7 straight lines, 8-15 knight jumps
var dirX = new Int8Array([1, -1, -1, 1, 1, -1, 0, 0, 1, 2, -1, -2, -1, -2, 1, 2]);
var dirY = new Int8Array([1, 1, -1, -1, 0, 0, 1, -1, 2, 1, 2, 1, -2, -1, -2, -1]);
var dirStart = [0, 8, 0, 4, 0, 0];
var dirCount = [0, 8, 4, 4, 8, 8];
var dirSlide = [0, 0, 1, 1, 1, 0];
var phaseVal = [0, 1, 1, 2, 4, 0];
var insufVal = [5, 2, 3, 5, 5, 0];
var mgMaterial = [82, 337, 365, 477, 1025, 0];
var egMaterial = [94, 281, 297, 512, 936, 0];
var mxMaterial = [94, 337, 365, 477, 1025, 0, 0];
var boardCastle = new Uint8Array([7, 15, 15, 15, 3, 15, 15, 11, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15, 13, 15, 15, 15, 12, 15, 15, 14]);

// ---------------------------------------------------------------- PST tables
var mg_pawn_table = [0, 0, 0, 0, 0, 0, 0, 0, 98, 134, 61, 95, 68, 126, 34, -11, -6, 7, 26, 31, 65, 56, 25, -20, -14, 13, 6, 21, 23, 12, 17, -23, -27, -2, -5, 12, 17, 6, 10, -25, -26, -4, -4, -10, 3, 3, 33, -12, -35, -1, -20, -23, -15, 24, 38, -22, 0, 0, 0, 0, 0, 0, 0, 0];
var eg_pawn_table = [0, 0, 0, 0, 0, 0, 0, 0, 178, 173, 158, 134, 147, 132, 165, 187, 94, 100, 85, 67, 56, 53, 82, 84, 32, 24, 13, 5, -2, 4, 17, 17, 13, 9, -3, -7, -7, -8, 3, -1, 4, 7, -6, 1, 0, -5, -1, -8, 13, 8, 8, 10, 13, 0, 2, -7, 0, 0, 0, 0, 0, 0, 0, 0];
var mg_knight_table = [-167, -89, -34, -49, 61, -97, -15, -107, -73, -41, 72, 36, 23, 62, 7, -17, -47, 60, 37, 65, 84, 129, 73, 44, -9, 17, 19, 53, 37, 69, 18, 22, -13, 4, 16, 13, 28, 19, 21, -8, -23, -9, 12, 10, 19, 17, 25, -16, -29, -53, -12, -3, -1, 18, -14, -19, -105, -21, -58, -33, -17, -28, -19, -23];
var eg_knight_table = [-58, -38, -13, -28, -31, -27, -63, -99, -25, -8, -25, -2, -9, -25, -24, -52, -24, -20, 10, 9, -1, -9, -19, -41, -17, 3, 22, 22, 22, 11, 8, -18, -18, -6, 16, 25, 16, 17, 4, -18, -23, -3, -1, 15, 10, -3, -20, -22, -42, -20, -10, -5, -2, -20, -23, -44, -29, -51, -23, -15, -22, -18, -50, -64];
var mg_bishop_table = [-29, 4, -82, -37, -25, -42, 7, -8, -26, 16, -18, -13, 30, 59, 18, -47, -16, 37, 43, 40, 35, 50, 37, -2, -4, 5, 19, 50, 37, 37, 7, -2, -6, 13, 13, 26, 34, 12, 10, 4, 0, 15, 15, 15, 14, 27, 18, 10, 4, 15, 16, 0, 7, 21, 33, 1, -33, -3, -14, -21, -13, -12, -39, -21];
var eg_bishop_table = [-14, -21, -11, -8, -7, -9, -17, -24, -8, -4, 7, -12, -3, -13, -4, -14, 2, -8, 0, -1, -2, 6, 0, 4, -3, 9, 12, 9, 14, 10, 3, 2, -6, 3, 13, 19, 7, 10, -3, -9, -12, -3, 8, 10, 13, 3, -7, -15, -14, -18, -7, -1, 4, -9, -15, -27, -23, -9, -23, -5, -9, -16, -5, -17];
var mg_rook_table = [32, 42, 32, 51, 63, 9, 31, 43, 27, 32, 58, 62, 80, 67, 26, 44, -5, 19, 26, 36, 17, 45, 61, 16, -24, -11, 7, 26, 24, 35, -8, -20, -36, -26, -12, -1, 9, -7, 6, -23, -45, -25, -16, -17, 3, 0, -5, -33, -44, -16, -20, -9, -1, 11, -6, -71, -19, -13, 1, 17, 16, 7, -37, -26];
var eg_rook_table = [13, 10, 18, 15, 12, 12, 8, 5, 11, 13, 13, 11, -3, 3, 8, 3, 7, 7, 7, 5, 4, -3, -5, -3, 4, 3, 13, 1, 2, 1, -1, 2, 3, 5, 8, 4, -5, -6, -8, -11, -4, 0, -5, -1, -7, -12, -8, -16, -6, -6, 0, 2, -9, -9, -11, -3, -9, 2, 3, -1, -5, -13, 4, -20];
var mg_queen_table = [-28, 0, 29, 12, 59, 44, 43, 45, -24, -39, -5, 1, -16, 57, 28, 54, -13, -17, 7, 8, 29, 56, 47, 57, -27, -27, -16, -16, -1, 17, -2, 1, -9, -26, -9, -10, -2, -4, 3, -3, -14, 2, -11, -2, -5, 2, 14, 5, -35, -8, 11, 2, 8, 15, -3, 1, -1, -18, -9, 10, -15, -25, -31, -50];
var eg_queen_table = [-9, 22, 22, 27, 27, 19, 10, 20, -17, 20, 32, 41, 58, 25, 30, 0, -20, 6, 9, 49, 47, 35, 19, 9, 3, 22, 24, 45, 57, 40, 57, 36, -18, 28, 19, 47, 31, 34, 39, 23, -16, -27, 15, 6, 9, 17, 10, 5, -22, -23, -30, -16, -16, -23, -36, -32, -33, -28, -22, -43, -5, -32, -20, -41];
var mg_king_table = [-65, 23, 16, -15, -56, -34, 2, 13, 29, -1, -20, -7, -8, -4, -38, -29, -9, 24, 2, -16, -20, 6, 22, -22, -17, -20, -12, -27, -30, -25, -14, -36, -49, -1, -27, -39, -46, -44, -33, -51, -14, -14, -22, -46, -44, -30, -15, -27, 1, 7, -8, -64, -43, -16, 9, 8, -15, 36, 12, -54, 8, -28, 24, 14];
var eg_king_table = [-74, -35, -18, -18, -11, 15, 4, -17, -12, 17, 14, 17, 17, 38, 23, 11, 10, 17, 23, 15, 20, 45, 44, 13, -8, 22, 24, 27, 26, 33, 26, 3, -18, -4, 21, 24, 27, 23, 9, -11, -19, -3, 11, 21, 23, 16, 7, -9, -27, -11, 4, 13, 14, 4, -5, -17, -53, -34, -21, -11, -28, -14, -24, -43];
var mg_table = [mg_pawn_table, mg_knight_table, mg_bishop_table, mg_rook_table, mg_queen_table, mg_king_table];
var eg_table = [eg_pawn_table, eg_knight_table, eg_bishop_table, eg_rook_table, eg_queen_table, eg_king_table];
var mgPst = new Int32Array(16 * 64);
var egPst = new Int32Array(16 * 64);

// ---------------------------------------------------------------- data structures
function Position() {
  this.kingSq = new Uint8Array(2);
  this.board = new Uint8Array(64);
  this.color = 0;
  this.ep = 0;
  this.castle = 0;
  this.move50 = 0;
}
Position.prototype.copyFrom = function (o) {
  this.board.set(o.board);
  this.kingSq[0] = o.kingSq[0];
  this.kingSq[1] = o.kingSq[1];
  this.color = o.color;
  this.ep = o.ep;
  this.castle = o.castle;
  this.move50 = o.move50;
};
Position.prototype.clone = function () {
  var p = new Position();
  p.copyFrom(this);
  return p;
};

// move packed into an int32: from | to << 8 | promo << 16  (flags always 0)
var mkMove = function mkMove(from, to, promo) {
  return from | to << 8 | promo << 16;
};
var moveFrom = function moveFrom(m) {
  return m & 255;
};
var moveTo = function moveTo(m) {
  return m >> 8 & 255;
};
var movePromo = function movePromo(m) {
  return m >> 16 & 255;
};
var pos = new Position();
var info = {
  post: true,
  stop: false,
  depthLimit: MAX_PLY,
  timeStart: 0,
  timeLimit: 0,
  nodes: 0,
  nodesLimit: 0
};
var notOnlyPawns = 0;
var historyCount = 0;
var historyLo = new Int32Array(1024);
var historyHi = new Int32Array(1024);
var keysLo = new Int32Array(KEYS_COUNT);
var keysHi = new Int32Array(KEYS_COUNT);
var hh = new Int32Array(2 * 64 * 64);
var LINEAR_REDUCTION = new Int32Array(64 * 64);

// search stack
var ssScore = new Int16Array(MAX_PLY + 3);
var ssMove = new Int32Array(MAX_PLY + 3);
var ssKiller1 = new Int32Array(MAX_PLY + 3);
var ssKiller2 = new Int32Array(MAX_PLY + 3);

// transposition table
var ttHashLo = new Int32Array(TTCOUNT);
var ttHashHi = new Int32Array(TTCOUNT);
var ttMove = new Int32Array(TTCOUNT);
var ttScore = new Int16Array(TTCOUNT);
var ttDepth = new Uint8Array(TTCOUNT);
var ttFlag = new Uint8Array(TTCOUNT);

// per-ply buffers (instead of the stack copies in C)
var posPool = [];
var movesPool = [];
var quietPool = [];
var scorePool = [];
for (var i = 0; i < MAX_PLY + 3; i++) {
  posPool.push(new Position());
  movesPool.push(new Int32Array(MAX_MOVE));
  quietPool.push(new Int32Array(MAX_MOVE));
  scorePool.push(new Int32Array(MAX_MOVE));
}
var hashLo = 0,
  hashHi = 0; // result of getHash()

// ---------------------------------------------------------------- helpers
var getPieceType = function getPieceType(piece) {
  return piece === EMPTY ? PT_NB : piece & 7;
};
var getPieceColor = function getPieceColor(piece) {
  return piece & COLOR_MASK;
};
var pieceTypeOn = function pieceTypeOn(p, sq) {
  return getPieceType(p.board[sq]);
};
var cFileOf = function cFileOf(sq) {
  return String.fromCharCode(97 + (sq & 7));
};
var cRankOf = function cRankOf(sq) {
  return String.fromCharCode(49 + (7 - (sq >> 3)));
};
function trunc(x) {
  return x < 0 ? Math.ceil(x) : Math.floor(x);
}
function sw(str, prefix) {
  return str.substr(0, prefix.length) === prefix;
}
function zero(a) {
  for (var i = 0; i < a.length; i++) a[i] = 0;
}
function atoi(s) {
  var m = /^\s*([+-]?\d+)/.exec(s);
  return m ? parseInt(m[1], 10) : 0;
}
function out(s) {
  var lines = s.split("\n");
  for (var i = 0; i < lines.length; i++) if (lines[i].length) postMessage(lines[i]);
}
function init() {
  // Rand64: next = next * 12345104729 + 104723 (mod 2^64), computed with 16-bit limbs
  var mul = 12345104729,
    add = 104723;
  var M = [mul % 65536, Math.floor(mul / 65536) % 65536, Math.floor(mul / 4294967296) % 65536, 0];
  var nx = [1, 0, 0, 0];
  for (var _i = 0; _i < KEYS_COUNT; _i++) {
    var c = [0, 0, 0, 0];
    for (var x = 0; x < 4; x++) for (var y = 0; x + y < 4; y++) c[x + y] += nx[x] * M[y];
    c[0] += add % 65536;
    c[1] += Math.floor(add / 65536);
    var carry = 0;
    for (var k = 0; k < 4; k++) {
      var v = c[k] + carry;
      nx[k] = v % 65536;
      carry = Math.floor(v / 65536);
    }
    keysLo[_i] = nx[1] << 16 | nx[0];
    keysHi[_i] = nx[3] << 16 | nx[2];
  }
  for (var depth = 1; depth < 64; depth++) for (var legal = 1; legal < 64; legal++) LINEAR_REDUCTION[depth * 64 + legal] = trunc(0.75 + Math.log(depth) * Math.log(legal) / 2.25);
}
function initPst() {
  for (var pt = PAWN; pt <= KING; pt++) {
    for (var sq = 0; sq < 64; sq++) {
      var mg = mgMaterial[pt] + mg_table[pt][sq];
      var eg = egMaterial[pt] + eg_table[pt][sq];
      mgPst[((WHITE | pt) & 15) * 64 + sq] = mg;
      egPst[((WHITE | pt) & 15) * 64 + sq] = eg;
      mgPst[((BLACK | pt) & 15) * 64 + (sq ^ 0x38)] = -mg;
      egPst[((BLACK | pt) & 15) * 64 + (sq ^ 0x38)] = -eg;
    }
  }
}
function distance(sq1, sq2) {
  return Math.max(Math.abs((sq1 & 7) - (sq2 & 7)), Math.abs((sq1 >> 3) - (sq2 >> 3)));
}
function ssClear() {
  zero(ssScore);
  zero(ssMove);
  zero(ssKiller1);
  zero(ssKiller2);
}
function ttClear() {
  zero(ttHashLo);
  zero(ttHashHi);
  zero(ttMove);
  zero(ttScore);
  zero(ttDepth);
  zero(ttFlag);
}
function moveToStr(m) {
  var f = moveFrom(m),
    t = moveTo(m);
  return cFileOf(f) + cRankOf(f) + cFileOf(t) + cRankOf(t) + ["", "n", "b", "r", "q", "", ""][movePromo(m)];
}
function strToMove(s) {
  var from = s.charCodeAt(0) - 97 + 8 * (7 - (s.charCodeAt(1) - 49));
  var to = s.charCodeAt(2) - 97 + 8 * (7 - (s.charCodeAt(3) - 49));
  var i = "_nbrq".indexOf((s[4] || "").toLowerCase());
  return mkMove(from, to, i > 0 && i < 5 ? i : PT_NB);
}

// computes the hash into hashLo/hashHi
function getHash(p) {
  var lo = p.color,
    hi = 0;
  var b = p.board;
  for (var sq = 0; sq < 64; sq++) {
    var piece = b[sq];
    if (piece) {
      var k = (piece & 15) * 64 + sq;
      lo ^= keysLo[k];
      hi ^= keysHi[k];
    }
  }
  if (p.ep < SQ_NB) {
    var _k = 6 * 64 + p.ep;
    lo ^= keysLo[_k];
    hi ^= keysHi[_k];
  }
  if (p.castle) {
    var _k2 = 7 * 64 + p.castle;
    lo ^= keysLo[_k2];
    hi ^= keysHi[_k2];
  }
  hashLo = lo;
  hashHi = hi;
}
function isRepetition(p, lo, hi) {
  var limit = Math.max(0, historyCount - p.move50);
  for (var n = historyCount - 4; n >= limit; n -= 2) if (historyLo[n] === lo && historyHi[n] === hi) return true;
  return false;
}

// ---------------------------------------------------------------- attacks
function sliderPiece(board, fx, fy, dx, dy) {
  var x = fx + dx,
    y = fy + dy;
  while (x >= 0 && x < 8 && y >= 0 && y < 8) {
    var p = board[y * 8 + x];
    if (p) return p;
    x += dx;
    y += dy;
  }
  return EMPTY;
}
function isAttacked(p, sq, byColor) {
  var board = p.board;
  var fx = sq & 7,
    fy = sq >> 3;
  var py = fy + (byColor === WHITE ? 1 : -1);
  var pawn = byColor | PAWN;
  if (py >= 0 && py < 8) {
    if (fx + 1 < 8 && board[py * 8 + fx + 1] === pawn) return true;
    if (fx - 1 >= 0 && board[py * 8 + fx - 1] === pawn) return true;
  }
  var knight = byColor | KNIGHT;
  for (var n = 8; n < 16; n++) {
    var tx = fx + dirX[n],
      ty = fy + dirY[n];
    if (tx >= 0 && tx < 8 && ty >= 0 && ty < 8 && board[ty * 8 + tx] === knight) return true;
  }
  if (distance(sq, p.kingSq[byColor === BLACK ? 1 : 0]) === 1) return true;
  var bishop = byColor | BISHOP,
    rook = byColor | ROOK,
    queen = byColor | QUEEN;
  for (var _n = 0; _n < 4; _n++) {
    var piece = sliderPiece(board, fx, fy, dirX[_n], dirY[_n]);
    if (piece === bishop || piece === queen) return true;
    piece = sliderPiece(board, fx, fy, dirX[_n + 4], dirY[_n + 4]);
    if (piece === rook || piece === queen) return true;
  }
  return false;
}

// ---------------------------------------------------------------- move generator
function addPawnMove(list, n, from, to, rank) {
  if (rank === 6) {
    for (var pt = KNIGHT; pt < KING; pt++) list[n++] = mkMove(from, to, pt);
  } else list[n++] = mkMove(from, to, PT_NB);
  return n;
}
function generatePawnMoves(p, list, n, x, y, dy, onlyCaptures) {
  var board = p.board;
  var from = y * 8 + x;
  var to = (y + dy) * 8 + x;
  var rank = p.color === WHITE ? 7 - y : y;
  var enColor = p.color === WHITE ? BLACK : WHITE;
  if (!onlyCaptures && board[to] === EMPTY) {
    n = addPawnMove(list, n, from, to, rank);
    if (rank === 1) {
      to = (y + 2 * dy) * 8 + x;
      if (board[to] === EMPTY) list[n++] = mkMove(from, to, PT_NB);
    }
  }
  var ty = y + dy;
  if (ty >= 0 && ty < 8) {
    if (x + 1 < 8) {
      var sq = ty * 8 + x + 1;
      if (getPieceColor(board[sq]) === enColor || sq === p.ep) n = addPawnMove(list, n, from, sq, rank);
    }
    if (x - 1 >= 0) {
      var _sq = ty * 8 + x - 1;
      if (getPieceColor(board[_sq]) === enColor || _sq === p.ep) n = addPawnMove(list, n, from, _sq, rank);
    }
  }
  return n;
}
function moveGen(p, list, onlyCaptures, inCheck) {
  var n = 0;
  var board = p.board;
  var color = p.color;
  for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
    var sq = y * 8 + x;
    var piece = board[sq];
    if ((piece & COLOR_MASK) !== color) continue;
    var pt = getPieceType(piece);
    var start = dirStart[pt],
      cnt = dirCount[pt],
      slide = dirSlide[pt];
    for (var d = 0; d < cnt; d++) {
      var dx = dirX[start + d],
        dy = dirY[start + d];
      var tx = x + dx,
        ty = y + dy;
      while (tx >= 0 && tx < 8 && ty >= 0 && ty < 8) {
        var to = ty * 8 + tx;
        var target = board[to];
        if (getPieceColor(target) === color) break;
        if (target || !onlyCaptures) list[n++] = mkMove(sq, to, PT_NB);
        if (target || !slide) break;
        tx += dx;
        ty += dy;
      }
    }
    switch (piece) {
      case WHITE_PAWN:
        n = generatePawnMoves(p, list, n, x, y, -1, onlyCaptures);
        break;
      case BLACK_PAWN:
        n = generatePawnMoves(p, list, n, x, y, 1, onlyCaptures);
        break;
      case WHITE_KING:
        if (!onlyCaptures && !inCheck) {
          if (p.castle & CWK) if (board[SQ_F1] === EMPTY && board[SQ_G1] === EMPTY && !isAttacked(p, SQ_F1, BLACK)) list[n++] = mkMove(SQ_E1, SQ_G1, PT_NB);
          if (p.castle & CWQ) if (board[SQ_D1] === EMPTY && board[SQ_B1] === EMPTY && board[SQ_C1] === EMPTY && !isAttacked(p, SQ_D1, BLACK)) list[n++] = mkMove(SQ_E1, SQ_C1, PT_NB);
        }
        break;
      case BLACK_KING:
        if (!onlyCaptures && !inCheck) {
          if (p.castle & CBK) if (board[SQ_F8] === EMPTY && board[SQ_G8] === EMPTY && !isAttacked(p, SQ_F8, WHITE)) list[n++] = mkMove(SQ_E8, SQ_G8, PT_NB);
          if (p.castle & CBQ) if (board[SQ_D8] === EMPTY && board[SQ_B8] === EMPTY && board[SQ_C8] === EMPTY && !isAttacked(p, SQ_D8, WHITE)) list[n++] = mkMove(SQ_E8, SQ_C8, PT_NB);
        }
        break;
    }
  }
  return n;
}
function movePiece(p, from, to) {
  p.board[to] = p.board[from];
  p.board[from] = EMPTY;
}

// returns true if the move is legal
function makeMove(p, move) {
  var from = moveFrom(move),
    to = moveTo(move),
    promo = movePromo(move);
  var ep = p.ep;
  p.ep = SQ_NB;
  if (p.board[to]) p.move50 = 0;else p.move50 = p.move50 + 1 & 255;
  var piece = p.board[from];
  if (piece === WHITE_KING) {
    p.kingSq[0] = to;
    if (from === SQ_E1) {
      if (to === SQ_G1) movePiece(p, SQ_H1, SQ_F1);else if (to === SQ_C1) movePiece(p, SQ_A1, SQ_D1);
    }
  } else if (piece === BLACK_KING) {
    p.kingSq[1] = to;
    if (from === SQ_E8) {
      if (to === SQ_G8) movePiece(p, SQ_H8, SQ_F8);else if (to === SQ_C8) movePiece(p, SQ_A8, SQ_D8);
    }
  }
  if (getPieceType(piece) === PAWN) {
    if (to === ep) p.board[to + (p.color === WHITE ? 8 : -8)] = EMPTY;
    if (Math.abs(from - to) === 16) p.ep = from + to >> 1;
    p.move50 = 0;
  }
  movePiece(p, from, to);
  if (promo < PT_NB) p.board[to] = p.color | promo;
  p.castle &= boardCastle[from] & boardCastle[to];
  p.color ^= COLOR_MASK;
  return !isAttacked(p, p.kingSq[p.color === WHITE ? 1 : 0], p.color);
}
function isPseudolegalMove(p, move) {
  var moves = new Int32Array(MAX_MOVE);
  var inCheck = isAttacked(p, p.kingSq[p.color === BLACK ? 1 : 0], p.color ^ COLOR_MASK);
  var num = moveGen(p, moves, false, inCheck);
  for (var _i2 = 0; _i2 < num; _i2++) if (moves[_i2] === move) return true;
  return false;
}

// ---------------------------------------------------------------- evaluation
function evalPosition(p) {
  var phase = 0,
    scoreMg = 0,
    scoreEg = 0,
    ins0 = 0,
    ins1 = 0;
  notOnlyPawns = 0;
  var b = p.board,
    c = p.color;
  for (var sq = 0; sq < 64; sq++) {
    var piece = b[sq];
    if (piece === EMPTY) continue;
    var pt = piece & 7;
    var color = piece & COLOR_MASK;
    var pc = piece & 15;
    if (color === BLACK) ins1 += insufVal[pt];else ins0 += insufVal[pt];
    if (color === c) notOnlyPawns += phaseVal[pt];
    phase += phaseVal[pt];
    scoreMg += mgPst[pc * 64 + sq];
    scoreEg += egPst[pc * 64 + sq];
  }
  if (phase > 24) phase = 24;
  var score = (scoreMg * phase + scoreEg * (24 - phase)) / 24 | 0;
  if (Math.max(ins0, ins1) < 5) return 0;
  if ((score < 0 ? ins1 : ins0) < 4) return 0;
  score = score * (100 - p.move50) / 100 | 0;
  return c === WHITE ? score : -score;
}

// ---------------------------------------------------------------- FEN
function setFen(p, fen) {
  zero(p.board);
  p.kingSq[0] = 0;
  p.kingSq[1] = 0;
  p.color = 0;
  p.castle = 0;
  p.move50 = 0;
  p.ep = SQ_NB;
  var len = fen.length;
  var i = 0,
    sq = 0;
  var pieceMap = {
    P: WHITE_PAWN,
    N: WHITE_KNIGHT,
    B: WHITE_BISHOP,
    R: WHITE_ROOK,
    Q: WHITE_QUEEN,
    K: WHITE_KING,
    p: BLACK_PAWN,
    n: BLACK_KNIGHT,
    b: BLACK_BISHOP,
    r: BLACK_ROOK,
    q: BLACK_QUEEN,
    k: BLACK_KING
  };
  while (i < len && fen[i] !== ' ') {
    var ch = fen[i];
    if (ch >= '1' && ch <= '8') sq += ch.charCodeAt(0) - 48;else if (pieceMap[ch] !== undefined) {
      if (ch === 'K') p.kingSq[0] = sq;
      if (ch === 'k') p.kingSq[1] = sq;
      p.board[sq++] = pieceMap[ch];
    }
    i++;
  }
  i++;
  p.color = fen[i] === 'w' ? WHITE : BLACK;
  while (i < len && fen[i] !== ' ') i++;
  i++;
  while (i < len && fen[i] !== ' ') {
    switch (fen[i]) {
      case 'K':
        p.castle |= CWK;
        break;
      case 'Q':
        p.castle |= CWQ;
        break;
      case 'k':
        p.castle |= CBK;
        break;
      case 'q':
        p.castle |= CBQ;
        break;
    }
    i++;
  }
  i++;
  if (i < len && fen[i] !== '-' && fen[i] !== ' ') p.ep = fen.charCodeAt(i) - 97 + 8 * (7 - (fen.charCodeAt(i + 1) - 49));
  while (i < len && fen[i] !== ' ') i++;
  i++;
  p.move50 = atoi(fen.slice(i)) & 255;
}

// ---------------------------------------------------------------- output
function permill() {
  var pm = 0;
  for (var n = 0; n < 1000; n++) if (ttHashLo[n] !== 0 || ttHashHi[n] !== 0) pm++;
  return pm;
}
function pvString(p, move) {
  if (!isPseudolegalMove(p, move)) return "";
  var npos = p.clone();
  if (!makeMove(npos, move)) return "";
  var s = " " + moveToStr(move);
  getHash(npos);
  var lo = hashLo,
    hi = hashHi;
  var idx = lo & ttMask;
  if (ttHashLo[idx] !== lo || ttHashHi[idx] !== hi || isRepetition(p, lo, hi)) return s;
  historyLo[historyCount] = lo;
  historyHi[historyCount] = hi;
  historyCount++;
  s += pvString(npos, ttMove[idx]);
  historyCount--;
  return s;
}
function printInfo(p, depth, score) {
  var s = "info depth ".concat(depth, " score ");
  if (Math.abs(score) < MATE - MAX_PLY) s += "cp ".concat(score);else s += "mate ".concat(score > 0 ? MATE - score + 1 >> 1 : -(MATE + score) >> 1);
  s += " time ".concat(now() - info.timeStart);
  s += " nodes ".concat(info.nodes);
  s += " hashfull ".concat(permill(), " pv");
  s += pvString(p, ssMove[0]);
  out(s + "\n");
}

// ---------------------------------------------------------------- search
function checkUp() {
  if ((++info.nodes & 0xffff) === 0) {
    if (info.timeLimit && now() - info.timeStart > info.timeLimit) info.stop = true;
    if (info.nodesLimit && info.nodes > info.nodesLimit) info.stop = true;
  }
  return info.stop;
}
function searchAlpha(p, alpha, beta, depth, ply, doNull) {
  if (checkUp()) return 0;
  var mateValue = MATE - ply;
  if (alpha < -mateValue) alpha = -mateValue;
  if (beta > mateValue - 1) beta = mateValue - 1;
  if (alpha >= beta) return alpha;
  ssScore[ply] = evalPosition(p);
  var staticEval = ssScore[ply];
  if (ply >= MAX_PLY) return staticEval;
  var inCheck = isAttacked(p, p.kingSq[p.color === BLACK ? 1 : 0], p.color ^ COLOR_MASK);
  if (inCheck) depth = Math.max(1, depth + 1);
  var inQuiescence = depth < 1;
  if (inQuiescence && alpha < staticEval) {
    alpha = staticEval;
    if (alpha >= beta) return beta;
  }
  getHash(p);
  var lo = hashLo,
    hi = hashHi;
  if (ply && (p.move50 > 99 || isRepetition(p, lo, hi))) return 0;
  var inPv = beta - alpha > 1;
  var idx = lo & ttMask;
  var ttMv = 0;
  if (ttHashLo[idx] === lo && ttHashHi[idx] === hi) {
    ttMv = ttMove[idx];
    var sc = ttScore[idx];
    if (!inPv && ttDepth[idx] >= depth) {
      var fl = ttFlag[idx];
      if (fl === TT_EXACT) return sc;
      if (fl === TT_UPPER && sc <= alpha) return sc;
      if (fl === TT_LOWER && sc >= beta) return sc;
    }
  } else depth -= depth > 3 ? 1 : 0;
  var improving = ply > 1 && staticEval > ssScore[ply - 2] ? 1 : 0;
  if (ply && !inQuiescence && !inCheck && !inPv) {
    // Reverse futility pruning
    if (depth < 8) {
      if (staticEval - 71 * (depth - improving) >= beta) return staticEval;
      inQuiescence = staticEval + 238 * depth < alpha;
    }
    // Null move pruning
    if (depth > 2 && staticEval >= beta && doNull && notOnlyPawns) {
      var npos = posPool[ply + 1];
      npos.copyFrom(p);
      npos.color ^= COLOR_MASK;
      npos.ep = SQ_NB;
      var r = depth - 4 - (depth / 5 | 0) - Math.min((staticEval - beta) / 196 | 0, 3);
      if (-searchAlpha(npos, -beta, -alpha, r, ply + 1, 0) >= beta) return beta;
    }
  }
  historyLo[historyCount] = lo;
  historyHi[historyCount] = hi;
  historyCount++;
  var flag = TT_UPPER;
  var legalCount = 0;
  var score;
  var quietCount = 0;
  var movesList = movesPool[ply];
  var quietList = quietPool[ply];
  var scoreList = scorePool[ply];
  var color = p.color === BLACK ? 1 : 0;
  var numMoves = moveGen(p, movesList, inQuiescence, inCheck);
  for (var j = 0; j < numMoves; ++j) {
    var m = movesList[j];
    var ptDes = pieceTypeOn(p, moveTo(m));
    // values rescaled to preserve the move ordering of the C version (which used 1<<62, 1<<54 ... 1<<48)
    if (m === ttMv) scoreList[j] = 1 << 30;else if (ptDes < PT_NB) scoreList[j] = (ptDes + 1) * (1 << 24) - pieceTypeOn(p, moveFrom(m));else if (m === ssKiller1[ply]) scoreList[j] = 1 << 20;else if (m === ssKiller2[ply]) scoreList[j] = 1 << 18;else scoreList[j] = hh[(color * 64 + moveFrom(m)) * 64 + moveTo(m)];
  }
  for (var n = 0; n < numMoves; n++) {
    var bstIdx = n;
    for (var _j = n + 1; _j < numMoves; ++_j) if (scoreList[bstIdx] < scoreList[_j]) bstIdx = _j;
    var move = movesList[bstIdx];
    scoreList[bstIdx] = scoreList[n];
    movesList[bstIdx] = movesList[n];
    var mFrom = moveFrom(move),
      mTo = moveTo(move);
    var gain = mxMaterial[movePromo(move)] + mxMaterial[pieceTypeOn(p, mTo)];

    // Delta pruning
    if (inQuiescence && !inCheck && staticEval + 50 + gain < alpha) break;

    // Forward futility pruning
    if (ply > 0 && depth < 8 && !inQuiescence && !inCheck && legalCount && staticEval + 105 * depth + gain < alpha) break;
    var _npos = posPool[ply + 1];
    _npos.copyFrom(p);
    if (!makeMove(_npos, move)) continue;
    if (!legalCount || depth < 4) score = -searchAlpha(_npos, -beta, -alpha, depth - 1, ply + 1, 1);else {
      var _r = LINEAR_REDUCTION[Math.min(63, depth) * 64 + Math.min(63, legalCount)];
      var givesCheck = isAttacked(_npos, _npos.kingSq[_npos.color === BLACK ? 1 : 0], p.color);
      if (!inPv) _r++;
      if (inCheck || givesCheck) _r--;
      if (gain) _r--;
      if (_r > depth - 2) _r = depth - 2;
      if (_r < 0) _r = 0;
      score = -searchAlpha(_npos, -alpha - 1, -alpha, depth - 1 - _r, ply + 1, 1);
      if (_r && score > alpha) score = -searchAlpha(_npos, -alpha - 1, -alpha, depth - 1, ply + 1, 1);
      if (score > alpha && score < beta) score = -searchAlpha(_npos, -beta, -alpha, depth - 1, ply + 1, 1);
    }
    legalCount++;
    if (info.stop) break;
    if (alpha < score) {
      alpha = score;
      ssMove[ply] = move;
      flag = TT_EXACT;
      if (!ply && info.post) printInfo(p, depth, score);
      if (alpha >= beta) {
        flag = TT_LOWER;
        if (!gain) {
          ssKiller2[ply] = ssKiller1[ply];
          ssKiller1[ply] = move;
          var bonus = depth * depth;
          var hi0 = (color * 64 + mFrom) * 64 + mTo;
          hh[hi0] += bonus - (bonus * hh[hi0] / 512 | 0);
          for (var _j2 = 0; _j2 < quietCount; ++_j2) {
            var q = quietList[_j2];
            var qi = (color * 64 + moveFrom(q)) * 64 + moveTo(q);
            hh[qi] -= bonus + (bonus * hh[qi] / 512 | 0);
          }
        }
        break;
      }
    }
    if (!gain) quietList[quietCount++] = move;
    if (!inCheck && alpha === beta - 1 && quietCount > 1 + depth * depth >> (improving ? 0 : 1)) break;
  }
  historyCount--;
  if (!legalCount && !inQuiescence) return inCheck ? ply - MATE : 0;
  ttHashLo[idx] = lo;
  ttHashHi[idx] = hi;
  ttMove[idx] = ssMove[ply];
  ttDepth[idx] = Math.max(0, depth);
  ttScore[idx] = alpha;
  ttFlag[idx] = flag;
  return alpha;
}
function searchIteratively(p) {
  zero(hh);
  ssClear();
  ttClear();
  var score = 0;
  var alpha = -MATE;
  var beta = MATE;
  for (var depth = 1; depth <= info.depthLimit; ++depth) {
    var aspH = 16,
      aspL = 16;
    do {
      if (depth > 4) {
        alpha = score - aspL;
        beta = score + aspH;
      }
      score = searchAlpha(p, alpha, beta, depth, 0, 0);
      if (score <= alpha) {
        alpha -= aspL;
        aspL *= 2;
      } else if (score >= beta) {
        beta += aspH;
        aspH *= 2;
      } else break;
    } while (!info.stop);
    if (info.stop) break;
    if (info.timeLimit && now() - info.timeStart > Math.floor(info.timeLimit / 2)) break;
  }
  if (info.post) out("bestmove ".concat(moveToStr(ssMove[0]), "\n"));
}

// ---------------------------------------------------------------- UCI
function resetInfo() {
  info.timeStart = now();
  info.timeLimit = 0;
  info.depthLimit = MAX_PLY;
  info.nodesLimit = 0;
  info.nodes = 0;
  info.stop = false;
  info.post = true;
}
function tokenizer(str) {
  var i = 0;
  return function () {
    while (str[i] === ' ') i++;
    var st = i;
    while (i < str.length && str[i] !== ' ') i++;
    return str.slice(st, i);
  };
}
function parsePosition(p, rest) {
  var next = tokenizer(rest);
  var token = next();
  if (token === "fen") {
    var fen = "";
    while (true) {
      token = next();
      if (token === "" || token === "moves") break;
      fen += token + " ";
    }
    setFen(p, fen);
  } else {
    token = next();
    setFen(p, START_FEN);
  }
  historyCount = 0;
  if (token === "moves") while (true) {
    token = next();
    if (token === "") break;
    var m = strToMove(token);
    if (pieceTypeOn(p, moveTo(m)) !== PT_NB || pieceTypeOn(p, moveFrom(m)) === PAWN) historyCount = 0;
    getHash(p);
    historyLo[historyCount] = hashLo;
    historyHi[historyCount] = hashHi;
    historyCount++;
    makeMove(p, m);
  }
}
function parseGo(p, command) {
  resetInfo();
  var wtime = 0,
    btime = 0,
    winc = 0,
    binc = 0,
    movestogo = 32;
  var a;
  if ((a = command.indexOf("binc")) >= 0) binc = atoi(command.slice(a + 5));
  if ((a = command.indexOf("winc")) >= 0) winc = atoi(command.slice(a + 5));
  if ((a = command.indexOf("wtime")) >= 0) wtime = Math.max(1, atoi(command.slice(a + 6)));
  if ((a = command.indexOf("btime")) >= 0) btime = Math.max(1, atoi(command.slice(a + 6)));
  if ((a = command.indexOf("movestogo")) >= 0) movestogo = atoi(command.slice(a + 10));
  if ((a = command.indexOf("movetime")) >= 0) info.timeLimit = atoi(command.slice(a + 9));
  if ((a = command.indexOf("depth")) >= 0) info.depthLimit = atoi(command.slice(a + 6)) & 255;
  if ((a = command.indexOf("nodes")) >= 0) info.nodesLimit = atoi(command.slice(a + 5));
  var time = p.color === WHITE ? wtime : btime;
  var inc = p.color === WHITE ? winc : binc;
  if (time) info.timeLimit = Math.max(1, Math.min(trunc(time / movestogo) + inc, trunc(time / 2)));
  if (!info.timeLimit && !info.nodesLimit && info.depthLimit === MAX_PLY) info.timeLimit = INFINITE_LIMIT_MS;
  searchIteratively(p);
}
function uciCommand(line) {
  line = line.replace(/[\r\n]+/g, "");
  if (sw(line, "ucinewgame")) {/* nothing */}
  else if (sw(line, "uci")) out("id name ".concat(NAME, "\nuciok\n"));
  else if (sw(line, "isready")) out("readyok\n");
  else if (sw(line, "go")) parseGo(pos, line.slice(2));
  else if (sw(line, "position")) parsePosition(pos, line.slice(8));
}
init();
initPst();
setFen(pos, START_FEN);
var onmessage = function onmessage(e) {
  var d = e.data;
  if (typeof d !== 'string') return;
  var lines = d.split('\n');
  for (var i = 0; i < lines.length; i++) {
    var l = lines[i].replace(/\r/g, '');
    if (l.length) uciCommand(l);
  }
};