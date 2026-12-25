// Quest 2's new heart-piece places (see 67_pieces.js). Fixed: made once by tools/pieces.mjs, then
// kept (and free to edit by hand). caves: hidden caves holding a piece; open: pieces out on the land.
(function (HH) {
'use strict';
HH.quests.PIECES_Q2 = {
  caves: {
    pieceC1: { at: [0,6], hidden: 'push', text: 'A SLIVER OF HEART. IT WAS KEEPING MY TEA WARM.' },
    pieceC2: { at: [20,10], hidden: 'bomb', text: 'IT GLOWS AT NIGHT. I PREFER THE DARK. GO ON.' },
    pieceC3: { at: [0,15], hidden: 'burn', text: 'SOMEONE BROKE A HEARTSTONE INTO FOUR. HERE IS ONE OF THEM.' },
    pieceC4: { at: [18,11], hidden: 'bomb', text: 'THE TIDE BROUGHT IT IN. THE TIDE CAN HAVE IT BACK THROUGH YOU.' },
    pieceC5: { at: [5,13], hidden: 'bomb', text: 'DO NOT ASK WHERE IT CAME FROM. I DO NOT KNOW EITHER.' },
    pieceC6: { at: [12,13], hidden: 'burn', text: 'IT HUMS WHEN YOU HOLD IT. TAKE IT BEFORE IT HUMS AT ME AGAIN.' },
    pieceC7: { at: [1,8], hidden: 'push', text: 'I FOUND THIS IN A GULL NEST. THE GULL DID NOT MIND. MUCH.' },
    pieceC8: { at: [15,9], hidden: 'bomb', text: 'THE OLD SHRINE CRUMBLED AND THIS ROLLED OUT. A SIGN, SURELY.' },
    pieceC9: { at: [4,11], hidden: 'burn', text: 'FINDERS KEEPERS. YOU FOUND ME, SO YOU KEEP IT.' },
    pieceC10: { at: [15,5], hidden: 'bomb', text: 'FOUR OF THESE MAKE A WHOLE ONE. OR SO MY GRANDMOTHER SAID.' },
    pieceC11: { at: [31,15], hidden: 'bomb', text: 'I MEANT TO FIND THE OTHER THREE. MY KNEES DISAGREED.' },
    pieceC12: { at: [8,1], hidden: 'push', text: 'WARM, RED, AND NOT QUITE WHOLE. LIKE MOST OF US.' },
    pieceC13: { at: [20,6], hidden: 'burn', text: 'YOU FOUND MY HIDING HOLE. FAIR IS FAIR. TAKE THE PIECE.' },
    pieceC14: { at: [10,15], hidden: 'push', text: 'ROCK, ROCK, ROCK, HEART. THEN MORE ROCK. KEEP IT.' },
  },
  open: {
    pieceO1: [30,8],
    pieceO2: [3,7],
    pieceO3: [2,5],
    pieceO4: [26,3],
    pieceO5: [14,4],
    pieceO6: [22,11],
    pieceO7: [20,15],
    pieceO8: [28,7],
    pieceO9: [1,2],
    pieceO10: [19,1],
    pieceO11: [30,11],
    pieceO12: [13,12],
    pieceO13: [20,12],
    pieceO14: [27,10],
  },
};
})(globalThis.HH = globalThis.HH || {});
