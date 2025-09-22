// src/pages/Dashboard.js
import React, { useState, useEffect } from "react";
import { database, auth } from "../firebase/firebaseConfig";
import { ref, push, onValue, remove } from "firebase/database";
import { signOut } from "firebase/auth";
import { uploadToCloudinary } from "../utils/cloudinary";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const Dashboard = () => {
  const [trades, setTrades] = useState([]);
  const [filteredTrades, setFilteredTrades] = useState([]);
  const [asset, setAsset] = useState("");
  const [symbol, setSymbol] = useState("");
  const [result, setResult] = useState("Win");
  const [rr, setRR] = useState("");
  const [strategy, setStrategy] = useState("");
  const [session, setSession] = useState("");
  const [notes, setNotes] = useState("");
  const [beforeScreenshot, setBeforeScreenshot] = useState(null);
  const [afterScreenshot, setAfterScreenshot] = useState(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [winRate, setWinRate] = useState(0);
  const [avgRR, setAvgRR] = useState("0:0");
  const [totalTrades, setTotalTrades] = useState(0);
  const [wins, setWins] = useState(0);
  const [losses, setLosses] = useState(0);
  const [mostProfitableAsset, setMostProfitableAsset] = useState("N/A");
  const [modalScreenshot, setModalScreenshot] = useState(null);

  // Fetch trades
  useEffect(() => {
    const tradesRef = ref(database, "trades");
    onValue(tradesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const tradesArray = Object.keys(data)
          .map((key) => ({
            id: key,
            ...data[key],
          }))
          .reverse();
        setTrades(tradesArray);
      } else {
        setTrades([]);
      }
    });
  }, []);

  // Filter trades and calculate stats
  useEffect(() => {
    const filtered = trades.filter((trade) => {
      if (!startDate && !endDate) return true;
      const tradeDate = new Date(trade.date);
      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;
      if (start && end) return tradeDate >= start && tradeDate <= end;
      if (start) return tradeDate >= start;
      if (end) return tradeDate <= end;
      return true;
    });
    setFilteredTrades(filtered);

    // Stats for last 10 trades
    const last10 = filtered.slice(0, 10);
    const winCount = last10.filter((t) => t.result === "Win").length;
    setWinRate(
      last10.length ? ((winCount / last10.length) * 100).toFixed(0) : 0
    );

    let totalRRCalc = 0;
    last10.forEach((trade) => {
      const [reward, risk] = trade.rr.split(":").map(Number);
      if (!isNaN(reward) && !isNaN(risk) && risk !== 0)
        totalRRCalc += reward / risk;
    });
    setAvgRR(
      last10.length ? (totalRRCalc / last10.length).toFixed(2) + ":1" : "0:0"
    );

    setTotalTrades(filtered.length);
    const winTotal = filtered.filter((t) => t.result === "Win").length;
    const lossTotal = filtered.filter((t) => t.result === "Loss").length;
    setWins(winTotal);
    setLosses(lossTotal);

    // Most profitable asset
    const assetProfitMap = {};
    filtered.forEach((trade) => {
      if (!trade.asset || !trade.rr) return;
      const [reward] = trade.rr.split(":").map(Number);
      if (!assetProfitMap[trade.asset]) assetProfitMap[trade.asset] = 0;
      if (trade.result === "Win") assetProfitMap[trade.asset] += reward;
      else assetProfitMap[trade.asset] -= 1;
    });
    const profitableAsset = Object.keys(assetProfitMap).length
      ? Object.keys(assetProfitMap).reduce((a, b) =>
          assetProfitMap[a] > assetProfitMap[b] ? a : b
        )
      : "N/A";
    setMostProfitableAsset(profitableAsset);
  }, [trades, startDate, endDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!strategy || !session || !rr) {
      alert("Please fill Strategy, Session, and RR.");
      return;
    }

    let beforeUrl = "",
      afterUrl = "";
    if (beforeScreenshot)
      beforeUrl = await uploadToCloudinary(beforeScreenshot);
    if (afterScreenshot) afterUrl = await uploadToCloudinary(afterScreenshot);

    await push(ref(database, "trades"), {
      asset,
      symbol,
      result,
      rr,
      strategy,
      session,
      notes,
      beforeScreenshot: beforeUrl,
      afterScreenshot: afterUrl,
      date: new Date().toISOString(),
    });

    setAsset("");
    setSymbol("");
    setResult("Win");
    setRR("");
    setStrategy("");
    setSession("");
    setNotes("");
    setBeforeScreenshot(null);
    setAfterScreenshot(null);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this trade?")) {
      await remove(ref(database, `trades/${id}`));
    }
  };

  const handleLogout = async () => await signOut(auth);

  // Build equity-style PnL data
  const initialBalance = 100; // 100% starting equity
  const pnlData = filteredTrades.reduce((acc, trade, index) => {
    const [reward, risk] = trade.rr.split(":").map(Number);
    const lastEquity = acc.length ? acc[acc.length - 1].equity : initialBalance;

    // Convert to % change per trade
    const pnlPercent = trade.result === "Win" ? reward * 1 : -1; // 1% risk per trade
    const newEquity = lastEquity + (lastEquity * pnlPercent) / 100;

    acc.push({
      trade: index + 1,
      pnl: pnlPercent > 0 ? `+${pnlPercent}%` : `${pnlPercent}%`,
      equity: parseFloat(newEquity.toFixed(2)),
    });
    return acc;
  }, []);

  const pnlDataWithStart = [
    { trade: 0, pnl: "0%", equity: initialBalance },
    ...pnlData,
  ];

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <h1>Pipmatryx - Trading Dashboard</h1>
        <button style={styles.logoutBtn} onClick={handleLogout}>
          Logout
        </button>
      </header>

      {/* Stats Panel */}
      <div style={styles.statsPanel}>
        <div style={styles.statCard}>
          <h3>Total Trades</h3>
          <p>{totalTrades}</p>
        </div>
        <div style={styles.statCard}>
          <h3>Wins</h3>
          <p>{wins}</p>
        </div>
        <div style={styles.statCard}>
          <h3>Losses</h3>
          <p>{losses}</p>
        </div>
        <div style={styles.statCard}>
          <h3>Win Rate (last 10)</h3>
          <p>{winRate}%</p>
        </div>
        <div style={styles.statCard}>
          <h3>Avg RR (last 10)</h3>
          <p>{avgRR}</p>
        </div>
        <div style={styles.statCard}>
          <h3>Most Profitable Asset</h3>
          <p>{mostProfitableAsset}</p>
        </div>
      </div>

      {/* Filters Panel */}
      <div style={styles.filtersPanel}>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          style={styles.filterInput}
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          style={styles.filterInput}
        />
      </div>

      {/* Add Trade + PnL Graph */}
      <div style={styles.formGraphContainer}>
        {/* Add Trade Form */}
        <form style={styles.form} onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Asset Traded"
            value={asset}
            onChange={(e) => setAsset(e.target.value)}
            style={styles.input}
            required
          />
          <input
            type="text"
            placeholder="Symbol (optional)"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            style={styles.input}
          />
          <select
            value={result}
            onChange={(e) => setResult(e.target.value)}
            style={styles.input}
          >
            <option value="Win">Win</option>
            <option value="Loss">Loss</option>
          </select>
          <select
            value={rr}
            onChange={(e) => setRR(e.target.value)}
            style={styles.input}
            required
          >
            <option value="">Select RR</option>
            <option value="2:1">2RR</option>
            <option value="3:1">3RR</option>
            <option value="4:1">4RR</option>
          </select>
          <select
            value={strategy}
            onChange={(e) => setStrategy(e.target.value)}
            style={styles.input}
            required
          >
            <option value="">Select Strategy</option>
            <option value="Breakout/Retest">Breakout/Retest</option>
            <option value="Demand/Supply">Demand/Supply</option>
            <option value="PDH/PDL">PDH/PDL</option>
          </select>
          <select
            value={session}
            onChange={(e) => setSession(e.target.value)}
            style={styles.input}
            required
          >
            <option value="">Select Session</option>
            <option value="Tokyo">Tokyo</option>
            <option value="London">London</option>
            <option value="New York">New York</option>
          </select>
          <textarea
            placeholder="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={styles.textarea}
          />
          <label style={{ color: "#00ccff" }}>Before Trade Screenshot</label>
          <input
            type="file"
            onChange={(e) => setBeforeScreenshot(e.target.files[0])}
            style={styles.input}
          />
          <label style={{ color: "#00ccff" }}>After Trade Screenshot</label>
          <input
            type="file"
            onChange={(e) => setAfterScreenshot(e.target.files[0])}
            style={styles.input}
          />
          <button type="submit" style={styles.button}>
            Add Trade
          </button>
        </form>

        {/* PnL Graph */}
        <div style={styles.graphContainer}>
          <h3 style={{ textAlign: "center", marginBottom: "10px" }}>
            Equity Curve
          </h3>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={pnlDataWithStart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#444" />
              <XAxis
                dataKey="trade"
                label={{ value: "Trade #", position: "insideBottom", offset: -5 }}
              />
              <YAxis
                label={{ value: "Equity (%)", angle: -90, position: "insideLeft" }}
                domain={["auto", "auto"]}
              />
              <Tooltip
                formatter={(value, name) =>
                  name === "equity" ? [`${value}%`, "Equity"] : [value, "PnL"]
                }
              />
              <Line
                type="monotone"
                dataKey="equity"
                stroke="#00ccff"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Trades Table */}
      <table style={styles.table}>
        <thead>
          <tr>
            <th style={styles.th}>Asset</th>
            <th style={styles.th}>Symbol</th>
            <th style={styles.th}>Result</th>
            <th style={styles.th}>RR</th>
            <th style={styles.th}>Strategy</th>
            <th style={styles.th}>Session</th>
            <th style={styles.th}>Notes</th>
            <th style={styles.th}>Before</th>
            <th style={styles.th}>After</th>
            <th style={styles.th}>Date</th>
            <th style={styles.th}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredTrades.map((trade) => (
            <tr
              key={trade.id}
              style={{
                borderLeft: `5px solid ${
                  trade.result === "Win" ? "limegreen" : "red"
                }`,
              }}
            >
              <td style={styles.td}>{trade.asset}</td>
              <td style={styles.td}>{trade.symbol}</td>
              <td
                style={{
                  ...styles.td,
                  color: trade.result === "Win" ? "limegreen" : "red",
                  fontWeight: "bold",
                }}
              >
                {trade.result}
              </td>
              <td style={styles.td}>{trade.rr}</td>
              <td style={styles.td}>{trade.strategy}</td>
              <td style={styles.td}>{trade.session}</td>
              <td style={styles.td}>{trade.notes}</td>
              <td style={styles.td}>
                {trade.beforeScreenshot && (
                  <img
                    src={trade.beforeScreenshot}
                    alt={`Before trade - ${trade.asset}`}
                    style={styles.thumbnail}
                    onClick={() => setModalScreenshot(trade.beforeScreenshot)}
                  />
                )}
              </td>
              <td style={styles.td}>
                {trade.afterScreenshot && (
                  <img
                    src={trade.afterScreenshot}
                    alt={`After trade - ${trade.asset}`}
                    style={styles.thumbnail}
                    onClick={() => setModalScreenshot(trade.afterScreenshot)}
                  />
                )}
              </td>
              <td style={styles.td}>
                {new Date(trade.date).toLocaleString()}
              </td>
              <td style={styles.td}>
                <button
                  style={styles.deleteBtn}
                  onClick={() => handleDelete(trade.id)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Screenshot Modal */}
      {modalScreenshot && (
        <div style={styles.modal} onClick={() => setModalScreenshot(null)}>
          <img
            src={modalScreenshot}
            alt="Trade Screenshot"
            style={styles.modalImage}
          />
        </div>
      )}
    </div>
  );
};

