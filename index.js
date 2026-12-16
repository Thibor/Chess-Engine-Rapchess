// ---------------------------------------------------------------- move helpers (based on rapchess.js)
// Squares: 0 = a8 ... 63 = h1 (the same numbering as the engine and the board fields f0..f63).
// Move: int32 from | to << 8 | promo << 16 (promo == PT_NB means no promotion).

function FormatMove(m){
return moveToStr(m);
}

function GenerateValidMoves(){
var list = new Int32Array(MAX_MOVE);
var kingSq = pos.kingSq[pos.color === WHITE ? 0 : 1];
var inCheck = isAttacked(pos, kingSq, pos.color ^ COLOR_MASK);
var n = moveGen(pos, list, false, inCheck);
var moves = [];
var np = new Position();
for(var i = 0; i < n; i++){
	np.copyFrom(pos);
	if(makeMove(np, list[i]))
		moves.push(list[i]);
}
return moves;
}

function EmoToGmo(emo){
if(!emo || emo.length < 4)return null;
var move = strToMove(emo);
var moves = GenerateValidMoves();
for(var i = 0; i < moves.length; i++)
	if(moves[i] == move)
		return moves[i];
return null;
}

function GmoToXmo(gmo){
return {s:moveFrom(gmo),d:moveTo(gmo),p:'q'};
}

// xmo = {s:from square, d:to square, p:promotion piece}; returns a legal move or null
function XmoToGmo(xmo){
if(xmo.s < 0 || xmo.s > 63 || xmo.d < 0 || xmo.d > 63)return null;
var promo = {'n':KNIGHT,'b':BISHOP,'r':ROOK,'q':QUEEN}[xmo.p];
if(promo === undefined)promo = QUEEN;
var moves = GenerateValidMoves();
for(var i = 0; i < moves.length; i++){
	var m = moves[i];
	if(moveFrom(m) != xmo.s || moveTo(m) != xmo.d)continue;
	var mp = movePromo(m);
	if(mp == PT_NB || mp == promo)
		return m;
}
return null;
}

function cHistory(){
this.fen = '';
this.list = [];
}

cHistory.prototype.Add = function(m){
this.list.push(m);
}

cHistory.prototype.Clear=function(){
this.fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
this.list = [];
}

cHistory.prototype.StrMoves=function(){
var s = '';
for(var n = 0;n < this.list.length;n++)
	s += ' ' + this.list[n];
return s;
}

var cRapuci=function(){}

cRapuci.prototype.GetInt=function(tokens,key,shift,def){
for (var i=0; i < tokens.length; i++)
	if (tokens[i] == key)
		return parseInt(tokens[i + shift]);
return def;
}

cRapuci.prototype.GetStr=function(tokens,key){
for (var i=0; i < tokens.length; i++)
	if (tokens[i] == key)
		return tokens[i+1];
return '';
}

cRapuci.prototype.GetStrToEnd=function(tokens,key,def){
var val='';
for (var i=0; i < tokens.length; i++)
	if (tokens[i] == key){
		for (var j=i+1; j < tokens.length; j++)
			val += tokens[j] + ' ';
		return val;
	}
return def;
}

function cEngine(){
this.engine = null;	
this.owner = null;
this.name = '';
this.author = '';
this.file = '';	
this.goparam = '';	
}

cEngine.prototype.DoMove = function(){
$('#uciBody').empty();	
this.engine.postMessage('position fen ' + History.fen + ' moves' + History.StrMoves());
this.engine.postMessage('go ' + this.goparam);	
}

cEngine.prototype.Init = function(file,param){
this.name = '';
this.author = '';
this.file = file;
this.goparam = param;
this.Stop();
this.engine = new Worker(file + '.js');
this.engine.owner = this;
this.engine.onmessage = function(e){
	var message = e.data;
	message = message.trim();
	message = message.replace(/\s+/g,' ');
	var tokens  = message.split(' ');
	if (tokens[0] == 'bestmove'){
		Chess.DoEngineMove(tokens[1]);
	}else if (tokens[0] == 'info'){
		var s='';
		var mate = Rapuci.GetStr(tokens,'score');
		var score = Rapuci.GetInt(tokens,'score',2,false);
		var depth = Rapuci.GetInt(tokens,'depth',1);
		var seldepth = Rapuci.GetInt(tokens,'seldepth',1,0);
		var nps = Rapuci.GetInt(tokens,'nps',1,false);
		var pv = Rapuci.GetStrToEnd(tokens,'pv',false);
		var sDepth = depth;
		if(depth){
			if(seldepth)sDepth += '/' + seldepth;
			s += 'depth ' + sDepth + ' ';
		}
		if(nps){
			var nls = nps.toLocaleString();
			s += 'nps ' +nls + ' ';
		}
		if(pv)
			s+='pv '+ pv;
		if(score !== false){
			if(score > 0)score='+' + score;
			if(mate == 'mate')score += 'M';
			$('#output').text(this.owner.name + ' score ' + score + ' ' + s);
		}
		if(pv){
			this.pv = pv;
			this.sDepth = sDepth;
			$('#uciBody').prepend('<tr><td class="taright">'+score+'</td><td class="tacenter">' + sDepth + '</td><td>' + pv + '</td><tr>');
		}
	}else if (tokens[0] == 'id'){
		var a = Rapuci.GetStrToEnd(tokens,'author');
		var n = Rapuci.GetStrToEnd(tokens,'name');
		if(a)this.owner.author = a;
		if(n)this.owner.name = n;
		$('#output').text(this.owner.name + ' ' + this.owner.author);
	}
}
this.engine.postMessage('uci');
this.engine.postMessage('ucinewgame');
}

