(() => {
  const PROTOCOL = 1;
  const PUBLIC_ID = "gda-bygamersites-public-v1";
  const S = {
    mode: "solo",
    peer: null,
    conn: null,
    conns: {},
    code: "",
    pid: 0,
    nextPid: 1,
    started: false,
    matchId: 0,
    ready: false,
    players: [],
    suppressClose: false,
  };
  const css = `.gda-online{position:fixed;inset:0;z-index:80;display:none;align-items:center;justify-content:center;background:#03050ccc;font:16px system-ui,sans-serif;color:#eef2ff}.gda-online.open{display:flex}.gda-online-card{width:min(560px,calc(100vw - 28px));padding:24px;background:#111827;border:1px solid #394866;border-radius:14px;box-shadow:0 20px 70px #0009}.gda-online h2{margin:0 0 8px}.gda-online p{color:#aeb9d4}.gda-online input{box-sizing:border-box;width:100%;padding:11px 12px;margin:6px 0 12px;border-radius:7px;border:1px solid #4b5b7e;background:#0b1020;color:#fff;font:inherit}.gda-online button{padding:10px 13px;margin:4px;border:1px solid #56688e;border-radius:7px;background:#283653;color:#fff;cursor:pointer;font:inherit}.gda-online button.primary{background:#bb2638;border-color:#e65361}.gda-online button:disabled{opacity:.45;cursor:not-allowed}.gda-online-row{display:flex;gap:8px;align-items:center}.gda-online-row>*{flex:1}.gda-online-code{font-size:34px;letter-spacing:8px;text-align:center;color:#ffd15c;margin:13px 0}.gda-online-list{padding:8px 0;border-block:1px solid #303d59;margin:12px 0}.gda-online-player{display:flex;justify-content:space-between;padding:6px 0}.gda-online-msg{min-height:22px;color:#ffbd72}.gda-online-close{float:right}.gda-online-note{font-size:13px;line-height:1.45}`;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);
  const root = document.createElement("section");
  root.className = "gda-online";
  root.innerHTML = `<div class="gda-online-card"><button class="gda-online-close" aria-label="Fechar">×</button><h2>Modo online · Duelo 1×1</h2><p class="gda-online-msg">O host mantém a sala e valida o estado da partida.</p><div class="gda-online-lobby"><input class="gda-online-name" maxlength="18" placeholder="Seu nome" autocomplete="nickname"><div class="gda-online-row"><button class="primary gda-public">Sala pública</button><button class="gda-create">Criar sala</button><button class="gda-join">Entrar com código</button></div><p class="gda-online-note">Na sala pública, o primeiro jogador vira host. Para jogar com alguém específico, compartilhe o código da sala privada.</p></div><div class="gda-online-room" style="display:none"><div class="gda-online-code"></div><p class="gda-online-note gda-online-instructions"></p><div class="gda-online-list"></div><div class="gda-online-row"><button class="primary gda-ready">Ficar pronto</button><button class="primary gda-start">Iniciar duelo</button></div><button class="gda-leave">Sair da sala</button></div></div>`;
  document.body.appendChild(root);

  const $ = (selector) => root.querySelector(selector);
  const msg = (text) => { $(".gda-online-msg").textContent = text; };
  const playerName = () => $(".gda-online-name").value.trim().slice(0, 18) || "Jogador";
  const open = () => root.classList.add("open");
  const close = () => root.classList.remove("open");
  const dispatch = (type, detail = {}) => window.dispatchEvent(new CustomEvent(type, { detail }));
  const isHost = () => S.mode === "host";
  const send = (conn, packet) => {
    if (conn && conn.open) {
      try { conn.send(packet); } catch (_) {}
    }
  };
  function broadcast(packet, except) {
    Object.entries(S.conns).forEach(([id, conn]) => {
      if (id !== String(except)) send(conn, packet);
    });
  }
  function clearPeer() {
    S.suppressClose = true;
    try { S.conn?.close(); } catch (_) {}
    Object.values(S.conns).forEach((conn) => { try { conn.close(); } catch (_) {} });
    try { S.peer?.destroy(); } catch (_) {}
    S.peer = null;
    S.conn = null;
    S.conns = {};
    S.suppressClose = false;
  }
  function fail(text, notifyGame = true) {
    const wasInGame = S.started;
    clearPeer();
    S.mode = "solo";
    S.started = false;
    S.ready = false;
    msg(text);
    if (notifyGame && wasInGame) dispatch("gda-online-disconnect", { reason: text });
  }
  function playerRow(label, status, host = false) {
    const row = document.createElement("div");
    row.className = "gda-online-player";
    const name = document.createElement("span");
    name.textContent = label + (host ? " ★" : "");
    const state = document.createElement("span");
    state.textContent = status;
    row.append(name, state);
    return row;
  }
  function renderPlayers() {
    const list = $(".gda-online-list");
    list.replaceChildren();
    const local = playerName();
    list.append(playerRow(local, isHost() ? "Host · pronto" : S.ready ? "Pronto" : "Aguardando", isHost()));
    if (isHost()) {
      Object.values(S.conns).forEach((conn) => list.append(playerRow(conn.name || "Jogador", conn.ready ? "Pronto" : "Aguardando")));
    } else {
      S.players.forEach((player) => list.append(playerRow(player.name || "Host", "Host", true)));
    }
    $(".gda-start").style.display = isHost() ? "" : "none";
    $(".gda-ready").style.display = isHost() ? "none" : "";
    $(".gda-start").disabled = !isHost() || S.started || Object.keys(S.conns).length !== 1 || !Object.values(S.conns).every((conn) => conn.ready);
    $(".gda-ready").disabled = isHost() || S.started;
    $(".gda-ready").textContent = S.ready ? "Pronto ✓" : "Ficar pronto";
    $(".gda-online-instructions").textContent = isHost()
      ? "Você controla o robô 1. Inicie quando o outro jogador estiver conectado e pronto."
      : "Você controla o robô 2. Marque que está pronto; o host inicia o duelo.";
  }
  function showRoom() {
    $(".gda-online-lobby").style.display = "none";
    $(".gda-online-room").style.display = "block";
    $(".gda-online-code").textContent = S.code;
    renderPlayers();
    open();
  }
  function hostLobby(code) {
    S.mode = "host";
    S.code = code;
    S.started = false;
    S.ready = true;
    S.nextPid = 1;
    showRoom();
    if (S.peer) S.peer.on("connection", wireHost);
    msg(code === "PÚBLICA" ? "Sala pública criada. Compartilhe a página; o próximo jogador poderá entrar." : `Sala ${code} criada. Compartilhe o código.`);
  }
  function createPeer(id, onOpen, onError) {
    if (typeof Peer === "undefined") {
      fail("PeerJS não carregou. Verifique a conexão com a internet.", false);
      return null;
    }
    let peer;
    try { peer = id ? new Peer(id, { debug: 0 }) : new Peer({ debug: 0 }); }
    catch (_) { fail("Não foi possível iniciar o PeerJS.", false); return null; }
    S.peer = peer;
    peer.on("open", onOpen);
    peer.on("error", (error) => {
      if (onError) onError(error);
      else fail("Erro PeerJS: " + (error?.type || "desconhecido"));
    });
    peer.on("disconnected", () => {
      if (S.started) dispatch("gda-online-disconnect", { reason: "A conexão de sinalização foi interrompida." });
    });
    return peer;
  }
  function playPublic() {
    clearPeer();
    S.mode = "solo";
    msg("Procurando a sala pública…");
    createPeer(PUBLIC_ID, () => hostLobby("PÚBLICA"), (error) => {
      if (error?.type === "unavailable-id") {
        try { S.peer?.destroy(); } catch (_) {}
        S.peer = null;
        joinPublic();
      } else fail("Erro PeerJS: " + (error?.type || "desconhecido"), false);
    });
  }
  function connectTo(id, code) {
    const peer = createPeer(null, () => {
      const conn = peer.connect(id, { serialization: "json", reliable: true });
      wireClient(conn, code);
      const timer = setTimeout(() => {
        if (!conn.open) fail("A sala não respondeu. Confira o código e tente novamente.", false);
      }, 14000);
      conn.on("open", () => clearTimeout(timer));
      conn.on("error", () => clearTimeout(timer));
    }, (error) => fail(error?.type === "peer-unavailable" ? "Sala não encontrada. Confira se o host ainda está conectado." : "Erro PeerJS: " + (error?.type || "desconhecido"), false));
    return peer;
  }
  function joinPublic() {
    msg("Entrando na sala pública…");
    connectTo(PUBLIC_ID, "PÚBLICA");
  }
  function createPrivate() {
    const code = window.prompt("Código de 4 letras para a sala:")?.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(code || "")) return msg("Use exatamente 4 letras.");
    clearPeer();
    S.code = code;
    msg("Criando sala privada…");
    createPeer("gda-" + code, () => hostLobby(code));
  }
  function joinPrivate() {
    const code = window.prompt("Digite o código de 4 letras:")?.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(code || "")) return msg("Use exatamente 4 letras.");
    clearPeer();
    msg("Conectando à sala privada…");
    connectTo("gda-" + code, code);
  }
  function wireClient(conn, code) {
    S.conn = conn;
    conn.on("open", () => {
      msg("Conectado. Aguardando a resposta do host…");
      send(conn, { t: "hello", protocol: PROTOCOL, name: playerName() });
    });
    conn.on("data", (packet) => {
      if (!packet || typeof packet !== "object") return;
      if (packet.t === "welcome") {
        if (packet.protocol !== PROTOCOL) return fail("Versões incompatíveis. Atualize a página e tente novamente.");
        S.mode = "client";
        S.pid = Number(packet.pid) || 1;
        S.code = code;
        S.started = false;
        S.ready = false;
        S.players = [{ name: String(packet.hostName || "Host").slice(0, 18), host: true }];
        showRoom();
        msg("Conectado ao host. Fique pronto para iniciar o duelo.");
      } else if (packet.t === "room") {
        S.players = [{ name: String(packet.hostName || "Host").slice(0, 18), host: true }];
        renderPlayers();
      } else if (packet.t === "start") {
        if (packet.protocol !== PROTOCOL) return fail("Versões incompatíveis. Atualize a página.");
        S.started = true;
        close();
        S.matchId = Number(packet.matchId) || Date.now();
        dispatch("gda-online-start", { mode: "versus", host: false, playerId: 1, protocol: PROTOCOL, matchId: S.matchId });
      } else if (packet.t === "game") {
        let size = 0;
        try { size = JSON.stringify(packet.data).length; } catch (_) { return; }
        if (size > 10000) return;
        dispatch("gda-online-data", { from: "host", data: packet.data });
      } else if (packet.t === "lobby") {
        S.started = false;
        S.ready = false;
        showRoom();
        msg("O duelo terminou. Marque-se pronto para jogar novamente.");
        dispatch("gda-online-lobby", { host: false });
      } else if (packet.t === "full") {
        fail("A sala já está cheia. O duelo aceita somente dois jogadores.", false);
      } else if (packet.t === "started") {
        fail("A partida já começou; aguarde a próxima sala.", false);
      } else if (packet.t === "reject") {
        fail(String(packet.message || "O host recusou a conexão."), false);
      }
    });
    conn.on("close", () => {
      if (!S.suppressClose) fail("Conexão com o host perdida.");
    });
    conn.on("error", (error) => {
      if (!S.suppressClose) fail("Conexão falhou: " + (error?.type || "PeerJS"));
    });
  }
  function wireHost(conn) {
    conn.on("open", () => {
      if (S.started) { send(conn, { t: "started" }); conn.close(); return; }
      if (Object.keys(S.conns).length >= 1) { send(conn, { t: "full" }); conn.close(); return; }
      const id = String(S.nextPid++);
      conn.pid = id;
      conn.name = "Jogador";
      conn.ready = false;
      S.conns[id] = conn;
      send(conn, { t: "welcome", protocol: PROTOCOL, pid: 1, mode: "versus", hostName: playerName() });
      broadcast({ t: "room", hostName: playerName() }, id);
      renderPlayers();
      msg("Oponente conectado. Aguardando que fique pronto.");
    });
    conn.on("data", (packet) => {
      if (!packet || typeof packet !== "object") return;
      if (packet.t === "hello") {
        if (packet.protocol !== PROTOCOL) { send(conn, { t: "reject", message: "Versões incompatíveis." }); return; }
        conn.name = String(packet.name || "Jogador").replace(/[<>]/g, "").slice(0, 18) || "Jogador";
        renderPlayers();
      } else if (packet.t === "ready" && !S.started) {
        conn.ready = !!packet.ready;
        renderPlayers();
        msg(conn.ready ? `${conn.name} está pronto.` : `${conn.name} ainda não está pronto.`);
      } else if (packet.t === "game") {
        let size = 0;
        try { size = JSON.stringify(packet.data).length; } catch (_) { return; }
        const now = Date.now();
        if (size > 10000 || now - (conn.lastGameAt || 0) < 8) return;
        conn.lastGameAt = now;
        dispatch("gda-online-data", { from: conn.pid || "1", data: packet.data });
      } else if (packet.t === "lobby" && S.started) {
        S.started = false;
        conn.ready = false;
        broadcast({ t: "lobby" });
        renderPlayers();
        msg("O jogador voltou ao lobby.");
        dispatch("gda-online-lobby", { host: true });
      }
    });
    conn.on("close", () => {
      if (S.suppressClose) return;
      const wasInGame = S.started;
      delete S.conns[conn.pid];
      renderPlayers();
      if (wasInGame) dispatch("gda-online-disconnect", { reason: "O oponente desconectou." });
      msg("O oponente saiu da sala.");
    });
    conn.on("error", (error) => {
      if (!S.suppressClose) msg("Conexão com o oponente: " + (error?.type || "erro"));
    });
  }
  function start() {
    if (!isHost() || S.started) return;
    const players = Object.values(S.conns);
    if (players.length !== 1) return msg("Aguarde o outro jogador entrar.");
    if (!players[0].ready) return msg("O outro jogador precisa ficar pronto primeiro.");
    S.started = true;
    S.matchId = Date.now();
    broadcast({ t: "start", protocol: PROTOCOL, mode: "versus", host: false, matchId: S.matchId });
    close();
    dispatch("gda-online-start", { mode: "versus", host: true, playerId: 0, protocol: PROTOCOL, matchId: S.matchId });
  }
  function setReady() {
    if (isHost() || S.mode !== "client" || S.started) return;
    S.ready = !S.ready;
    send(S.conn, { t: "ready", ready: S.ready });
    renderPlayers();
    msg(S.ready ? "Você está pronto. Aguardando o host." : "Pronto desmarcado.");
  }
  function returnToLobby() {
    if (!S.started) { showRoom(); return; }
    if (isHost()) {
      S.started = false;
      Object.values(S.conns).forEach((conn) => { conn.ready = false; });
      broadcast({ t: "lobby" });
      showRoom();
      msg("Duelo encerrado. Aguarde o oponente ficar pronto.");
      dispatch("gda-online-lobby", { host: true });
    } else {
      send(S.conn, { t: "lobby" });
      msg("Voltando ao lobby…");
    }
  }
  function leave() {
    const wasInGame = S.started;
    clearPeer();
    S.mode = "solo";
    S.started = false;
    S.ready = false;
    close();
    $(".gda-online-lobby").style.display = "block";
    $(".gda-online-room").style.display = "none";
    if (wasInGame) dispatch("gda-online-disconnect", { reason: "Você saiu da sala." });
  }

  $(".gda-public").onclick = playPublic;
  $(".gda-create").onclick = createPrivate;
  $(".gda-join").onclick = joinPrivate;
  $(".gda-ready").onclick = setReady;
  $(".gda-start").onclick = start;
  $(".gda-leave").onclick = leave;
  $(".gda-online-close").onclick = close;
  root.addEventListener("click", (event) => { if (event.target === root) close(); });

  window.GDAOnline = {
    open,
    close,
    returnToLobby,
    leave,
    broadcast(packet) {
      if (!S.started || !packet || typeof packet !== "object") return;
      if (isHost()) broadcast({ t: "game", data: packet });
      else send(S.conn, { t: "game", data: packet });
    },
    state: S,
  };
})();
