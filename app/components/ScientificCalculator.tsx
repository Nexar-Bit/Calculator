"use client";

import { useState, useCallback } from "react";

type AngleMode = "DEG" | "RAD";

const toRad = (deg: number) => (deg * Math.PI) / 180;

function evaluate(expr: string, angleMode: AngleMode): number {
  // Replace scientific function tokens with Math calls
  let processed = expr
    .replace(/sin\(/g, angleMode === "DEG" ? "_sin(" : "Math.sin(")
    .replace(/cos\(/g, angleMode === "DEG" ? "_cos(" : "Math.cos(")
    .replace(/tan\(/g, angleMode === "DEG" ? "_tan(" : "Math.tan(")
    .replace(/asin\(/g, angleMode === "DEG" ? "_asin(" : "Math.asin(")
    .replace(/acos\(/g, angleMode === "DEG" ? "_acos(" : "Math.acos(")
    .replace(/atan\(/g, angleMode === "DEG" ? "_atan(" : "Math.atan(")
    .replace(/log\(/g, "Math.log10(")
    .replace(/ln\(/g, "Math.log(")
    .replace(/sqrt\(/g, "Math.sqrt(")
    .replace(/cbrt\(/g, "Math.cbrt(")
    .replace(/abs\(/g, "Math.abs(")
    .replace(/\^/g, "**")
    .replace(/π/g, String(Math.PI))
    .replace(/e(?![0-9])/g, String(Math.E));

  const _sin = (x: number) => Math.sin(toRad(x));
  const _cos = (x: number) => Math.cos(toRad(x));
  const _tan = (x: number) => Math.tan(toRad(x));
  const _asin = (x: number) => (Math.asin(x) * 180) / Math.PI;
  const _acos = (x: number) => (Math.acos(x) * 180) / Math.PI;
  const _atan = (x: number) => (Math.atan(x) * 180) / Math.PI;

  // eslint-disable-next-line no-new-func
  return Function(
    "_sin", "_cos", "_tan", "_asin", "_acos", "_atan",
    `"use strict"; return (${processed});`
  )(_sin, _cos, _tan, _asin, _acos, _atan);
}

interface ButtonProps {
  label: string;
  onClick: () => void;
  variant?: "number" | "operator" | "function" | "action" | "equals" | "memory";
  wide?: boolean;
}

function CalcButton({ label, onClick, variant = "number", wide = false }: ButtonProps) {
  const base =
    "flex items-center justify-center rounded-xl text-sm font-semibold transition-all duration-100 active:scale-95 select-none cursor-pointer h-12";
  const widthClass = wide ? "col-span-2" : "";
  const variants: Record<string, string> = {
    number: "bg-slate-700 hover:bg-slate-600 text-white",
    operator: "bg-slate-600 hover:bg-slate-500 text-amber-400",
    function: "bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs",
    action: "bg-slate-600 hover:bg-slate-500 text-red-400",
    equals: "bg-amber-500 hover:bg-amber-400 text-white",
    memory: "bg-slate-800 hover:bg-slate-700 text-purple-400 text-xs",
  };

  return (
    <button
      className={`${base} ${widthClass} ${variants[variant]}`}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

export default function ScientificCalculator() {
  const [display, setDisplay] = useState("0");
  const [expression, setExpression] = useState("");
  const [angleMode, setAngleMode] = useState<AngleMode>("DEG");
  const [memory, setMemory] = useState(0);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  const appendToExpr = useCallback(
    (val: string) => {
      if (justEvaluated && /[0-9(π]/.test(val)) {
        setExpression(val);
        setDisplay(val);
        setJustEvaluated(false);
        return;
      }
      if (justEvaluated) {
        setJustEvaluated(false);
      }
      const next = expression === "0" && /^[0-9]$/.test(val) ? val : expression + val;
      setExpression(next);
      setDisplay(next);
    },
    [expression, justEvaluated]
  );

  const handleEquals = useCallback(() => {
    if (!expression) return;
    try {
      const result = evaluate(expression, angleMode);
      const resultStr = Number.isFinite(result)
        ? parseFloat(result.toPrecision(12)).toString()
        : result > 0
        ? "Infinity"
        : result < 0
        ? "-Infinity"
        : "Error";
      setHistory((h) => [`${expression} = ${resultStr}`, ...h.slice(0, 9)]);
      setDisplay(resultStr);
      setExpression(resultStr);
      setJustEvaluated(true);
    } catch {
      setDisplay("Error");
      setExpression("");
    }
  }, [expression, angleMode]);

  const handleClear = () => {
    setDisplay("0");
    setExpression("");
    setJustEvaluated(false);
  };

  const handleBackspace = () => {
    if (justEvaluated) {
      handleClear();
      return;
    }
    const next = expression.slice(0, -1);
    setExpression(next);
    setDisplay(next || "0");
  };

  const handleToggleSign = () => {
    if (!expression) return;
    const next = expression.startsWith("-") ? expression.slice(1) : "-" + expression;
    setExpression(next);
    setDisplay(next);
  };

  const handlePercent = () => {
    try {
      const val = evaluate(expression, angleMode);
      const result = (val / 100).toString();
      setExpression(result);
      setDisplay(result);
    } catch { /* empty */ }
  };

  // Memory operations
  const mStore = () => {
    try { setMemory(evaluate(expression, angleMode)); } catch { /* empty */ }
  };
  const mRecall = () => {
    const s = memory.toString();
    setExpression(s);
    setDisplay(s);
  };
  const mAdd = () => {
    try { setMemory((m) => m + evaluate(expression, angleMode)); } catch { /* empty */ }
  };
  const mClear = () => setMemory(0);

  const ap = appendToExpr;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="flex gap-6 items-start">
        {/* Calculator */}
        <div className="bg-slate-900 rounded-2xl shadow-2xl p-4 w-80 border border-slate-700">
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <span className="text-slate-400 text-xs font-medium tracking-widest uppercase">
              Scientific
            </span>
            <button
              className="text-xs px-2 py-1 rounded-md bg-slate-800 text-cyan-400 font-mono border border-slate-600 hover:bg-slate-700 transition-colors"
              onClick={() => setAngleMode((m) => (m === "DEG" ? "RAD" : "DEG"))}
            >
              {angleMode}
            </button>
          </div>

          {/* Display */}
          <div className="bg-slate-950 rounded-xl p-4 mb-4 border border-slate-800 min-h-[80px] flex flex-col items-end justify-end">
            <div className="text-slate-500 text-xs font-mono w-full text-right truncate h-4">
              {expression && !justEvaluated ? expression : ""}
            </div>
            <div className="text-white text-3xl font-mono tracking-tight break-all text-right leading-tight">
              {display.length > 14 ? display.slice(0, 14) + "…" : display}
            </div>
            {memory !== 0 && (
              <div className="text-purple-400 text-xs font-mono mt-1">M: {memory}</div>
            )}
          </div>

          {/* Memory Row */}
          <div className="grid grid-cols-4 gap-2 mb-2">
            <CalcButton label="MC" onClick={mClear} variant="memory" />
            <CalcButton label="MR" onClick={mRecall} variant="memory" />
            <CalcButton label="M+" onClick={mAdd} variant="memory" />
            <CalcButton label="MS" onClick={mStore} variant="memory" />
          </div>

          {/* Scientific Row 1 */}
          <div className="grid grid-cols-4 gap-2 mb-2">
            <CalcButton label="sin" onClick={() => ap("sin(")} variant="function" />
            <CalcButton label="cos" onClick={() => ap("cos(")} variant="function" />
            <CalcButton label="tan" onClick={() => ap("tan(")} variant="function" />
            <CalcButton label="π" onClick={() => ap("π")} variant="function" />
          </div>

          {/* Scientific Row 2 */}
          <div className="grid grid-cols-4 gap-2 mb-2">
            <CalcButton label="asin" onClick={() => ap("asin(")} variant="function" />
            <CalcButton label="acos" onClick={() => ap("acos(")} variant="function" />
            <CalcButton label="atan" onClick={() => ap("atan(")} variant="function" />
            <CalcButton label="e" onClick={() => ap("e")} variant="function" />
          </div>

          {/* Scientific Row 3 */}
          <div className="grid grid-cols-4 gap-2 mb-2">
            <CalcButton label="log" onClick={() => ap("log(")} variant="function" />
            <CalcButton label="ln" onClick={() => ap("ln(")} variant="function" />
            <CalcButton label="√" onClick={() => ap("sqrt(")} variant="function" />
            <CalcButton label="x²" onClick={() => ap("^2")} variant="function" />
          </div>

          {/* Scientific Row 4 */}
          <div className="grid grid-cols-4 gap-2 mb-3">
            <CalcButton label="xʸ" onClick={() => ap("^")} variant="function" />
            <CalcButton label="∛" onClick={() => ap("cbrt(")} variant="function" />
            <CalcButton label="|x|" onClick={() => ap("abs(")} variant="function" />
            <CalcButton label="(" onClick={() => ap("(")} variant="function" />
          </div>

          {/* Main Keypad */}
          <div className="grid grid-cols-4 gap-2">
            {/* Row 1 */}
            <CalcButton label="AC" onClick={handleClear} variant="action" />
            <CalcButton label="+/-" onClick={handleToggleSign} variant="action" />
            <CalcButton label="%" onClick={handlePercent} variant="action" />
            <CalcButton label="÷" onClick={() => ap("/")} variant="operator" />

            {/* Row 2 */}
            <CalcButton label="7" onClick={() => ap("7")} />
            <CalcButton label="8" onClick={() => ap("8")} />
            <CalcButton label="9" onClick={() => ap("9")} />
            <CalcButton label="×" onClick={() => ap("*")} variant="operator" />

            {/* Row 3 */}
            <CalcButton label="4" onClick={() => ap("4")} />
            <CalcButton label="5" onClick={() => ap("5")} />
            <CalcButton label="6" onClick={() => ap("6")} />
            <CalcButton label="−" onClick={() => ap("-")} variant="operator" />

            {/* Row 4 */}
            <CalcButton label="1" onClick={() => ap("1")} />
            <CalcButton label="2" onClick={() => ap("2")} />
            <CalcButton label="3" onClick={() => ap("3")} />
            <CalcButton label="+" onClick={() => ap("+")} variant="operator" />

            {/* Row 5 */}
            <CalcButton label=")" onClick={() => ap(")")} variant="operator" />
            <CalcButton label="0" onClick={() => ap("0")} />
            <CalcButton label="." onClick={() => ap(".")} />
            <CalcButton label="=" onClick={handleEquals} variant="equals" />
          </div>

          {/* Backspace */}
          <button
            className="mt-2 w-full h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-red-400 text-sm font-semibold transition-all active:scale-95"
            onClick={handleBackspace}
          >
            ⌫ Backspace
          </button>
        </div>

        {/* History Panel */}
        {history.length > 0 && (
          <div className="bg-slate-900 rounded-2xl shadow-2xl p-4 w-64 border border-slate-700">
            <div className="flex items-center justify-between mb-3">
              <span className="text-slate-400 text-xs font-medium tracking-widest uppercase">
                History
              </span>
              <button
                className="text-xs text-red-400 hover:text-red-300 transition-colors"
                onClick={() => setHistory([])}
              >
                Clear
              </button>
            </div>
            <div className="space-y-2">
              {history.map((entry, i) => (
                <div
                  key={i}
                  className="bg-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-slate-300 border border-slate-700 hover:border-slate-500 transition-colors cursor-pointer"
                  onClick={() => {
                    const result = entry.split(" = ")[1];
                    if (result) {
                      setExpression(result);
                      setDisplay(result);
                    }
                  }}
                >
                  {entry}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