// --- Styles ---
const styles = {
  container: {
    fontFamily: "'Roboto', sans-serif",
    backgroundColor: "#0d1b2a",
    color: "#fff",
    minHeight: "100vh",
    padding: "20px",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
  },
  logoutBtn: {
    backgroundColor: "#e74c3c",
    color: "#fff",
    border: "none",
    padding: "8px 12px",
    borderRadius: "6px",
    cursor: "pointer",
  },
  statsPanel: {
    display: "flex",
    gap: "15px",
    marginBottom: "20px",
    flexWrap: "wrap",
  },
  statCard: {
    backgroundColor: "#1b2a44",
    padding: "15px",
    borderRadius: "8px",
    flex: "1",
    minWidth: "140px",
    textAlign: "center",
    boxShadow: "0 3px 10px rgba(0,0,0,0.3)",
  },
  filtersPanel: { display: "flex", gap: "10px", marginBottom: "20px" },
  filterInput: {
    padding: "6px 10px",
    borderRadius: "6px",
    border: "none",
    outline: "none",
  },
  formGraphContainer: {
    display: "flex",
    gap: "20px",
    marginBottom: "30px",
  },
  form: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    backgroundColor: "#1b2a44",
    padding: "15px",
    borderRadius: "8px",
  },
  input: {
    padding: "10px",
    borderRadius: "6px",
    border: "none",
    outline: "none",
    backgroundColor: "#0d1b2a",
    color: "#fff",
  },
  textarea: {
    padding: "10px",
    borderRadius: "6px",
    border: "none",
    outline: "none",
    backgroundColor: "#0d1b2a",
    color: "#fff",
    resize: "vertical",
  },
  button: {
    padding: "12px",
    borderRadius: "6px",
    border: "none",
    backgroundColor: "#0099ff",
    color: "#fff",
    fontWeight: "bold",
    cursor: "pointer",
  },
  deleteBtn: {
    padding: "6px 10px",
    borderRadius: "6px",
    border: "none",
    backgroundColor: "#e74c3c",
    color: "#fff",
    cursor: "pointer",
  },
  graphContainer: {
    flex: 1,
    backgroundColor: "#1b2a44",
    padding: "15px",
    borderRadius: "8px",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    marginTop: "20px",
  },
  th: {
    padding: "10px",
    borderBottom: "1px solid #333",
    textAlign: "left",
  },
  td: {
    padding: "10px",
    borderBottom: "1px solid #333",
  },
  thumbnail: {
    width: "60px",
    height: "40px",
    objectFit: "cover",
    cursor: "pointer",
    borderRadius: "4px",
  },
  modal: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(0,0,0,0.8)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modalImage: { maxWidth: "90%", maxHeight: "90%" },
};

export default Dashboard;

