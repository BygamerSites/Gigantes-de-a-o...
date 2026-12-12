(() => {
  const PROTOCOL = 2;
  const GAME_PROTOCOL = 1;
  const PUBLIC_ID = "gda-bygamersites-public-v1";
  const S = {
    mode: "solo", peer: null, conn: null, conns: {}, code: "", pid: 0, nextPid: 1,
    started: false, matchId: 0, ready: false, players: [], gameMode: "versus",
    hostPlayer: { name: "Jogador", fighter: 0 }, hostTeam: null, selectedFighter: 0,
    suppressClose: false,
  };
  const css = `.gda-online{position:fixed;inset:0;z-index:80;display:none;align-items:center;justify-content:center;background:#03050cdd;font:16px system-ui,sans-serif;color:#eef2ff;overflow:auto;padding:14px;box-sizing:border-box}.gda-online.open{display:flex}.gda-online-card{width:min(760px,calc(100vw - 28px));max-height:calc(100dvh - 28px);overflow:auto;padding:22px;background:#111827;border:1px solid #394866;border-radius:14px;box-shadow:0 20px 70px #0009}.gda-online h2{margin:0 0 8px}.gda-online h3{margin:16px 0 6px}.gda-online p{color:#aeb9d4}.gda-online input{box-sizing:border-box;width:100%;padding:11px 12px;margin:6px 0 12px;border-radius:7px;border:1px solid #4b5b7e;background:#0b1020;color:#fff;font:inherit}.gda-online button{padding:10px 13px;margin:4px;border:1px solid #56688e;border-radius:7px;background:#283653;color:#fff;cursor:pointer;font:inherit}.gda-online button.primary{background:#bb2638;border-color:#e65361}.gda-online button:disabled{opacity:.45;cursor:not-allowed}.gda-online button.on{outline:2px solid #ffd15c;border-color:#ffd15c}.gda-online-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.gda-online-row>*{flex:1}.gda-online-code{font-size:34px;letter-spacing:8px;text-align:center;color:#ffd15c;margin:13px 0}.gda-online-list{padding:8px 0;border-block:1px solid #303d59;margin:12px 0}.gda-online-player{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid #253049}.gda-online-player:last-child{border:0}.gda-online-player span:last-child{text-align:right;color:#c3cee4}.gda-online-msg{min-height:22px;color:#ffbd72}.gda-online-close{float:right}.gda-online-note{font-size:13px;line-height:1.45}.gda-online-fighters{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px;margin:12px 0}.gda-online-fighter{margin:0!important;text-align:left;min-height:74px;border-color:#45516d!important}.gda-online-fighter small{display:block;color:#bec8de;font-size:12px}.gda-online-section{padding:12px 0;border-top:1px solid #303d59}.gda-online-hidden{display:none!important}@media(max-width:560px){.gda-online-card{padding:16px}.gda-online-row{display:grid;grid-template-columns:1fr}.gda-online-player{font-size:14px}}`;
  const style = document.createElement("style"); style.textContent = css; document.head.appendChild(style);
  const root = document.createElement("section"); root.className = "gda-online";
  root.innerHTML = `<div class="gda-online-card"><button class="gda-online-close" aria-label="Fechar">×</button><h2>Modo online</h2><p class="gda-online-msg">Escolha seu lutador antes de criar ou entrar em uma sala.</p>
    <div class="gda-online-select"><h3>1. Escolha seu lutador</h3><input class="gda-online-name" maxlength="18" placeholder="Seu nome" autocomplete="nickname"><div class="gda-online-fighters"></div><button class="primary gda-continue">Continuar</button></div>
    <div class="gda-online-lobby gda-online-hidden"><button class="gda-back-select">← Trocar lutador</button><h3>2. Criar ou entrar em uma sala</h3><div class="gda-online-row"><button class="primary gda-public">Sala pública</button><button class="gda-create">Criar sala privada</button><button class="gda-join">Entrar com código</button></div><p class="gda-online-note">Na sala pública, o primeiro jogador vira host. Salas privadas usam um código de quatro letras.</p></div>
    <div class="gda-online-room gda-online-hidden"><div class="gda-online-code"></div><div class="gda-online-section gda-mode-section"><h3>Modo da sala (host)</h3><div class="gda-online-row gda-mode-buttons"></div><p class="gda-online-note gda-mode-note"></p></div><div class="gda-online-section gda-team-section"><h3>Seu time</h3><div class="gda-online-row gda-team-buttons"><button data-team="0">Time 1</button><button data-team="1">Time 2</button></div><p class="gda-online-note">Cada participante escolhe seu próprio time. Os dois times precisam ter pelo menos um jogador.</p></div><div class="gda-online-list"></div><p class="gda-online-note gda-online-instructions"></p><div class="gda-online-row"><button class="primary gda-ready">Ficar pronto</button><button class="primary gda-start">Iniciar partida</button></div><button class="gda-leave">Sair da sala</button></div>
  </div>`;
  document.body.appendChild(root);
  const $ = (selector) => root.querySelector(selector);
  const msg = (text) => { $(".gda-online-msg").textContent = text; };
  const playerName = () => $(".gda-online-name").value.trim().slice(0, 18) || "Jogador";
  const open = () => root.classList.add("open");
  const close = () => root.classList.remove("open");
  const dispatch = (type, detail = {}) => window.dispatchEvent(new CustomEvent(type, { detail }));
  const isHost = () => S.mode === "host";
  const fighterList = () => window.GDAOnlineGame?.fighters?.() || [];
  const send = (conn, packet) => { if (conn && conn.open) { try { conn.send(packet); } catch (_) {} } };
  function broadcast(packet, except) { Object.entries(S.conns).forEach(([id, conn]) => { if (id !== String(except)) send(conn, packet); }); }
  function clearPeer() {
    S.suppressClose = true;
    try { S.conn?.close(); } catch (_) {}
    Object.values(S.conns).forEach((conn) => { try { conn.close(); } catch (_) {} });
    try { S.peer?.destroy(); } catch (_) {}
    S.peer = null; S.conn = null; S.conns = {}; S.suppressClose = false;
  }
  function fail(text, notifyGame = true) {
    const wasInGame = S.started; clearPeer(); S.mode = "solo"; S.started = false; S.ready = false;
    $(".gda-online-room").classList.add("gda-online-hidden"); $(".gda-online-lobby").classList.remove("gda-online-hidden");
    msg(text); if (notifyGame && wasInGame) dispatch("gda-online-disconnect", { reason: text });
  }
  function renderFighters() {
    const list = fighterList(), box = $(".gda-online-fighters"); box.replaceChildren();
    list.forEach((f, i) => {
      const b = document.createElement("button"); b.className = "gda-online-fighter" + (i === S.selectedFighter ? " on" : "");
      b.style.borderLeft = `5px solid ${f.acc || "#fff"}`; b.innerHTML = `<b>${String(f.n || `Lutador ${i + 1}`)}</b><small>${String(f.cor || "")}</small>`;
      b.onclick = () => { S.selectedFighter = i; renderFighters(); }; box.append(b);
    });
  }
  function enterLobbyChoices() {
    S.hostPlayer = { name: playerName(), fighter: S.selectedFighter }; $(".gda-online-select").classList.add("gda-online-hidden");
    $(".gda-online-lobby").classList.remove("gda-online-hidden"); msg(`Você escolheu ${fighterList()[S.selectedFighter]?.n || "seu lutador"}. Agora crie ou entre em uma sala.`);
  }
  function makePlayerList() {
    if (S.mode === "client") return Array.isArray(S.players) ? S.players : [];
    const players = [{ pid: 0, name: S.hostPlayer.name, fighter: S.hostPlayer.fighter, team: S.hostTeam, ready: true, host: true }];
    Object.values(S.conns).sort((a, b) => a.pid - b.pid).forEach((c) => players.push({ pid: c.pid, name: c.name || "Jogador", fighter: c.fighter ?? 0, team: c.team, ready: !!c.ready, host: false }));
    return players;
  }
  function modeRules(count) {
    if (count > 2 && !["teams", "ffa"].includes(S.gameMode)) S.gameMode = "teams";
    if (count <= 2 && ["teams", "ffa"].includes(S.gameMode)) { S.gameMode = "versus"; S.hostTeam = null; Object.values(S.conns).forEach((c) => { c.team = null; }); }
  }
  function syncRoom(except) { modeRules(makePlayerList().length); const packet = { t: "room", protocol: PROTOCOL, gameMode: S.gameMode, players: makePlayerList() }; broadcast(packet, except); renderRoom(); }
  function playerRow(p) {
    const row = document.createElement("div"); row.className = "gda-online-player";
    const left = document.createElement("span"), right = document.createElement("span");
    const fighter = fighterList()[Number(p.fighter)]?.n || "Lutador";
    left.textContent = `${p.name}${p.host ? " ★" : ""} · ${fighter}`;
    const team = S.gameMode === "teams" ? ` · Time ${p.team === 0 ? "1" : p.team === 1 ? "2" : "?"}` : "";
    right.textContent = `${p.host ? "Host" : p.ready ? "Pronto" : "Aguardando"}${team}`; row.append(left, right); return row;
  }
  function renderRoom() {
    const count = makePlayerList().length; modeRules(count);
    const list = $(".gda-online-list"); list.replaceChildren(); makePlayerList().forEach((p) => list.append(playerRow(p)));
    const modeSection = $(".gda-mode-section"), modeBox = $(".gda-mode-buttons"), modes = count === 2 ? [["story", "História em dupla"], ["versus", "Contra (1×1)"]] : count > 2 ? [["teams", "2 equipes"], ["ffa", "Todos contra todos"]] : [];
    modeSection.classList.toggle("gda-online-hidden", !isHost() || count < 2);
    modeBox.replaceChildren(); modes.forEach(([value, label]) => { const b = document.createElement("button"); b.textContent = label; b.classList.toggle("on", S.gameMode === value); b.onclick = () => { if (!isHost() || S.started) return; S.gameMode = value; if (value !== "teams") { S.hostTeam = null; Object.values(S.conns).forEach((c) => { c.team = null; }); } syncRoom(); msg(`Modo da sala: ${label}.`); }; modeBox.append(b); });
    $(".gda-mode-note").textContent = count > 2 ? "Com mais de 2 jogadores, história em dupla fica indisponível." : "Com exatamente 2 jogadores, escolha entre campanha cooperativa contra CPUs ou duelo.";
    const teamMode = count > 2 && S.gameMode === "teams";
    $(".gda-team-section").classList.toggle("gda-online-hidden", !teamMode);
    const myTeam = isHost() ? S.hostTeam : (makePlayerList().find((p) => p.pid === S.pid)?.team ?? null);
    $(".gda-team-buttons").querySelectorAll("button").forEach((b) => { const chosen = Number(b.dataset.team); b.classList.toggle("on", myTeam === chosen); b.disabled = S.started; });
    $(".gda-start").classList.toggle("gda-online-hidden", !isHost());
    $(".gda-ready").classList.toggle("gda-online-hidden", isHost());
    const allReady = Object.values(S.conns).every((c) => c.ready);
    const teams = makePlayerList().map((p) => p.team);
    const validTeams = teamMode && teams.every((t) => t === 0 || t === 1) && teams.includes(0) && teams.includes(1);
    const validMode = count === 2 ? ["story", "versus"].includes(S.gameMode) : count > 2 && (S.gameMode === "ffa" || S.gameMode === "teams" && validTeams);
    $(".gda-start").disabled = !isHost() || S.started || count < 2 || count > 4 || !allReady || !validMode;
    $(".gda-ready").disabled = isHost() || S.started;
    $(".gda-ready").textContent = S.ready ? "Pronto ✓" : "Ficar pronto";
    $(".gda-online-instructions").textContent = isHost()
      ? (teamMode ? "Escolha seu time. Inicie quando todos estiverem prontos e os dois times tiverem participantes." : "Você é o host e controla o primeiro lutador. Inicie quando todos estiverem prontos.")
      : (teamMode ? "Escolha seu time e marque que está pronto; o host inicia quando os dois times estiverem representados." : "Marque que está pronto; o host inicia a partida.");
  }
  function showRoom() {
    $(".gda-online-select").classList.add("gda-online-hidden"); $(".gda-online-lobby").classList.add("gda-online-hidden");
    $(".gda-online-room").classList.remove("gda-online-hidden"); $(".gda-online-code").textContent = S.code; renderRoom(); open();
  }
  function hostLobby(code) {
    S.mode = "host"; S.code = code; S.started = false; S.ready = true; S.nextPid = 1; S.gameMode = "versus"; S.hostTeam = null;
    showRoom(); if (S.peer) S.peer.on("connection", wireHost);
    msg(code === "PÚBLICA" ? "Sala pública criada. Outros jogadores podem entrar." : `Sala ${code} criada. Compartilhe o código.`); syncRoom();
  }
  function createPeer(id, onOpen, onError) {
    if (typeof Peer === "undefined") { fail("PeerJS não carregou. Verifique a conexão com a internet.", false); return null; }
    let peer; try { peer = id ? new Peer(id, { debug: 0 }) : new Peer({ debug: 0 }); }
    catch (_) { fail("Não foi possível iniciar o PeerJS.", false); return null; }
    S.peer = peer; peer.on("open", onOpen);
    peer.on("error", (error) => { if (onError) onError(error); else fail("Erro PeerJS: " + (error?.type || "desconhecido")); });
    peer.on("disconnected", () => { if (S.started) dispatch("gda-online-disconnect", { reason: "A conexão de sinalização foi interrompida." }); }); return peer;
  }
  function playPublic() {
    clearPeer(); S.mode = "solo"; msg("Procurando a sala pública…");
    createPeer(PUBLIC_ID, () => hostLobby("PÚBLICA"), (error) => { if (error?.type === "unavailable-id") { try { S.peer?.destroy(); } catch (_) {} S.peer = null; joinPublic(); } else fail("Erro PeerJS: " + (error?.type || "desconhecido"), false); });
  }
  function connectTo(id, code) {
    const peer = createPeer(null, () => {
      const conn = peer.connect(id, { serialization: "json", reliable: true }); wireClient(conn, code);
      const timer = setTimeout(() => { if (!conn.open) fail("A sala não respondeu. Confira o código e tente novamente.", false); }, 14000);
      conn.on("open", () => clearTimeout(timer)); conn.on("error", () => clearTimeout(timer));
    }, (error) => fail(error?.type === "peer-unavailable" ? "Sala não encontrada. Confira se o host ainda está conectado." : "Erro PeerJS: " + (error?.type || "desconhecido"), false)); return peer;
  }
  function joinPublic() { msg("Entrando na sala pública…"); connectTo(PUBLIC_ID, "PÚBLICA"); }
  function createPrivate() {
    const code = window.prompt("Código de 4 letras para a sala:")?.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(code || "")) return msg("Use exatamente 4 letras.");
    clearPeer(); S.code = code; msg("Criando sala privada…"); createPeer("gda-" + code, () => hostLobby(code));
  }
  function joinPrivate() {
    const code = window.prompt("Digite o código de 4 letras:")?.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(code || "")) return msg("Use exatamente 4 letras.");
    clearPeer(); msg("Conectando à sala privada…"); connectTo("gda-" + code, code);
  }
  function wireClient(conn, code) {
    S.conn = conn;
    conn.on("open", () => { msg("Conectado. Aguardando a resposta do host…"); send(conn, { t: "hello", protocol: PROTOCOL, name: S.hostPlayer.name, fighter: S.selectedFighter }); });
    conn.on("data", (packet) => {
      if (!packet || typeof packet !== "object") return;
      if (packet.t === "welcome") {
        if (packet.protocol !== PROTOCOL) return fail("Versões incompatíveis. Atualize a página e tente novamente.");
        S.mode = "client"; S.pid = Number(packet.pid) || 1; S.code = code; S.started = false; S.ready = false; S.gameMode = packet.gameMode || "versus"; S.players = Array.isArray(packet.players) ? packet.players : [];
        showRoom(); msg("Conectado ao host. Confira seu time e fique pronto.");
      } else if (packet.t === "room") {
        if (packet.protocol !== PROTOCOL) return;
        S.players = Array.isArray(packet.players) ? packet.players : []; S.gameMode = packet.gameMode || S.gameMode; renderRoom();
      } else if (packet.t === "start") {
        if (packet.protocol !== PROTOCOL || !Array.isArray(packet.players)) return fail("Versões incompatíveis. Atualize a página.");
        S.started = true; S.matchId = Number(packet.matchId) || Date.now(); close();
        dispatch("gda-online-start", { mode: packet.gameMode, host: false, playerId: S.pid, players: packet.players, protocol: GAME_PROTOCOL, matchId: S.matchId });
      } else if (packet.t === "game") {
        let size = 0; try { size = JSON.stringify(packet.data).length; } catch (_) { return; }
        if (size > 12000) return; dispatch("gda-online-data", { from: "host", data: packet.data });
      } else if (packet.t === "lobby") {
        S.started = false; S.ready = false; S.gameMode = packet.gameMode || S.gameMode; S.players = Array.isArray(packet.players) ? packet.players : S.players; showRoom(); msg("A partida terminou. Fique pronto para jogar novamente."); dispatch("gda-online-lobby", { host: false });
      } else if (packet.t === "full") fail("A sala já está cheia. Ela aceita até quatro jogadores.", false);
      else if (packet.t === "started") fail("A partida já começou; aguarde a próxima sala.", false);
      else if (packet.t === "reject") fail(String(packet.message || "O host recusou a conexão."), false);
    });
    conn.on("close", () => { if (!S.suppressClose) fail("Conexão com o host perdida."); });
    conn.on("error", (error) => { if (!S.suppressClose) fail("Conexão falhou: " + (error?.type || "PeerJS")); });
  }
  function lowestSeat() { for (let id = 1; id <= 3; id++) if (!S.conns[id]) return id; return 0; }
  function wireHost(conn) {
    conn.on("open", () => {
      if (S.started) { send(conn, { t: "started" }); conn.close(); return; }
      const pid = lowestSeat(); if (!pid) { send(conn, { t: "full" }); conn.close(); return; }
      conn.pid = pid; conn.name = "Jogador"; conn.fighter = 0; conn.team = null; conn.ready = false; conn.lastGameAt = 0; S.conns[String(pid)] = conn;
      send(conn, { t: "welcome", protocol: PROTOCOL, pid, gameMode: S.gameMode, players: makePlayerList() }); syncRoom(); msg("Jogador conectado. Aguardando lutador, time e confirmação de pronto.");
    });
    conn.on("data", (packet) => {
      if (!packet || typeof packet !== "object") return;
      if (packet.t === "hello") {
        if (packet.protocol !== PROTOCOL) { send(conn, { t: "reject", message: "Versões incompatíveis." }); return; }
        conn.name = String(packet.name || "Jogador").replace(/[<>]/g, "").slice(0, 18) || "Jogador";
        const fighter = Number(packet.fighter); conn.fighter = Number.isInteger(fighter) && fighter >= 0 && fighter < fighterList().length ? fighter : 0; syncRoom();
      } else if (packet.t === "ready" && !S.started) { conn.ready = !!packet.ready; syncRoom(); msg(conn.ready ? `${conn.name} está pronto.` : `${conn.name} ainda não está pronto.`); }
      else if (packet.t === "team" && !S.started && S.gameMode === "teams") { const team = Number(packet.team); if (team === 0 || team === 1) { conn.team = team; syncRoom(); } }
      else if (packet.t === "game") {
        let size = 0; try { size = JSON.stringify(packet.data).length; } catch (_) { return; }
        const now = Date.now(); if (size > 12000 || now - (conn.lastGameAt || 0) < 8) return; conn.lastGameAt = now;
        dispatch("gda-online-data", { from: String(conn.pid), data: packet.data });
      } else if (packet.t === "lobby" && S.started) {
        S.started = false; Object.values(S.conns).forEach((c) => { c.ready = false; }); broadcast({ t: "lobby", gameMode: S.gameMode, players: makePlayerList() }); renderRoom(); msg("Um jogador voltou ao lobby."); dispatch("gda-online-lobby", { host: true });
      }
    });
    conn.on("close", () => {
      if (S.suppressClose) return; const wasInGame = S.started; delete S.conns[String(conn.pid)];
      modeRules(makePlayerList().length); syncRoom(); renderRoom();
      if (wasInGame) dispatch("gda-online-disconnect", { reason: `${conn.name || "Um jogador"} desconectou.` }); msg(`${conn.name || "Um jogador"} saiu da sala.`);
    });
    conn.on("error", (error) => { if (!S.suppressClose) msg("Conexão com o jogador: " + (error?.type || "erro")); });
  }
  function canStart() {
    const players = makePlayerList(), count = players.length;
    if (!isHost() || S.started || count < 2 || count > 4 || !Object.values(S.conns).every((c) => c.ready)) return false;
    if (count === 2) return ["story", "versus"].includes(S.gameMode);
    if (count > 2 && S.gameMode === "ffa") return true;
    if (count > 2 && S.gameMode === "teams") { const teams = players.map((p) => p.team); return teams.every((t) => t === 0 || t === 1) && teams.includes(0) && teams.includes(1); }
    return false;
  }
  function start() {
    if (!canStart()) return msg("Revise o modo, os times e o status de todos os jogadores.");
    S.started = true; S.matchId = Date.now(); const players = makePlayerList();
    broadcast({ t: "start", protocol: PROTOCOL, gameMode: S.gameMode, players, matchId: S.matchId }); close();
    dispatch("gda-online-start", { mode: S.gameMode, host: true, playerId: 0, players, protocol: GAME_PROTOCOL, matchId: S.matchId });
  }
  function setReady() {
    if (isHost() || S.mode !== "client" || S.started) return;
    S.ready = !S.ready; send(S.conn, { t: "ready", ready: S.ready }); renderRoom(); msg(S.ready ? "Você está pronto. Aguardando o host." : "Pronto desmarcado.");
  }
  function setTeam(team) {
    if (S.started || S.gameMode !== "teams") return;
    if (isHost()) { S.hostTeam = team; syncRoom(); }
    else { send(S.conn, { t: "team", team }); const p = S.players.find((x) => Number(x.pid) === S.pid); if (p) p.team = team; renderRoom(); }
  }
  function returnToLobby() {
    if (!S.started) { showRoom(); return; }
    if (isHost()) { S.started = false; Object.values(S.conns).forEach((conn) => { conn.ready = false; }); broadcast({ t: "lobby", gameMode: S.gameMode, players: makePlayerList() }); showRoom(); msg("Partida encerrada. Aguarde os outros jogadores ficarem prontos."); dispatch("gda-online-lobby", { host: true }); }
    else { send(S.conn, { t: "lobby" }); msg("Voltando ao lobby…"); }
  }
  function leave() {
    const wasInGame = S.started; clearPeer(); S.mode = "solo"; S.started = false; S.ready = false; close();
    $(".gda-online-room").classList.add("gda-online-hidden"); $(".gda-online-lobby").classList.remove("gda-online-hidden");
    if (wasInGame) dispatch("gda-online-disconnect", { reason: "Você saiu da sala." }); msg("Você saiu da sala. Pode criar ou entrar em outra.");
  }
  function requestRestart(data = {}) { if (isHost()) { broadcast({ t: "game", data: { ...data, protocol: GAME_PROTOCOL } }); } else send(S.conn, { t: "game", data: { ...data, protocol: GAME_PROTOCOL } }); }

  $(".gda-continue").onclick = enterLobbyChoices;
  $(".gda-back-select").onclick = () => { $(".gda-online-lobby").classList.add("gda-online-hidden"); $(".gda-online-select").classList.remove("gda-online-hidden"); msg("Escolha o lutador que vai usar nesta sala."); };
  $(".gda-public").onclick = playPublic; $(".gda-create").onclick = createPrivate; $(".gda-join").onclick = joinPrivate;
  $(".gda-ready").onclick = setReady; $(".gda-start").onclick = start; $(".gda-leave").onclick = leave;
  $(".gda-team-buttons").addEventListener("click", (event) => { const b = event.target.closest("button[data-team]"); if (b) setTeam(Number(b.dataset.team)); });
  $(".gda-online-close").onclick = close; root.addEventListener("click", (event) => { if (event.target === root) close(); });
  renderFighters();

  window.GDAOnline = {
    open() { renderFighters(); $(".gda-online-select").classList.remove("gda-online-hidden"); $(".gda-online-lobby").classList.add("gda-online-hidden"); $(".gda-online-room").classList.add("gda-online-hidden"); open(); },
    close, returnToLobby, leave,
    broadcast(packet) { if (!S.started || !packet || typeof packet !== "object") return; if (isHost()) broadcast({ t: "game", data: packet }); else send(S.conn, { t: "game", data: packet }); },
    restart(packet) { if (!S.started || !packet || typeof packet !== "object") return; requestRestart(packet); },
    state: S,
  };
})();
