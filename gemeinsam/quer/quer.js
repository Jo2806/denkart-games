// ---- Tablet in landscape: gemeinsam/quer/, don't edit it here ----
// The board has far more room there, so the largest size of a cell (or of a number in it) may grow too. Use QU(n) for every such limit
function QU(n){return matchMedia("(orientation:landscape) and (min-width:900px) and (min-height:600px)").matches?n*1.75:n}
// ---- End of the tablet in landscape ----