cEngine.prototype.Stop = function(){
if(this.engine)this.engine.terminate();
this.engine = null;
}

function cChess(){
this.fieldS = -1;
this.animating = false;
}

cChess.prototype.AfterAnimation=function(){
this.animating = false;
this.Render();
if(GenerateValidMoves().length == 0){
	var kingSq = pos.kingSq[pos.color === WHITE ? 0 : 1];
	var inCheck = isAttacked(pos, kingSq, pos.color ^ COLOR_MASK);
	if(inCheck)
		$('#output').text('Checkmate - ' + (pos.color === WHITE ? 'black' : 'white') + ' wins');
	else
		$('#output').text('Stalemate');
	return;
}
if(pos.color === BLACK)
	Engine.DoMove();
}

cChess.prototype.Animate = function(isou,ides){
this.animating = true;
$('.field').removeClass('hovered');
$('#f'+this.fieldS).addClass('hovered');
var fs = $('#f'+isou).position();
var fd = $('#f'+ides).position();
var delx = fd.left - fs.left;
var dely = fd.top - fs.top;
$('#p'+isou).animate({'left':delx,'top':dely},{
	duration:'slow',
	start:function(){$(this).css('z-index',200)},
	complete:function(){
		Chess.AfterAnimation();
	}
});
}

cChess.prototype.DoEngineMove=function(emo){
var gmo = EmoToGmo(emo);
if(!gmo){
	$('#output').text('Illegal engine move: ' + emo);
	return false;
}
this.DoMove(gmo);
return true;
}

cChess.prototype.DoMove=function(gmo){
History.Add(FormatMove(gmo));
makeMove(pos,gmo);
var xmo = GmoToXmo(gmo);	
this.fieldS = xmo.d;
this.Animate(xmo.s,xmo.d);
}

cChess.prototype.NewGame = function(){
$('.piece').stop(true);
this.animating = false;
this.fieldS = -1;
setFen(pos,START_FEN);
this.Render();
History.Clear();
var file = $('#inEngine').val();
var param = $('#inParam').val();
Engine.Init(file,param);
}

cChess.prototype.Render = function(){
this.RenderBoard();
this.RenderPiece();
}

cChess.prototype.RenderBoard = function(){
var hor = 'ABCDEFGH';
var table = $('<table>');
for(y1=0;y1<10;++y1){
	var tr=$('<tr>');
	var fy = this.rotate ?y1:9-y1;
	for(x1 = 0; x1 < 10; ++x1){
		var td = $('<td>');
		var fx = this.rotate ? 9 - x1 : x1;
		if(y1==0 || y1==9)
			if(x1>0 && x1<9)$(td).text(hor.charAt(fx-1));
		if(x1==0 || x1==9)
			if(y1>0 && y1<9)$(td).text(fy);
		if(y1>0 && y1<9 && x1>0 && x1<9){
			$(td).addClass('field');
			var f = ((8-fy)*8+(fx-1));
			var z = this.rotate ? 8 - fy : fy;
			$('<div>').addClass('boadiv').attr('id','d'+f).appendTo(td);
			$(td).attr('id','f'+f);
			$(td).data('number',f);
			$(td).data('numberz',z);
			var bgColor = (y1 ^ x1) & 1;
			if (bgColor)
				$(td).addClass('fieldb');
			else
				$(td).addClass('fieldw');
		}else $(td).addClass('fieldn');
		$(tr).append(td);
	}
	$(table).append(tr);
}
$('#board').empty().append(table);
$('.field').droppable({hoverClass:'hovered'});
$('.field').click(function(){
	Chess.SetSelected($(this).data('number'));
});
$('#f'+this.fieldS).addClass('hovered');
}

cChess.prototype.RenderPiece = function(){
var rn = ['p','n','b','r','q','k'];
for(var i = 0;i < 64;i++){
	var piece = pos.board[i];
	var pt = getPieceType(piece);
	if(pt < PT_NB){
		var pieceName = rn[pt];
		pieceName += (getPieceColor(piece) == BLACK) ? 'b' : 'w';
		var p = $('<div>').attr('id','p'+i).data('number',i).addClass('piece '+pieceName).appendTo('#d'+i);
	}
}	
$('.piece').draggable({cursor:'pointer',containment: '#board',zIndex:300,
	revert:function(socket){
		return !Chess.SetSelected($(socket).data('number'));
	},
	start: function(){
		Chess.fieldS = $(this).data('number');
	}
});
$('.piece').click(function(){
	Chess.SetSelected($(this).data('number'));
});
}

cChess.prototype.SetSelected=function(i){
var gmo = null;
if(pos.color === WHITE && !this.animating)
	gmo = XmoToGmo({s:this.fieldS,d:i,p:'q'});
if(gmo){
	$('#p'+this.fieldS).data('number',i);
	this.DoMove(gmo);
	return true;
}else{
	$('.field').removeClass('hovered');
	$('#f'+i).addClass('hovered');
	this.fieldS = i;
	return false;
}
}