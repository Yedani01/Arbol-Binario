const validacion = /^[A-Za-z0-9+\-*/() \t]+$/;
const $ = s => document.querySelector(s);
const btn = $("#btn_generar"), arbol = $("#contenido_arbol");

const estilos = {
  color: '#e22f2fff',
  outline: false,
  endPlugOutline: false,
  endPlugSize: 1,
  startPlug: 'behind',
  endPlug: 'behind',
  path: 'straight',
  size: 2
};

const nodo = (v, id) => `<div class='col-2 align-self-end'><span id="${id}" class='btn btn-success rounded-circle'>${v}<span></div>`;
const nodo2 = (v, id) => `<div class='col-2'><span id="${id}" class='btn btn-primary rounded-circle'>${v}<span></div>`;
const pos = (id, x, y) => { const s = document.getElementById(id).parentElement; s.style.position = 'absolute'; s.style.left = x + 'px'; s.style.top = y + 'px'; };
const clean = () => { (window.__lines || []).forEach(l => l.remove()); window.__lines = []; };

const prec = o => o === '+' || o === '-' ? 1 : o === '*' || o === '/' ? 2 : 0;
const isNum = t => /^[0-9A-Za-z]+$/.test(t);
const isOp = t => /[+\-*/]/.test(t);

function tok(expr) {
  const t = (expr.replace(/\s+/g, '').match(/([A-Za-z0-9]+|\+|\-|\*|\/|\(|\))/g) || []), out = [];
  for (let i = 0; i < t.length; i++) {
    const c = t[i], p = out[out.length - 1], un = (c === '+' || c === '-') && (i === 0 || p === '(' || isOp(p));
    if (un && c === '+') continue;
    if (un && c === '-') out.push('0', '-');
    else out.push(c);
  }
  return out;
}

function parenOK(tk) { let d = 0; for (const t of tk) { if (t === '(') d++; else if (t === ')' && --d < 0) return false; } return d === 0; }
function top1op(tk) { let depth = 0, c = 0; for (const t of tk) { if (t === '(') depth++; else if (t === ')') depth--; else if (depth === 0 && isOp(t) && ++c > 1) return false; } return c >= 1; }
function seqOK(tk) {
  if (!tk.length || isOp(tk[0]) || isOp(tk.at(-1))) return false;
  for (let i = 0; i < tk.length - 1; i++) {
    const a = tk[i], b = tk[i + 1];
    if ((isNum(a) && (isNum(b) || b === '(')) || (a === ')' && (isNum(b) || b === '('))) return false;
    if ((isOp(a) && (isOp(b) || b === ')')) || (a === '(' && (isOp(b) || b === ')'))) return false;
  }
  return true;
}

function toRPN(tk) {
  const out = [], ops = [];
  for (const t of tk) {
    if (isNum(t)) out.push(t);
    else if (isOp(t)) { while (ops.length && isOp(ops.at(-1)) && prec(ops.at(-1)) >= prec(t)) out.push(ops.pop()); ops.push(t); }
    else if (t === '(') ops.push(t);
    else { while (ops.length && ops.at(-1) !== '(') out.push(ops.pop()); if (!ops.length) throw Error('Paréntesis mal colocado'); ops.pop(); }
  }
  while (ops.length) { const top = ops.pop(); if (top === '(' || top === ')') throw Error('Paréntesis mal colocado'); out.push(top); }
  return out;
}

function rpn2ast(r) {
  const s = [];
  for (const t of r) {
    if (isNum(t)) s.push({ t: 'n', v: t, id: 'n' + Math.random() });
    else { const b = s.pop(), a = s.pop(); if (!a || !b) throw Error('Expresión incompleta'); s.push({ t: 'o', v: t, id: 'n' + Math.random(), l: a, r: b }); }
  }
  if (s.length !== 1) throw Error('Expresión inválida'); return s[0];
}

function place(root) {
  let x = 0; const X = 60, Y = 80, W = arbol.clientWidth || 800, C = W / 2;
  let maxDepth = 0;
  (function dfs(n, d = 0) { if (!n) return; if (n.t === 'o') dfs(n.l, d + 1); n.px = C + (x++ - 3) * X; n.py = 40 + d * Y; maxDepth = Math.max(maxDepth, d); if (n.t === 'o') dfs(n.r, d + 1); })(root);
  arbol.style.height = (maxDepth * Y + 150) + "px";
}

function draw(n) {
  arbol.innerHTML += (n.t === 'n' ? nodo : nodo2)(n.v, n.id);
  pos(n.id, n.px, n.py);
  if (n.t === 'o') {
    draw(n.l); draw(n.r);
    window.__lines.push(new LeaderLine(document.getElementById(n.id), document.getElementById(n.l.id), estilos));
    window.__lines.push(new LeaderLine(document.getElementById(n.id), document.getElementById(n.r.id), estilos));
  }
}

function preorden(n, res = []) { if (!n) return; res.push(n.v); preorden(n.l, res); preorden(n.r, res); return res; }
function inorden(n, res = []) { if (!n) return; inorden(n.l, res); res.push(n.v); inorden(n.r, res); return res; }
function postorden(n, res = []) { if (!n) return; postorden(n.l, res); postorden(n.r, res); res.push(n.v); return res; }

btn.addEventListener("click", () => {
  const expr = ($("#expresion").value || '').trim();
  if (!validacion.test(expr)) {
    Swal.fire({
      icon: 'error',
      title: 'Entrada inválida',
      text: 'Solo se permiten letras, números y operadores.',
      confirmButtonColor: '#3085d6'
    });
    return;
  }
  try {
    const tk = tok(expr);
    if (!parenOK(tk)) {
      Swal.fire({
        icon: 'warning',
        title: 'Paréntesis incorrectos',
        text: 'Verifica los paréntesis y vuelve a intentarlo.',
        confirmButtonColor: '#d33'
      });
      return;
    }
    if (!seqOK(tk)) {
      Swal.fire({
        icon: 'error',
        title: 'Secuencia errónea',
        text: 'La expresión contiene una secuencia no válida.',
        confirmButtonColor: '#3085d6'
      });
      return;
    }
    if (!top1op(tk)) {
      Swal.fire({
        icon: 'info',
        title: 'Operadores mal ubicados',
        text: 'Evita operadores consecutivos sin paréntesis.',
        confirmButtonColor: '#3085d6'
      });
      return;
    }

    clean(); 
    arbol.innerHTML = '';
    const ast = rpn2ast(toRPN(tk));
    place(ast); 
    draw(ast);

    document.getElementById("preorden").innerText = "Preorden: " + preorden(ast).join(", ");
    document.getElementById("inorden").innerText = "Inorden: " + inorden(ast).join(", ");
    document.getElementById("postorden").innerText = "Postorden: " + postorden(ast).join(", ");

    Swal.fire({
      icon: 'success',
      title: 'Árbol creado',
      text: 'La expresión se generó correctamente.',
      timer: 1500,
      showConfirmButton: false
    });

  } catch (e) {
    console.error(e);
    Swal.fire({
      icon: 'error',
      title: 'Fallo inesperado',
      text: e.message,
      confirmButtonColor: '#d33'
    });
  }
});
