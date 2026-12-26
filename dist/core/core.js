"use strict";
(() => {
  var __typeError = (msg) => {
    throw TypeError(msg);
  };
  var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
  var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
  var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
  var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);

  // src/core/i18n-de.ts
  var TEXTOS_DE = {
    // genericos
    "ui.avancado": "Erweitert",
    "ui.avancadoTitle": "Zeigt alle Steuerungen sowie die Tabs Diagnose und Einstellungen",
    "ui.modo": "Modus",
    "ui.presetsAria": "Presets",
    "ui.abasAria": "Bereiche",
    "ui.abaAvancada": "Erweiterter Tab",
    "ui.dicaBadge": "TIPP",
    "ui.copiar": "Kopieren",
    "ui.copiado": "Kopiert",
    "ui.falhou": "Fehlgeschlagen",
    "ui.copiarCoordTitle": "Aufgel\xF6ste Koordinate kopieren",
    "ui.semCoordTitle": "Keine aufgel\xF6ste Koordinate",
    "ui.ultimaResolucao": "Letzte Aufl\xF6sung",
    "ui.aguardandoPano": "Warte auf Pano\u2026",
    "ui.falhaResolver": "Aufl\xF6sung fehlgeschlagen",
    "ui.oculto": "verborgen",
    "ui.pais": "Land",
    "ui.onde": "WO",
    "ui.confianca": "Vertrauen",
    "ui.palpite": "Sch\xE4tzung",
    "ui.distancia": "Distanz",
    "ui.latencia": "Latenz",
    "ui.pano": "Pano",
    "ui.pistasTitulo": "Hinweise (lokales OCR)",
    "ui.pistasVazio": "Kein OCR in dieser Runde (Host: --ocr oder --ia)",
    "ui.pistasPaises": "Wahrscheinliche L\xE4nder",
    "ui.pistasIdiomas": "Sprachen",
    "ui.pistasPlacas": "Kennzeichen",
    "ui.pistasTlds": "Domains",
    "ui.pistasTelefones": "Telefonnummern",
    "ui.pistasTexto": "OCR-Text",
    "ui.pistasSemPistas": "keine Text-Hinweise",
    "ui.pistasMotivos": "Gr\xFCnde",
    "ui.iaTitulo": "Lokale KI (GeoCLIP)",
    "ui.iaVazio": "Optionales KI-Paket nicht installiert \xB7 im lokalen Hub herunterladen (1 Klick, ~210 MB)",
    "ui.iaErro": "KI fehlgeschlagen: {erro}",
    "ui.iaModelo": "Modell {v}",
    "ui.iaTempo": "{ms} ms",
    "ui.iaCandidato": "{lat}, {lng} \xB7 {pct}%",
    "ui.semCoordenada": "keine Koordinate",
    "ui.real": "echt",
    "ui.palpiteLower": "Sch\xE4tzung",
    "ui.legenda": "echt {real} \xB7 Sch\xE4tzung {palpite}",
    "ui.distLine": "Sch\xE4tzung \u2192 echt {dist}",
    "ui.autoOffBanner": "Auto-pin aus \xB7 automatisches GUESS aus",
    "ui.ultimaAcao": "Letzte Aktion: {acao} \u2014 {motivo}",
    "ui.autoResumo": "Auto-pin {pin} \xB7 automatisches GUESS {guess} \xB7 nur bei Bewegung: {move}",
    "ui.on": "an",
    "ui.off": "aus",
    "ui.sim": "ja",
    "ui.nao": "nein",
    "ui.autoplayOff": "Autoplay aus",
    "ui.autoplayOn": "Autoplay an \xB7 Modus {modo}",
    "ui.modoSolo": "solo",
    "ui.modoTeam": "team (2v2)",
    "ui.modoDaily": "daily",
    "ui.modoCompetitive": "competitive (Rangliste)",
    "ui.requeue": "requeue {v}",
    "ui.maxHora": "max {n}/h",
    "ui.cooldown": "Cooldown {n}s",
    "ui.paraDerrotas": "Stopp nach {n} Niederlagen",
    "ui.semParadaDerrotas": "kein Niederlagenlimit",
    "ui.legitResumo": "legit: gibt 1 alle {n} {unidade}{sufixo} ab",
    "ui.vitorias": "Siege",
    "ui.partidas": "Partien",
    "ui.ignoradoTeam": " (im Team ignoriert)",
    "ui.ignoradoDaily": " (im Daily ignoriert)",
    "ui.ignoradoCompetitive": " (im Competitive ignoriert)",
    "ui.ciclo": "Zyklus {atual}/{total} \xB7 abgegeben {cedidas}",
    "ui.proximaCedida": "n\xE4chste Abgabe",
    "ui.pausadoF7": "PAUSIERT (F7)",
    "ui.hostNaoConectado": "Host nicht verbunden (nutze -Auto oder --autoplay)",
    "ui.hostFase": "Host: {fase}{motivo}",
    "ui.statPartidas": "Partien",
    "ui.statVitorias": "Siege",
    "ui.statDerrotas": "Niederlagen",
    "ui.statEmpates": "Unentschieden",
    "ui.statWinrate": "Winrate",
    "ui.statUltimaHora": "Letzte Stunde",
    "ui.statSequencia": "Niederlagenserie",
    "ui.statCliques": "Klicks",
    "ui.partidaAtual": "Aktuelle Partie",
    "ui.partidaAguardando": "Partie: warte auf Daten\u2026",
    "ui.partidaLinha": "Modus: {modo} \xB7 {movimento} \xB7 Runde {rodada}/{total} \xB7 Multiplikator {mult} \xB7 Code {codigo}",
    "ui.customOff": "Chat-Emojis aus",
    "ui.customOn": "Chat-Emojis an \xB7 Modus {modo} \xB7 Chance {chance}% \xB7 Cooldown {cooldown}s",
    "ui.humanNota": "Der Humanizer wirkt nur mit aktiviertem Humanizer; der Testtreiber (400\u2013520 ms) bleibt unver\xE4ndert.",
    "ui.rangeResumo": "Range {range} \xB7 Score {min}\u2013{max}",
    "ui.estadoCore": "Core-Zustand",
    "ui.copiarDiag": "Diagnose kopieren",
    "ui.copiarDiagTitle": "Kopiert Version, effektive Konfiguration, Autoplay-Zustand und letzte Fehler",
    "ui.inspecao": "Selektor-Inspektion",
    "ui.inspecaoVazia": "Inspektion: \u2014",
    "ui.historicoRecente": "Letzter Verlauf",
    "ui.historicoVazio": "Verlauf leer",
    "ui.cfgNota": "Tastenk\xFCrzel aufnehmen: klicken und Taste dr\xFCcken.",
    "ui.cfgNotaLonga": "{hotkey} \xF6ffnet/schlie\xDFt das Panel \xB7 {kill} Kill-Switch \xB7 F3 schaltet Pano-Resolver um \xB7 F4 schaltet HUD um \xB7 F7 pausiert/setzt Autoplay fort. Tastenk\xFCrzel aufnehmen: klicken und Taste dr\xFCcken.",
    "ui.hint": "{hotkey} Men\xFC \xB7 F7 Pause \xB7 {kill} aus",
    "ui.killBtn": "Kill-Switch ({tecla})",
    "ui.fecharBtn": "Panel schlie\xDFen ({tecla})",
    "ui.pausar": "Pausieren",
    "ui.retomar": "Fortsetzen",
    "ui.pausaTitle": "F7: Autoplay pausieren",
    "ui.retomaTitle": "F7: Autoplay fortsetzen",
    "ui.pressione": "dr\xFCcken\u2026",
    "ui.subtitulo": "keyless \xB7 ohne API",
    "ui.tituloTitle": "GeoGuessr Menu \xB7 keyless, ohne API-Schl\xFCssel",
    "ui.statusTitle": "Echter Zustand von Core und Autoplay",
    "ui.presetCustom": "Benutzerdefiniert: Automatisierung oder Emojis weichen von den Presets ab \u2014 w\xE4hle oben eine Karte oder passe die Steuerungen an.",
    "ui.rotuloPersonalizado": "Benutzerdefiniert",
    "ui.idiomaTitle": "Sprache des Panels",
    "ui.idiomaAria": "Sprache",
    "ui.panoRodada": "{pano} \xB7 Runde {rodada}/{total}",
    // estado do cabecalho
    "status.paradoKill": "Gestoppt: Kill-Switch",
    "status.parado": "Gestoppt: {motivo}",
    "status.pausado": "Pausiert (F7)",
    "status.ok": "Pano aufgel\xF6st",
    "status.erro": "Fehler beim Pano",
    "status.resolvendo": "Pano wird aufgel\xF6st",
    "status.aguardando": "Warte auf Pano",
    // HUD
    "hud.linha1": "PANO {pano} \xB7 RUNDE {rodada}/{total} \xB7 LAND {pais}",
    "hud.off": "locator off \xB7 F3 an \xB7 F4 HUD",
    "hud.aguardando": "warte auf Pano",
    "hud.pistasOcrBase": "OCR {v}",
    "hud.pistasIa": "KI {pct}%",
    "hud.resolvendo": "l\xF6se {pano} auf\u2026",
    "hud.erro": "FEHLER {erro} \xB7 {latencia}",
    "hud.conf": "conf {v}",
    "hud.onde": "WO {onde}",
    "hud.cacheHit": "Cache-Treffer",
    "hud.dica": "{hotkey} Panel \xB7 F7 Pause \xB7 {kill} aus",
    "hud.contadores": "Events {eventos} \xB7 Panos {panos} \xB7 ok {ok} \xB7 Fehler {erro} \xB7 Auto-pins {autoPins} \xB7 interne Fehler {errosInternos}",
    "fmt.autoPin": "auto-pin",
    // diagnostico (texto copiavel)
    "diag.titulo": "GeoGuessr Menu - Diagnose",
    "diag.gerado": "erstellt: {ts}",
    "diag.versao": "Version: Core {v} (API {v})",
    "diag.versoesApp": "App-Versionen: {v}",
    "diag.asar": "asar: {v} \xB7 Steam AppID {id}",
    "diag.estado": "Zustand: Status={status} aktiv={ativo} gesperrt={morto} Pano={pano} Runde={rodada}/{total} Modus={modo}",
    "diag.contadores": "Z\xE4hler: {v}",
    "diag.ultimaAcao": "letzte Auto-Aktion: {acao} ({motivo}) um {ts}",
    "diag.configEfetiva": "effektive Konfiguration:",
    "diag.autoplay": "Autoplay:",
    "diag.playOn": "  play.on={on} \xB7 pausiert (F7)={pausado}",
    "diag.hostSemResumo": "  Host: keine Zusammenfassung (Host nicht mit --autoplay gestartet oder wartet auf den 1. Tick)",
    "diag.hostResumo": "  Host: Phase={fase} pausiert={pausado} Stoppgrund={motivo} Partien={partidas} Siege={vitorias} Niederlagen={derrotas} Unentschieden={empates} Niederlagenserie={seq} letzteStunde={hora} Klicks={cliques}",
    "diag.legit": "  legit: on={on} Modus={modo} alle={cada} SiegeZyklus={vc} PartienZyklus={pc} abgegeben={ced} abgebend={cedendo}",
    "diag.ultimosErros": "letzte Fehler ({n} im Verlauf):",
    "diag.nenhum": "  (keine)",
    "diag.erroLinha": "  - {ts} \xB7 Fehler={erro} \xB7 Auto={auto} \xB7 Grund={motivo} \xB7 Pano={pano} \xB7 Runde={rodada}",
    "diagui.status": "Status {status} \xB7 aktiv {ativo} \xB7 gesperrt {morto}",
    "diagui.pano": "Pano {pano} \xB7 Runde {rodada}/{total} \xB7 Modus {modo}",
    "diagui.resposta": "Antwort {v}",
    "diagui.respostaOk": "ok {coord} \xB7 {fonte} \xB7 {latencia} \xB7 conf {conf}",
    "diagui.respostaErro": "Fehler {erro}",
    "diagui.auto": "Auto {v}",
    "diagui.pistas": "Hinweise {v}",
    "diagui.ia": "Lokale KI {v}",
    "diagui.frames": "Frames {frames} \xB7 diag.frames {estado}",
    "diagui.versoes": "Versionen exe {exe} \xB7 Paket {pacote} \xB7 ipc {ipc}",
    // abas
    "tab.locator": "Orten",
    "tab.mapa": "Karte",
    "tab.auto": "Auto",
    "tab.human": "Humanizer",
    "tab.play": "Autoplay",
    "tab.custom": "Emojis",
    "tab.meta": "Meta",
    "tab.diag": "Diagnose",
    "tab.cfg": "Einstellungen",
    "aba.locator": "LOCATOR",
    "aba.mapa": "KARTE",
    "aba.auto": "AUTO",
    "aba.human": "HUMAN",
    "aba.play": "PLAY",
    "aba.custom": "CUSTOM",
    "aba.meta": "META",
    "aba.diag": "DIAG",
    "aba.cfg": "CFG",
    "intro.locator.titulo": "Pano orten",
    "intro.locator.descricao": "L\xF6st das Pano \xFCber die keyless-Route auf und zeigt Koordinate, Land und Quelle.",
    "intro.mapa.titulo": "Lokale Karte",
    "intro.mapa.descricao": "Vergleicht echten Ort und Sch\xE4tzung in Web Mercator, ohne externe Kacheln.",
    "intro.auto.titulo": "Auto-pin und GUESS",
    "intro.auto.descricao": "Setzt die aufgel\xF6ste Sch\xE4tzung und klickt, falls aktiviert, GUESS f\xFCr dich. In Legit aus.",
    "intro.human.titulo": "Humanizer",
    "intro.human.descricao": "Humanisiert Timing, Offset, Score-Range, Maus und Gesten; realistische Sitzung mit Zeitfenster, Erm\xFCdung, Pausen und Limits \u2014 wirkt nur mit aktivem Auto-pin/GUESS. In Legit aus.",
    "intro.play.titulo": "Autoplay Quickplay und Daily",
    "intro.play.descricao": "Tritt der Solo- oder Team-Warteschlange bei, spielt das kostenlose Daily Challenge und wiederholt mit Schutzregeln. In Legit aus.",
    "intro.custom.titulo": "Chat-Emojis",
    "intro.custom.descricao": "Reagiert w\xE4hrend der Partie auf Emojis des Gegners. In Legit aus.",
    "intro.meta.titulo": "Meta: L\xE4nder und Hinweise",
    "intro.meta.descricao": "S/A/B/C-Tier-Liste mit Kennzeichen, Fahrseite, Landschaft, Pollern und Fahrbahnlinien; lokale Suche auf Portugiesisch und Englisch; Offline-Quiz.",
    "intro.diag.titulo": "Diagnose",
    "intro.diag.descricao": "Versionen, Core-Zustand, Logs, Selektor-Inspektion und Verlauf.",
    "intro.cfg.titulo": "Einstellungen",
    "intro.cfg.descricao": "Tastenk\xFCrzel, Kill-Switch, Streamer-Modus und Zur\xFCcksetzen der Einstellungen.",
    "nota.locator": "einzige keyless-Quelle (GetMetadata, ohne API-Schl\xFCssel); Cache und Herkunftsindikator",
    "nota.mapa": "lokale Web-Mercator-Projektion; Haversine-Distanz; keine Kacheln/Netzwerk",
    "nota.auto": "Standardm\xE4\xDFig aus; only_move erfordert Move-Modus; serverseitige Pr\xFCfung",
    "nota.human": "Profile move/nomove/nmpz: Offset 20-400 m + seltener Ausrei\xDFer, Timing 1.5-6 s, B\xE9zier-Maus, Pan/Zoom/Drag; Score-Range und realistische Sitzung (Zeitfenster, Erm\xFCdung, Pausen, Tages-/Niederlagenlimit)",
    "nota.play": "Quickplay solo/team: Warteschlange, Ready-Check, Requeue mit Cooldown, Stundenlimit und Stopp nach Niederlagen; Legit-Modus gibt 1 Partie pro Zyklus ab (N Siege oder N Partien); F7 pausiert",
    "nota.custom": "Emojis im Partie-Chat: Gegner spiegeln, GG senden oder zuf\xE4llig; nie bei Hektik/Notfall",
    "nota.meta": "lokale Lerndaten (ohne Netzwerk); S/A/B/C-Tiers sind schnelle Referenz, keine absolute Regel",
    "nota.diag": "4 gemessene Versionen; asar sha256; Verlauf als JSONL exportieren",
    "nota.cfg": "Einstellungen in localStorage gg_core_cfg_v1; RShift Panel, F9 Kill; Streamer blendet HUD/Panel aus",
    // meta / tierlist
    "meta.buscaPlaceholder": "Land, Kennzeichen, Hinweis suchen\u2026",
    "meta.buscaAria": "Tier-Liste durchsuchen",
    "meta.todos": "Alle",
    "meta.vazio": "Kein Land gefunden.",
    "meta.contagem": "{n} von {total} Land/L\xE4ndern",
    "meta.continente": "Kontinent",
    "meta.placas": "Kennzeichen",
    "meta.direcao": "Fahrseite",
    "meta.paisagem": "Landschaft",
    "meta.bollards": "Poller / Pfosten",
    "meta.linhas": "Fahrbahnlinien",
    "meta.dica": "Goldener Hinweis",
    "meta.direita": "Rechts",
    "meta.esquerda": "Links",
    "meta.filtroTier": "Nach Tier filtern",
    // länderkarte + offline quiz
    "card.titulo": "L\xE4nderkarte",
    "quiz.titulo": "Offline-Quiz",
    "quiz.descricao": "Teste die L\xE4nder der Tier-Liste ohne Netzwerk; der Punktestand bleibt nur im Speicher.",
    "quiz.modo": "Modus",
    "quiz.modo.multipla": "Multiple Choice",
    "quiz.modo.flashcard": "Flashcard",
    "quiz.campo": "Hinweis",
    "quiz.campo.aleatoria": "Zuf\xE4llig",
    "quiz.iniciar": "Neue Runde",
    "quiz.revelar": "Antwort zeigen",
    "quiz.acertei": "Richtig",
    "quiz.errei": "Falsch",
    "quiz.proxima": "Weiter",
    "quiz.placar": "{acertos}/{total} richtig \xB7 Serie {sequencia} \xB7 Beste {melhor}",
    "quiz.vazio": "Klicke auf Neue Runde, um zu starten.",
    "quiz.pergunta": "Welches Land passt zu diesem Hinweis?",
    "quiz.perguntaFlash": "Wie lautet der goldene Hinweis f\xFCr dieses Land?",
    "quiz.correto": "Richtig!",
    "quiz.incorreto": "Falsch. Antwort: {resposta}",
    "quiz.atalhos": "Tastenk\xFCrzel: 1\u20134 antworten bei Multiple Choice; Enter weiter; Leertaste zeigt die Flashcard-Antwort.",
    // presets
    "preset.legit.subtitulo": "Normales Spiel",
    "preset.legit.descricao": "Standardprofil: Overlay, HUD und Minimap an; du setzt und best\xE4tigst die Sch\xE4tzung. Kein Auto-pin, Humanizer, Autoplay oder Emojis.",
    "preset.auto-pin.subtitulo": "Setzt + GUESS",
    "preset.auto-pin.descricao": "Overlay + Auto-pin: das HUD l\xF6st das Pano auf, setzt die Sch\xE4tzung und klickt GUESS f\xFCr dich (Humanizer auto, kein Autoplay oder Emojis).",
    "preset.autoplay-solo.subtitulo": "Quickplay-Warteschlange",
    "preset.autoplay-solo.descricao": "Auto-pin + Humanizer, Solo-Quickplay-Warteschlange (6/h, 10 s Cooldown, Stopp nach 3 Niederlagen) und CUSTOM-Emojis.",
    "preset.competitive.rotulo": "Competitive",
    "preset.competitive.subtitulo": "Rangliste (Opt-in)",
    "preset.competitive.descricao": "Competitive Solo/Team: Auto-pin + Humanizer, Ranglisten-Warteschlange mit Requeue (3/h, 60 s Cooldown, Stopp nach 3 Niederlagen). Erfordert Abo und Best\xE4tigung.",
    // onboarding (A3)
    "ui.resolver": "Aufl\xF6sen",
    "onb.titulo": "Erste Schritte",
    "onb.passo": "{atual}/{total}",
    "onb.pular": "\xDCberspringen",
    "onb.anterior": "Zur\xFCck",
    "onb.proximo": "Weiter",
    "onb.concluir": "Los geht's",
    "onb.fechar": "Schlie\xDFen",
    "onb.cartao1.titulo": "Willkommen bei GeoGuessr Menu",
    "onb.cartao1.texto": "{hotkey} \xF6ffnet und schlie\xDFt das Men\xFC \xB7 F7 pausiert das Autoplay \xB7 {kill} schaltet alles sofort aus. Funktioniert mit dem \xFCber Steam gestarteten Spiel.",
    "onb.cartao2.titulo": "Steam und Spiel",
    "onb.cartao2.texto": "Die Starter erkennen Steam und das Spiel automatisch; nutze iniciar-steam.bat, -Auto oder -AutoPin oder pr\xFCfe vorab mit iniciar-steam.ps1 -DryRun. Liegt das Spiel woanders, gib -Jogo <exe> an.",
    "onb.cartao2.detectado": "Steam und Spiel automatisch erkannt.",
    "onb.cartao2.naoDetectado": "Steam oder Spiel nicht erkannt: nutze -Jogo <exe> oder installiere das Spiel \xFCber Steam.",
    "onb.cartao3.titulo": "Erweiterung und Updates",
    "onb.cartao3.texto": "F\xFCrs Spielen im Browser (Daily Web sowie OpenGuessr, WorldGuessr, FreeGuessr und Geotastic) \xF6ffne extensao.bat und lade extension\\dist in Chrome/Edge im Entwicklermodus. Der Host meldet, wenn eine neue Version verf\xFCgbar ist.",
    "onb.cartao3.extensao": "Erweiterungsordner kopieren",
    "onb.cartao3.update": "Nach Update suchen",
    "onb.cartao3.updateDisponivel": "Update verf\xFCgbar: {versao}",
    "onb.cartao3.semAtualizacao": "Kein ausstehendes Update (oder im Dashboard/Hub pr\xFCfen).",
    "onb.cartao3.updateErro": "Pr\xFCfung gerade nicht m\xF6glich (kein Host oder offline)."
  };
  var ROTULOS_CONTROLES_DE = {
    "loc.on": "Pano aufl\xF6sen",
    "loc.source": "Quelle",
    "loc.cache": "Cache pro panoId",
    "loc.ttl": "TTL",
    "loc.confirm": "Pano best\xE4tigen",
    "loc.hud": "Pano-HUD",
    "loc.decimals": "Nachkommastellen",
    "loc.country": "Land",
    "map.marker": "Markierung",
    "map.line": "Sch\xE4tzungslinie",
    "map.dist": "Distanz",
    "map.zoom": "Zoom",
    "map.style": "Stil",
    "auto.pin": "Sch\xE4tzung setzen",
    "auto.submit": "Sch\xE4tzung senden",
    "auto.only_move": "Nur Bewegung",
    "auto.delay": "Verz\xF6gerung",
    "auto.jitter": "Jitter",
    "human.on": "Humanizer",
    "human.perfil": "Profil",
    "human.offset": "R\xE4umlicher Offset",
    "human.mouse": "B\xE9zier-Maus",
    "human.actions": "Pan/Zoom/Drag",
    "human.max_daily": "Max Partien/Tag",
    "human.range": "Score-Range",
    "human.range_min": "Range min",
    "human.range_max": "Range max",
    "human.janela_inicio": "Fensterbeginn",
    "human.janela_fim": "Fensterende",
    "human.fadiga_apos": "Erm\xFCdung nach",
    "human.max_derrotas": "Stopp nach Niederlagen",
    "human.pausa_min": "Pause min",
    "human.pausa_max": "Pause max",
    "human.pausa_longa_min": "Lange Pause min",
    "human.pausa_longa_max": "Lange Pause max",
    "human.pausa_longa_apos": "Lange Pause alle",
    "play.on": "Autoplay Quickplay",
    "play.mode": "Modus",
    "play.requeue": "Requeue nach Partie",
    "play.max_hour": "Max Partien/Stunde",
    "play.cooldown_s": "Cooldown",
    "play.max_loss": "Stopp nach Niederlagen",
    "play.legit": "Legit-Modus",
    "play.legit_mode": "Legit nach",
    "play.legit_cada": "Abgeben alle",
    "custom.on": "Im Chat reagieren",
    "custom.mode": "Modus",
    "custom.chance": "Chance",
    "custom.cooldown_s": "Cooldown",
    "diag.frames": "Netzwerk-Frames",
    "diag.export": "Log exportieren",
    "diag.sel": "Selektoren pr\xFCfen",
    "diag.version": "App-Version",
    "cfg.hotkey": "Men\xFC-Tastenk\xFCrzel",
    "cfg.kill": "Kill-Switch-Tastenk\xFCrzel",
    "cfg.stealth": "Ausnahmen unterdr\xFCcken",
    "cfg.streamer": "Streamer-Modus",
    "cfg.injecao": "Tiefe Injektion",
    "cfg.card": "L\xE4nderkarte",
    "cfg.reset": "Einstellungen zur\xFCcksetzen"
  };
  var DETALHES_CONTROLES_DE = {
    "auto.submit": "klickt GUESS automatisch"
  };
  var TOOLTIPS_CONTROLES_DE = {
    "loc.on": "L\xF6st die panoId der Runde automatisch \xFCber die keyless-Route auf (F3 schaltet um).",
    "loc.source": "Aufl\xF6sungsquelle: keyless-rpc ist die einzige Netzwerkquelle (GetMetadata ohne API-Schl\xFCssel); manual und cache sind lokale Indikatoren.",
    "loc.cache": "Speichert die aufgel\xF6ste Koordinate pro panoId im lokalen Cache und nutzt sie innerhalb der TTL erneut.",
    "loc.ttl": "G\xFCltigkeitsdauer des Caches pro panoId in Stunden (1-168).",
    "loc.confirm": "Best\xE4tigt das Pano im HUD, sobald eine Koordinate aufgel\xF6st ist.",
    "loc.hud": "Zeigt oder versteckt das Pano-HUD oben links (F4).",
    "loc.decimals": "Nachkommastellen der Koordinaten (4, 5 oder 6).",
    "loc.country": "Zeigt Land und WO-Label (falls verf\xFCgbar) im HUD und in der Zusammenfassung.",
    "map.marker": "Zeichnet Echt- und Sch\xE4tzungsmarkierungen auf der Minimap.",
    "map.line": "Verbindet Echt und Sch\xE4tzung mit einer gestrichelten Linie auf der Minimap.",
    "map.dist": "Zeigt die Haversine-Distanz zwischen Sch\xE4tzung und echtem Ort auf der Minimap.",
    "map.zoom": "Minimap-Zoom (1 = Kontinent, 6 = Stadtblock).",
    "map.style": "Markierungsstil: pin, circle oder crosshair.",
    "auto.pin": "Setzt die Sch\xE4tzung mit der aufgel\xF6sten Koordinate auf die Karte, sobald die Antwort eintrifft.",
    "auto.submit": "Sch\xE4tzung senden: klickt nach dem Setzen automatisch GUESS (aus = nur setzen).",
    "auto.only_move": "Wirkt nur in Move-Runden; aus erlaubt Wirken in No Move und NMPZ.",
    "auto.delay": "Basisverz\xF6gerung vor dem Setzen der Sch\xE4tzung in Millisekunden (50-3000).",
    "auto.jitter": "Zuf\xE4llige Abweichung zus\xE4tzlich zur Verz\xF6gerung in Millisekunden (0-500).",
    "human.on": "Aktiviert den Humanizer: menschliches Timing, r\xE4umlicher Offset, B\xE9zier-Maus und Pan/Zoom.",
    "human.perfil": "Humanizer-Profil: auto w\xE4hlt nach Rundentyp; move/nomove/nmpz erzwingen den Modus.",
    "human.offset": "Verschiebt die Sch\xE4tzung in Metern (nie 0 m) je nach Profil, mit seltenem Ausrei\xDFer.",
    "human.mouse": "Bewegt die Maus auf einer B\xE9zier-Kurve mit Overshoot und Mikropausen.",
    "human.actions": "F\xFChrt Pan/Zoom/Drag in Street View je nach Rundentyp aus.",
    "human.max_daily": "Maximale Partien pro Tag mit aktivem Humanizer (1-200).",
    "human.range": "Plausible Score-Range pro Runde: off (Profil-Offset), alto (4300-4800), medio (2800-4300), baixo (1000-2800) oder custom; der Zielscore wird zu einer Distanz auf der Karte.",
    "human.range_min": "Mindestscore der benutzerdefinierten Range (0-5000, Schritt 50). Ein Regler zieht den anderen nach, damit min <= max bleibt, und stellt Range auf custom.",
    "human.range_max": "H\xF6chstscore der benutzerdefinierten Range (0-5000, Schritt 50). Ein Regler zieht den anderen nach, damit min <= max bleibt, und stellt Range auf custom.",
    "human.janela_inicio": "Beginn des erlaubten Zeitfensters in UTC-Stunden (0-24); bei Ende <= Beginn ist das Fenster aus (24 h).",
    "human.janela_fim": "Ende des erlaubten Zeitfensters in UTC-Stunden (0-24); au\xDFerhalb pausiert die Sitzung.",
    "human.fadiga_apos": "Nach N Partien am Tag wachsen die Pausen zwischen Partien bis auf das 1.5-Fache (0 deaktiviert).",
    "human.max_derrotas": "Die Sitzung stoppt nach N Niederlagen in Folge (1-10).",
    "human.pausa_min": "Minimale Pause zwischen Partien in Sekunden (0-600).",
    "human.pausa_max": "Maximale Pause zwischen Partien in Sekunden (0-600).",
    "human.pausa_longa_min": "Minimale lange Pause alle N Partien in Sekunden (0-1800).",
    "human.pausa_longa_max": "Maximale lange Pause alle N Partien in Sekunden (0-1800).",
    "human.pausa_longa_apos": "Alle N Partien f\xFCgt die Sitzung eine lange Pause ein (1-50).",
    "play.on": "Aktiviert Autoplay Quickplay im Core; der Host muss mit --autoplay (-Auto) gestartet werden, damit die Warteschlange l\xE4uft.",
    "play.mode": "Warteschlangenmodus: solo (Quickplay solo), team (Team Duels 2v2), daily (kostenloses Daily Challenge, einmal pro Tag) oder competitive (Ranglisten-Duels, Opt-in, 3 Duels mit PLAY NEXT DUEL).",
    "play.requeue": "Wartet nach dem Ergebnisbildschirm den Cooldown ab und klickt Play again.",
    "play.max_hour": "Limit der in der letzten Stunde beendeten Partien; erreicht stoppt es mit limite-hora.",
    "play.cooldown_s": "Wartezeit in Sekunden nach einem neuen Ergebnisbildschirm vor dem n\xE4chsten Einreihen.",
    "play.max_loss": "Stoppt nach N Niederlagen in Folge (0 deaktiviert).",
    "play.legit": "Legit-Modus (nur Quickplay solo): gibt 1 Partie pro Zyklus mit falschen Sch\xE4tzungen ab (1500-4500 km vom Ziel), Humanizer, Maus und GUESS bleiben normal. Kein Effekt im Team.",
    "play.legit_mode": "Z\xE4hlweise des Legit-Zyklus: nach Siegen (gibt nach N Siegen ab) oder nach Partien (gibt in der N-ten Partie ab).",
    "play.legit_cada": "Gr\xF6\xDFe des Legit-Zyklus: N Siege oder N Partien bis zur Abgabe einer Partie (1-20).",
    "custom.on": "Reagiert mit Emojis im Partie-Chat (Tab CUSTOM); standardm\xE4\xDFig aus, aktiviert durch Preset Autoplay solo und -Auto.",
    "custom.mode": "Emoji-Auswahl: mirror (dasselbe wie der Gegner), gg (immer :gg:) oder zuf\xE4llig aus den verf\xFCgbaren Slots.",
    "custom.chance": "Wahrscheinlichkeit, auf jede Gegnernachricht zu reagieren, in Prozent (0-100).",
    "custom.cooldown_s": "Mindestwartezeit zwischen Chat-Reaktionen in Sekunden (5-120).",
    "diag.frames": "Zeichnet empfangene Netzwerk-Frames in der Diagnose auf (technischer Einsatz).",
    "diag.export": "L\xE4dt den Verlauf als JSONL herunter (oder kopiert ihn in die Zwischenablage).",
    "diag.sel": "Listet Buttons, Canvas und data-testid der Seite in der Diagnose auf.",
    "diag.version": "Zeigt die 4 gemessenen App-Versionen und den app.asar-sha256.",
    "cfg.hotkey": "Tastenk\xFCrzel zum \xD6ffnen und Schlie\xDFen des Panels (Standard RShift).",
    "cfg.kill": "Kill-Switch-K\xFCrzel: entfernt das Overlay und stoppt den Core (Standard F9).",
    "cfg.stealth": "Schreibt Core-Logs nicht in die Konsole, wenn aktiviert.",
    "cfg.streamer": "Streamer-Modus: blendet HUD und Panel aus und leert den Bildschirm f\xFCrs Streaming (Host nutzt --streamer).",
    "cfg.injecao": "Tiefe Injektion: Main-World-Hooks des Hosts (WS/fetch/XHR/maps), Fetch.enable und WS-Versand; deaktiviert beh\xE4lt Overlay, Auto-Pin und keyless-Aufl\xF6sung ohne Hooks (Host nutzt --no-injecao).",
    "cfg.card": "L\xE4nderkarte im HUD: zeigt Tier, Kontinent, Kennzeichen, Fahrseite, Poller und goldenen Hinweis des aufgel\xF6sten Landes; im Streamer-Modus ausgeblendet.",
    "cfg.reset": "Setzt alle Einstellungen auf die Standardwerte zur\xFCck und speichert in localStorage."
  };
  var ROTULOS_OPCOES_DE = {
    "loc.source": { "keyless-rpc": "Keyless (automatisch)", manual: "Manuell", cache: "Nur Cache" },
    "map.style": { pin: "Pin", circle: "Kreis", crosshair: "Fadenkreuz" },
    "human.perfil": { auto: "Automatisch", move: "Move", nomove: "No Move", nmpz: "NMPZ" },
    "human.range": { off: "Aus", alto: "Hoch (4300-4800)", medio: "Mittel (2800-4300)", baixo: "Niedrig (1000-2800)", custom: "Benutzerdefiniert" },
    "play.mode": { solo: "Solo", team: "Team (2v2)", daily: "Daily", competitive: "Competitive" },
    "play.legit_mode": { vitorias: "Siege", partidas: "Partien" },
    "custom.mode": { espelhar: "Gegner spiegeln", gg: "GG", aleatorio: "Zuf\xE4llig" }
  };

  // src/core/i18n-es.ts
  var TEXTOS_ES = {
    // genericos
    "ui.avancado": "Avanzado",
    "ui.avancadoTitle": "Muestra todos los controles y las pesta\xF1as Diagn\xF3stico y Ajustes",
    "ui.modo": "Modo",
    "ui.presetsAria": "Presets",
    "ui.abasAria": "Secciones",
    "ui.abaAvancada": "Pesta\xF1a avanzada",
    "ui.dicaBadge": "CONSEJO",
    "ui.copiar": "Copiar",
    "ui.copiado": "Copiado",
    "ui.falhou": "Fall\xF3",
    "ui.copiarCoordTitle": "Copiar coordenada resuelta",
    "ui.semCoordTitle": "Sin coordenada resuelta",
    "ui.ultimaResolucao": "\xDAltima resoluci\xF3n",
    "ui.aguardandoPano": "Esperando pano\u2026",
    "ui.falhaResolver": "Error al resolver",
    "ui.oculto": "oculto",
    "ui.pais": "Pa\xEDs",
    "ui.onde": "D\xD3NDE",
    "ui.confianca": "Confianza",
    "ui.palpite": "Adivinanza",
    "ui.distancia": "Distancia",
    "ui.latencia": "Latencia",
    "ui.pano": "Pano",
    "ui.pistasTitulo": "Pistas (OCR local)",
    "ui.pistasVazio": "Sin OCR en esta ronda (host: --ocr o --ia)",
    "ui.pistasPaises": "Pa\xEDses probables",
    "ui.pistasIdiomas": "Idiomas",
    "ui.pistasPlacas": "Matr\xEDculas",
    "ui.pistasTlds": "Dominios",
    "ui.pistasTelefones": "Tel\xE9fonos",
    "ui.pistasTexto": "Texto OCR",
    "ui.pistasSemPistas": "sin pistas textuales",
    "ui.pistasMotivos": "motivos",
    "ui.iaTitulo": "IA local (GeoCLIP)",
    "ui.iaVazio": "Paquete de IA opcional no instalado \xB7 desc\xE1rgalo en el hub local (1 clic, ~210 MB)",
    "ui.iaErro": "IA fall\xF3: {erro}",
    "ui.iaModelo": "modelo {v}",
    "ui.iaTempo": "{ms} ms",
    "ui.iaCandidato": "{lat}, {lng} \xB7 {pct}%",
    "ui.semCoordenada": "sin coordenada",
    "ui.real": "real",
    "ui.palpiteLower": "adivinanza",
    "ui.legenda": "real {real} \xB7 adivinanza {palpite}",
    "ui.distLine": "adivinanza \u2192 real {dist}",
    "ui.autoOffBanner": "Auto-pin desactivado \xB7 GUESS autom\xE1tico desactivado",
    "ui.ultimaAcao": "\xDAltima acci\xF3n: {acao} \u2014 {motivo}",
    "ui.autoResumo": "Auto-pin {pin} \xB7 GUESS autom\xE1tico {guess} \xB7 solo en movimiento: {move}",
    "ui.on": "activado",
    "ui.off": "desactivado",
    "ui.sim": "s\xED",
    "ui.nao": "no",
    "ui.autoplayOff": "Autoplay desactivado",
    "ui.autoplayOn": "Autoplay activado \xB7 modo {modo}",
    "ui.modoSolo": "solo",
    "ui.modoTeam": "team (2v2)",
    "ui.modoDaily": "daily",
    "ui.modoCompetitive": "competitive (clasificatorio)",
    "ui.requeue": "requeue {v}",
    "ui.maxHora": "m\xE1x {n}/h",
    "ui.cooldown": "cooldown {n}s",
    "ui.paraDerrotas": "se detiene tras {n} derrotas",
    "ui.semParadaDerrotas": "sin l\xEDmite de derrotas",
    "ui.legitResumo": "legit: cede 1 de cada {n} {unidade}{sufixo}",
    "ui.vitorias": "victorias",
    "ui.partidas": "partidas",
    "ui.ignoradoTeam": " (ignorado en team)",
    "ui.ignoradoDaily": " (ignorado en daily)",
    "ui.ignoradoCompetitive": " (ignorado en competitive)",
    "ui.ciclo": "ciclo {atual}/{total} \xB7 cedidas {cedidas}",
    "ui.proximaCedida": "pr\xF3xima cedida",
    "ui.pausadoF7": "PAUSADO (F7)",
    "ui.hostNaoConectado": "host no conectado (usa -Auto o --autoplay)",
    "ui.hostFase": "host: {fase}{motivo}",
    "ui.statPartidas": "Partidas",
    "ui.statVitorias": "Victorias",
    "ui.statDerrotas": "Derrotas",
    "ui.statEmpates": "Empates",
    "ui.statWinrate": "Winrate",
    "ui.statUltimaHora": "\xDAltima hora",
    "ui.statSequencia": "Derrotas seguidas",
    "ui.statCliques": "Clics",
    "ui.partidaAtual": "Partida actual",
    "ui.partidaAguardando": "Partida: esperando datos\u2026",
    "ui.partidaLinha": "Modo: {modo} \xB7 {movimento} \xB7 ronda {rodada}/{total} \xB7 multiplicador {mult} \xB7 c\xF3digo {codigo}",
    "ui.customOff": "Emojis en el chat desactivados",
    "ui.customOn": "Emojis en el chat activados \xB7 modo {modo} \xB7 probabilidad {chance}% \xB7 cooldown {cooldown}s",
    "ui.humanNota": "El Humanizer solo act\xFAa con el Humanizer activado; el driver de prueba (400\u2013520 ms) sigue intacto.",
    "ui.rangeResumo": "Range {range} \xB7 score {min}\u2013{max}",
    "ui.estadoCore": "Estado del Core",
    "ui.copiarDiag": "Copiar diagn\xF3stico",
    "ui.copiarDiagTitle": "Copia versi\xF3n, configuraci\xF3n efectiva, estado del autoplay y \xFAltimos errores",
    "ui.inspecao": "Inspecci\xF3n de selectores",
    "ui.inspecaoVazia": "inspecci\xF3n: \u2014",
    "ui.historicoRecente": "Historial reciente",
    "ui.historicoVazio": "historial vac\xEDo",
    "ui.cfgNota": "Atajos en captura: haz clic y pulsa la tecla.",
    "ui.cfgNotaLonga": "{hotkey} abre/cierra el panel \xB7 {kill} kill switch \xB7 F3 alterna el resolutor de pano \xB7 F4 alterna el HUD \xB7 F7 pausa/reanuda el autoplay. Atajos en captura: haz clic y pulsa la tecla.",
    "ui.hint": "{hotkey} men\xFA \xB7 F7 pausa \xB7 {kill} apagar",
    "ui.killBtn": "Kill switch ({tecla})",
    "ui.fecharBtn": "Cerrar panel ({tecla})",
    "ui.pausar": "Pausar",
    "ui.retomar": "Reanudar",
    "ui.pausaTitle": "F7: pausar el Autoplay",
    "ui.retomaTitle": "F7: reanudar el Autoplay",
    "ui.pressione": "pulsa\u2026",
    "ui.subtitulo": "keyless \xB7 sin API",
    "ui.tituloTitle": "GeoGuessr Menu \xB7 keyless, sin clave de API",
    "ui.statusTitle": "Estado real del Core y del Autoplay",
    "ui.presetCustom": "Personalizado: automatizaci\xF3n o emojis diferentes de los presets \u2014 elige una tarjeta arriba o ajusta los controles.",
    "ui.rotuloPersonalizado": "Personalizado",
    "ui.idiomaTitle": "Idioma del panel",
    "ui.idiomaAria": "Idioma",
    "ui.panoRodada": "{pano} \xB7 ronda {rodada}/{total}",
    // estado do cabecalho
    "status.paradoKill": "Detenido: kill switch",
    "status.parado": "Detenido: {motivo}",
    "status.pausado": "Pausado (F7)",
    "status.ok": "Pano resuelto",
    "status.erro": "Error en el pano",
    "status.resolvendo": "Resolviendo pano",
    "status.aguardando": "Esperando pano",
    // HUD
    "hud.linha1": "PANO {pano} \xB7 RONDA {rodada}/{total} \xB7 PA\xCDS {pais}",
    "hud.off": "locator off \xB7 F3 activa \xB7 F4 HUD",
    "hud.aguardando": "esperando pano",
    "hud.pistasOcrBase": "OCR {v}",
    "hud.pistasIa": "IA {pct}%",
    "hud.resolvendo": "resolviendo {pano}\u2026",
    "hud.erro": "ERROR {erro} \xB7 {latencia}",
    "hud.conf": "conf {v}",
    "hud.onde": "D\xD3NDE {onde}",
    "hud.cacheHit": "cache hit",
    "hud.dica": "{hotkey} panel \xB7 F7 pausa \xB7 {kill} apaga",
    "hud.contadores": "eventos {eventos} \xB7 panos {panos} \xB7 ok {ok} \xB7 error {erro} \xB7 auto-pins {autoPins} \xB7 errores internos {errosInternos}",
    "fmt.autoPin": "auto-pin",
    // diagnostico (texto copiavel)
    "diag.titulo": "GeoGuessr Menu - diagnostico",
    "diag.gerado": "generado: {ts}",
    "diag.versao": "version: core {v} (API {v})",
    "diag.versoesApp": "versiones de la app: {v}",
    "diag.asar": "asar: {v} \xB7 Steam AppID {id}",
    "diag.estado": "estado: status={status} activo={ativo} muerto={morto} pano={pano} ronda={rodada}/{total} modo={modo}",
    "diag.contadores": "contadores: {v}",
    "diag.ultimaAcao": "ultima accion auto: {acao} ({motivo}) en {ts}",
    "diag.configEfetiva": "config efectiva:",
    "diag.autoplay": "autoplay:",
    "diag.playOn": "  play.on={on} \xB7 pausado (F7)={pausado}",
    "diag.hostSemResumo": "  host: sin resumen (host no iniciado con --autoplay o esperando el 1er tick)",
    "diag.hostResumo": "  host: fase={fase} pausado={pausado} motivoParada={motivo} partidas={partidas} vitorias={vitorias} derrotas={derrotas} empates={empates} sequenciaDerrotas={seq} ultimaHora={hora} clics={cliques}",
    "diag.legit": "  legit: on={on} modo={modo} cada={cada} vitoriasCiclo={vc} partidasCiclo={pc} cedidas={ced} cedendo={cedendo}",
    "diag.ultimosErros": "ultimos errores ({n} en el historial):",
    "diag.nenhum": "  (ninguno)",
    "diag.erroLinha": "  - {ts} \xB7 error={erro} \xB7 auto={auto} \xB7 motivo={motivo} \xB7 pano={pano} \xB7 ronda={rodada}",
    "diagui.status": "status {status} \xB7 activo {ativo} \xB7 muerto {morto}",
    "diagui.pano": "pano {pano} \xB7 ronda {rodada}/{total} \xB7 modo {modo}",
    "diagui.resposta": "respuesta {v}",
    "diagui.respostaOk": "ok {coord} \xB7 {fonte} \xB7 {latencia} \xB7 conf {conf}",
    "diagui.respostaErro": "error {erro}",
    "diagui.auto": "auto {v}",
    "diagui.pistas": "pistas {v}",
    "diagui.ia": "IA local {v}",
    "diagui.frames": "frames {frames} \xB7 diag.frames {estado}",
    "diagui.versoes": "versiones exe {exe} \xB7 paquete {pacote} \xB7 ipc {ipc}",
    // abas
    "tab.locator": "Localizar",
    "tab.mapa": "Mapa",
    "tab.auto": "Auto",
    "tab.human": "Humanizer",
    "tab.play": "Autoplay",
    "tab.custom": "Emojis",
    "tab.meta": "Meta",
    "tab.diag": "Diagn\xF3stico",
    "tab.cfg": "Ajustes",
    "aba.locator": "LOCATOR",
    "aba.mapa": "MAPA",
    "aba.auto": "AUTO",
    "aba.human": "HUMAN",
    "aba.play": "PLAY",
    "aba.custom": "CUSTOM",
    "aba.meta": "META",
    "aba.diag": "DIAG",
    "aba.cfg": "CFG",
    "intro.locator.titulo": "Localizar pano",
    "intro.locator.descricao": "Resuelve el pano por la ruta keyless y muestra coordenada, pa\xEDs y fuente.",
    "intro.mapa.titulo": "Mapa local",
    "intro.mapa.descricao": "Compara el lugar real y la adivinanza en Web Mercator, sin tiles externos.",
    "intro.auto.titulo": "Auto-pin y GUESS",
    "intro.auto.descricao": "Marca la adivinanza resuelta y, si est\xE1 activado, pulsa GUESS por ti. Desactivado en Legit.",
    "intro.human.titulo": "Humanizer",
    "intro.human.descricao": "Humaniza timing, offset, Range de score, rat\xF3n y gestos; sesi\xF3n realista con ventana, fatiga, pausas y l\xEDmites \u2014 solo act\xFAa con auto-pin/GUESS activados. Desactivado en Legit.",
    "intro.play.titulo": "Autoplay Quickplay y Daily",
    "intro.play.descricao": "Entra en la cola solo o team, juega el Daily Challenge gratuito y repite con guardrails. Desactivado en Legit.",
    "intro.custom.titulo": "Emojis en el chat",
    "intro.custom.descricao": "Reacciona a los emojis del oponente durante la partida. Desactivado en Legit.",
    "intro.meta.titulo": "Meta: pa\xEDses y pistas",
    "intro.meta.descricao": "Tier list S/A/B/C con matr\xEDculas, direcci\xF3n, paisaje, bollards y l\xEDneas de carretera; b\xFAsqueda local en portugu\xE9s e ingl\xE9s; quiz offline.",
    "intro.diag.titulo": "Diagn\xF3stico",
    "intro.diag.descricao": "Versiones, estado del Core, logs, inspecci\xF3n de selectores e historial.",
    "intro.cfg.titulo": "Ajustes",
    "intro.cfg.descricao": "Atajos, kill switch, modo streamer y reinicio de preferencias.",
    "nota.locator": "fuente \xFAnica keyless (GetMetadata, sin clave de API); cach\xE9 e indicador de origen",
    "nota.mapa": "proyecci\xF3n Web Mercator local; distancia haversine; sin tiles/red",
    "nota.auto": "defaults desactivados; only_move exige modo move; validaci\xF3n en el servidor",
    "nota.human": "perfiles move/nomove/nmpz: offset 20-400 m + cola rara, timing 1.5-6 s, rat\xF3n B\xE9zier, pan/zoom/drag; Range de score y sesi\xF3n realista (ventana, fatiga, pausas, l\xEDmite diario/derrotas)",
    "nota.play": "Quickplay solo/team: cola, ready-check, requeue con cooldown, tope por hora y parada por derrotas; modo legit cede 1 partida por ciclo (N victorias o N partidas); F7 pausa",
    "nota.custom": "emojis en el chat de la partida: espejar al oponente, enviar GG o aleatorio; nunca durante prisa/emergencia",
    "nota.meta": "datos locales de estudio (sin red); tiers S/A/B/C son referencia r\xE1pida, no regla absoluta",
    "nota.diag": "4 versiones medidas; asar sha256; export JSONL del historial",
    "nota.cfg": "preferencias en localStorage gg_core_cfg_v1; RShift panel, F9 kill; streamer limpia HUD/panel",
    // meta / tierlist
    "meta.buscaPlaceholder": "Buscar pa\xEDs, matr\xEDcula, pista\u2026",
    "meta.buscaAria": "Buscar en la tier list",
    "meta.todos": "Todos",
    "meta.vazio": "Ning\xFAn pa\xEDs encontrado.",
    "meta.contagem": "{n} de {total} pa\xEDs(es)",
    "meta.continente": "Continente",
    "meta.placas": "Matr\xEDculas",
    "meta.direcao": "Direcci\xF3n",
    "meta.paisagem": "Paisaje",
    "meta.bollards": "Bollards / postes",
    "meta.linhas": "L\xEDneas de carretera",
    "meta.dica": "Pista de oro",
    "meta.direita": "Derecha",
    "meta.esquerda": "Izquierda",
    "meta.filtroTier": "Filtrar por tier",
    // tarjeta del pais + quiz offline
    "card.titulo": "Tarjeta del pa\xEDs",
    "quiz.titulo": "Quiz offline",
    "quiz.descricao": "Pon a prueba los pa\xEDses de la tier list sin red; el marcador queda solo en memoria.",
    "quiz.modo": "Modo",
    "quiz.modo.multipla": "Opci\xF3n m\xFAltiple",
    "quiz.modo.flashcard": "Flashcard",
    "quiz.campo": "Pista",
    "quiz.campo.aleatoria": "Aleatoria",
    "quiz.iniciar": "Nuevo desaf\xEDo",
    "quiz.revelar": "Revelar respuesta",
    "quiz.acertei": "Acert\xE9",
    "quiz.errei": "Fall\xE9",
    "quiz.proxima": "Siguiente",
    "quiz.placar": "{acertos}/{total} aciertos \xB7 racha {sequencia} \xB7 mejor {melhor}",
    "quiz.vazio": "Haz clic en Nuevo desaf\xEDo para empezar.",
    "quiz.pergunta": "\xBFQu\xE9 pa\xEDs coincide con esta pista?",
    "quiz.perguntaFlash": "\xBFCu\xE1l es la pista de oro de este pa\xEDs?",
    "quiz.correto": "\xA1Correcto!",
    "quiz.incorreto": "Incorrecto. Respuesta: {resposta}",
    "quiz.atalhos": "Atajos: 1\u20134 responden en opci\xF3n m\xFAltiple; Enter avanza; Espacio revela en flashcard.",
    // presets
    "preset.legit.subtitulo": "Juego normal",
    "preset.legit.descricao": "Perfil predeterminado: overlay, HUD y minimapa activados; t\xFA marcas y confirmas la adivinanza. Sin auto-pin, humanizer, autoplay ni emojis.",
    "preset.auto-pin.subtitulo": "Marca + GUESS",
    "preset.auto-pin.descricao": "Overlay + auto-pin: el HUD resuelve el pano, marca la adivinanza y pulsa GUESS por ti (humanizer auto, sin autoplay ni emojis).",
    "preset.autoplay-solo.subtitulo": "Cola Quickplay",
    "preset.autoplay-solo.descricao": "Auto-pin + humanizer, cola Quickplay solo (6/h, cooldown 10 s, se detiene tras 3 derrotas) y emojis CUSTOM.",
    "preset.competitive.rotulo": "Competitivo",
    "preset.competitive.subtitulo": "Clasificatorio (opt-in)",
    "preset.competitive.descricao": "Competitive Solo/Team: auto-pin + humanizer, cola clasificatoria con requeue (3/h, cooldown 60 s, se detiene tras 3 derrotas). Requiere suscripci\xF3n y confirmaci\xF3n.",
    // onboarding (A3)
    "ui.resolver": "Resolver",
    "onb.titulo": "Primeros pasos",
    "onb.passo": "{atual}/{total}",
    "onb.pular": "Omitir",
    "onb.anterior": "Atr\xE1s",
    "onb.proximo": "Siguiente",
    "onb.concluir": "Empezar",
    "onb.fechar": "Cerrar",
    "onb.cartao1.titulo": "Bienvenido a GeoGuessr Menu",
    "onb.cartao1.texto": "{hotkey} abre y cierra el men\xFA \xB7 F7 pausa el autoplay \xB7 {kill} lo apaga todo al instante. Funciona con el juego abierto desde Steam.",
    "onb.cartao2.titulo": "Steam y juego",
    "onb.cartao2.texto": "Los iniciadores detectan Steam y el juego autom\xE1ticamente; usa iniciar-steam.bat, -Auto o -AutoPin, o comprueba antes con iniciar-steam.ps1 -DryRun. Si el juego est\xE1 en otra carpeta, pasa -Jogo <exe>.",
    "onb.cartao2.detectado": "Steam y juego detectados autom\xE1ticamente.",
    "onb.cartao2.naoDetectado": "Steam o juego no detectados: usa -Jogo <exe> o instala el juego por Steam.",
    "onb.cartao3.titulo": "Extensi\xF3n y actualizaciones",
    "onb.cartao3.texto": "Para jugar en el navegador (Daily web y clones OpenGuessr, WorldGuessr, FreeGuessr y Geotastic), abre extensao.bat y carga extension\\dist en Chrome/Edge con el modo desarrollador. El host avisa cuando hay una versi\xF3n nueva.",
    "onb.cartao3.extensao": "Copiar carpeta de la extensi\xF3n",
    "onb.cartao3.update": "Buscar actualizaci\xF3n",
    "onb.cartao3.updateDisponivel": "Actualizaci\xF3n disponible: {versao}",
    "onb.cartao3.semAtualizacao": "Sin actualizaci\xF3n pendiente (o compru\xE9balo en el dashboard/hub).",
    "onb.cartao3.updateErro": "No se pudo comprobar ahora (sin host o sin conexi\xF3n)."
  };
  var ROTULOS_CONTROLES_ES = {
    "loc.on": "Resolver pano",
    "loc.source": "Fuente",
    "loc.cache": "Cach\xE9 por panoId",
    "loc.ttl": "TTL",
    "loc.confirm": "Confirmar pano",
    "loc.hud": "HUD de pano",
    "loc.decimals": "Decimales",
    "loc.country": "Pa\xEDs",
    "map.marker": "Marcador",
    "map.line": "L\xEDnea de adivinanza",
    "map.dist": "Distancia",
    "map.zoom": "Zoom",
    "map.style": "Estilo",
    "auto.pin": "Marcar adivinanza",
    "auto.submit": "Enviar adivinanza",
    "auto.only_move": "Solo movimiento",
    "auto.delay": "Retraso",
    "auto.jitter": "Jitter",
    "human.on": "Humanizer",
    "human.perfil": "Perfil",
    "human.offset": "Offset espacial",
    "human.mouse": "Rat\xF3n B\xE9zier",
    "human.actions": "Pan/zoom/drag",
    "human.max_daily": "M\xE1x partidas/d\xEDa",
    "human.range": "Range de score",
    "human.range_min": "Range m\xEDn",
    "human.range_max": "Range m\xE1x",
    "human.janela_inicio": "Inicio de ventana",
    "human.janela_fim": "Fin de ventana",
    "human.fadiga_apos": "Fatiga tras",
    "human.max_derrotas": "Parar tras derrotas",
    "human.pausa_min": "Pausa m\xEDn",
    "human.pausa_max": "Pausa m\xE1x",
    "human.pausa_longa_min": "Pausa larga m\xEDn",
    "human.pausa_longa_max": "Pausa larga m\xE1x",
    "human.pausa_longa_apos": "Pausa larga cada",
    "play.on": "Autoplay Quickplay",
    "play.mode": "Modo",
    "play.requeue": "Requeue tras partida",
    "play.max_hour": "M\xE1x partidas/hora",
    "play.cooldown_s": "Cooldown",
    "play.max_loss": "Parar tras derrotas",
    "play.legit": "Modo legit",
    "play.legit_mode": "Legit por",
    "play.legit_cada": "Ceder cada",
    "custom.on": "Reaccionar en el chat",
    "custom.mode": "Modo",
    "custom.chance": "Probabilidad",
    "custom.cooldown_s": "Cooldown",
    "diag.frames": "Frames de red",
    "diag.export": "Exportar log",
    "diag.sel": "Inspeccionar selectores",
    "diag.version": "Versi\xF3n de la app",
    "cfg.hotkey": "Atajo del men\xFA",
    "cfg.kill": "Atajo kill switch",
    "cfg.stealth": "Suprimir excepciones",
    "cfg.streamer": "Modo streamer",
    "cfg.injecao": "Inyecci\xF3n profunda",
    "cfg.card": "Tarjeta del pa\xEDs",
    "cfg.reset": "Restablecer preferencias"
  };
  var DETALHES_CONTROLES_ES = {
    "auto.submit": "pulsa GUESS autom\xE1ticamente"
  };
  var TOOLTIPS_CONTROLES_ES = {
    "loc.on": "Resuelve autom\xE1ticamente el panoId de la ronda por la ruta keyless (F3 alterna).",
    "loc.source": "Fuente de resoluci\xF3n: keyless-rpc es la \xFAnica fuente de red (GetMetadata sin clave de API); manual y cach\xE9 son indicadores locales.",
    "loc.cache": "Guarda la coordenada resuelta por panoId en la cach\xE9 local y la reutiliza dentro del TTL.",
    "loc.ttl": "Tiempo de validez de la cach\xE9 por panoId, en horas (1-168).",
    "loc.confirm": "Confirma el pano en el HUD cuando hay una coordenada resuelta.",
    "loc.hud": "Muestra u oculta el HUD del pano en la esquina superior izquierda (F4).",
    "loc.decimals": "Decimales mostrados en las coordenadas (4, 5 o 6).",
    "loc.country": "Muestra el pa\xEDs y la etiqueta D\xD3NDE (cuando est\xE1 disponible) en el HUD y el resumen.",
    "map.marker": "Dibuja los marcadores de real y adivinanza en el minimapa.",
    "map.line": "Une real y adivinanza con una l\xEDnea discontinua en el minimapa.",
    "map.dist": "Muestra la distancia haversine entre adivinanza y lugar real en el minimapa.",
    "map.zoom": "Zoom del minimapa (1 = continente, 6 = manzana).",
    "map.style": "Estilo del marcador: pin, circle o crosshair.",
    "auto.pin": "Marca la adivinanza en el mapa con la coordenada resuelta en cuanto llega la respuesta.",
    "auto.submit": "Enviar adivinanza: pulsa GUESS autom\xE1ticamente despu\xE9s de marcar (desactivado = solo marca).",
    "auto.only_move": "Solo act\xFAa en rondas de tipo Move; desactivado permite actuar en No Move y NMPZ.",
    "auto.delay": "Retraso base antes de marcar la adivinanza, en milisegundos (50-3000).",
    "auto.jitter": "Variaci\xF3n aleatoria sumada al retraso, en milisegundos (0-500).",
    "human.on": "Activa el Humanizer: timing, offset espacial, rat\xF3n B\xE9zier y pan/zoom humanos.",
    "human.perfil": "Perfil del humanizer: auto elige seg\xFAn el tipo de ronda; move/nomove/nmpz fuerzan el modo.",
    "human.offset": "Desplaza la adivinanza en metros (nunca 0 m) seg\xFAn el perfil, con cola rara.",
    "human.mouse": "Mueve el rat\xF3n en una curva B\xE9zier con overshoot y micro-pausas.",
    "human.actions": "Realiza pan/zoom/drag en Street View seg\xFAn el tipo de ronda.",
    "human.max_daily": "M\xE1ximo de partidas por d\xEDa con el humanizer activado (1-200).",
    "human.range": "Range de score plausible por ronda: off (offset del perfil), alto (4300-4800), medio (2800-4300), bajo (1000-2800) o custom; el score objetivo se convierte en una distancia en el mapa.",
    "human.range_min": "Score m\xEDnimo del Range personalizado (0-5000, paso 50). Mover un control ajusta el otro para mantener min <= max y cambia Range a custom.",
    "human.range_max": "Score m\xE1ximo del Range personalizado (0-5000, paso 50). Mover un control ajusta el otro para mantener min <= max y cambia Range a custom.",
    "human.janela_inicio": "Inicio de la ventana horaria permitida en horas UTC (0-24); con fin <= inicio la ventana est\xE1 desactivada (24 h).",
    "human.janela_fim": "Fin de la ventana horaria permitida en horas UTC (0-24); fuera de ella la sesi\xF3n se pausa.",
    "human.fadiga_apos": "Tras N partidas en el d\xEDa, las pausas entre partidas crecen hasta 1.5x (0 desactiva).",
    "human.max_derrotas": "La sesi\xF3n se detiene tras N derrotas consecutivas (1-10).",
    "human.pausa_min": "Pausa m\xEDnima entre partidas, en segundos (0-600).",
    "human.pausa_max": "Pausa m\xE1xima entre partidas, en segundos (0-600).",
    "human.pausa_longa_min": "Pausa larga m\xEDnima cada N partidas, en segundos (0-1800).",
    "human.pausa_longa_max": "Pausa larga m\xE1xima cada N partidas, en segundos (0-1800).",
    "human.pausa_longa_apos": "Cada N partidas la sesi\xF3n a\xF1ade una pausa larga (1-50).",
    "play.on": "Activa el Autoplay Quickplay en el Core; el host debe iniciarse con --autoplay (-Auto) para que la cola funcione.",
    "play.mode": "Modo de cola: solo (Quickplay solo), team (Team Duels 2v2), daily (Daily Challenge gratuito, una vez al d\xEDa) o competitive (Duels clasificatorios, opt-in, 3 duels con PLAY NEXT DUEL).",
    "play.requeue": "Tras la pantalla de resultado, espera el cooldown y pulsa Play again.",
    "play.max_hour": "L\xEDmite de partidas terminadas en la \xFAltima hora; al alcanzarlo se detiene con limite-hora.",
    "play.cooldown_s": "Espera en segundos tras una nueva pantalla de resultado antes de volver a la cola.",
    "play.max_loss": "Se detiene tras N derrotas consecutivas (0 desactiva).",
    "play.legit": "Modo legit (solo Quickplay solo): cede 1 partida por ciclo con adivinanzas err\xF3neas (1500-4500 km del objetivo), manteniendo humanizer, rat\xF3n y GUESS normales. Sin efecto en team.",
    "play.legit_mode": "C\xF3mo se cuenta el ciclo legit: por victorias (cede tras N victorias) o por partidas (cede en la N-\xE9sima partida).",
    "play.legit_cada": "Tama\xF1o del ciclo legit: N victorias o N partidas hasta ceder una (1-20).",
    "custom.on": "Reacciona en el chat de la partida con emojis (pesta\xF1a CUSTOM); desactivado por defecto, lo activan el preset Autoplay solo y -Auto.",
    "custom.mode": "C\xF3mo elegir el emoji: mirror (el mismo del oponente), gg (siempre :gg:) o aleatorio entre los slots disponibles.",
    "custom.chance": "Probabilidad de reaccionar a cada mensaje del oponente, en porcentaje (0-100).",
    "custom.cooldown_s": "Espera m\xEDnima entre reacciones del chat, en segundos (5-120).",
    "diag.frames": "Registra los frames de red recibidos en el diagn\xF3stico (uso t\xE9cnico).",
    "diag.export": "Descarga el historial como JSONL (o lo copia al portapapeles).",
    "diag.sel": "Lista botones, canvas y data-testid de la p\xE1gina en el diagn\xF3stico.",
    "diag.version": "Muestra las 4 versiones medidas de la app y el sha256 de app.asar.",
    "cfg.hotkey": "Atajo que abre y cierra el panel (por defecto RShift).",
    "cfg.kill": "Atajo kill switch: elimina el overlay y detiene el Core (por defecto F9).",
    "cfg.stealth": "No escribe los logs del Core en la consola cuando est\xE1 activado.",
    "cfg.streamer": "Modo streamer: oculta HUD y panel y limpia la pantalla para streaming (el host usa --streamer).",
    "cfg.injecao": "Inyecci\xF3n profunda: hooks de main world del host (WS/fetch/XHR/maps), Fetch.enable y env\xEDo WS; desactivada mantiene overlay, auto-pin y resoluci\xF3n keyless sin hooks (el host usa --no-injecao).",
    "cfg.card": "Tarjeta del pa\xEDs en el HUD: muestra tier, continente, matr\xEDculas, direcci\xF3n, bollards y pista de oro del pa\xEDs resuelto; oculta en modo streamer.",
    "cfg.reset": "Restaura todas las preferencias a los valores predeterminados y guarda en localStorage."
  };
  var ROTULOS_OPCOES_ES = {
    "loc.source": { "keyless-rpc": "Keyless (autom\xE1tico)", manual: "Manual", cache: "Solo cach\xE9" },
    "map.style": { pin: "Pin", circle: "C\xEDrculo", crosshair: "Mira" },
    "human.perfil": { auto: "Autom\xE1tico", move: "Move", nomove: "No Move", nmpz: "NMPZ" },
    "human.range": { off: "Desactivado", alto: "Alto (4300-4800)", medio: "Medio (2800-4300)", baixo: "Bajo (1000-2800)", custom: "Personalizado" },
    "play.mode": { solo: "Solo", team: "Team (2v2)", daily: "Daily", competitive: "Competitive" },
    "play.legit_mode": { vitorias: "Victorias", partidas: "Partidas" },
    "custom.mode": { espelhar: "Espejar oponente", gg: "GG", aleatorio: "Aleatorio" }
  };

  // src/core/i18n-fr.ts
  var TEXTOS_FR = {
    // genericos
    "ui.avancado": "Avanc\xE9",
    "ui.avancadoTitle": "Affiche tous les contr\xF4les et les onglets Diagnostic et R\xE9glages",
    "ui.modo": "Mode",
    "ui.presetsAria": "Pr\xE9r\xE9glages",
    "ui.abasAria": "Sections",
    "ui.abaAvancada": "Onglet avanc\xE9",
    "ui.dicaBadge": "ASTUCE",
    "ui.copiar": "Copier",
    "ui.copiado": "Copi\xE9",
    "ui.falhou": "\xC9chec",
    "ui.copiarCoordTitle": "Copier la coordonn\xE9e r\xE9solue",
    "ui.semCoordTitle": "Aucune coordonn\xE9e r\xE9solue",
    "ui.ultimaResolucao": "Derni\xE8re r\xE9solution",
    "ui.aguardandoPano": "En attente du pano\u2026",
    "ui.falhaResolver": "\xC9chec de la r\xE9solution",
    "ui.oculto": "masqu\xE9",
    "ui.pais": "Pays",
    "ui.onde": "O\xD9",
    "ui.confianca": "Confiance",
    "ui.palpite": "Estimation",
    "ui.distancia": "Distance",
    "ui.latencia": "Latence",
    "ui.pano": "Pano",
    "ui.pistasTitulo": "Indices (OCR local)",
    "ui.pistasVazio": "Pas d'OCR pour ce tour (host : --ocr ou --ia)",
    "ui.pistasPaises": "Pays probables",
    "ui.pistasIdiomas": "Langues",
    "ui.pistasPlacas": "Plaques",
    "ui.pistasTlds": "Domaines",
    "ui.pistasTelefones": "T\xE9l\xE9phones",
    "ui.pistasTexto": "Texte OCR",
    "ui.pistasSemPistas": "aucun indice textuel",
    "ui.pistasMotivos": "raisons",
    "ui.iaTitulo": "IA locale (GeoCLIP)",
    "ui.iaVazio": "Paquet IA optionnel non install\xE9 \xB7 t\xE9l\xE9chargez-le dans le hub local (1 clic, ~210 Mo)",
    "ui.iaErro": "\xC9chec de l'IA : {erro}",
    "ui.iaModelo": "mod\xE8le {v}",
    "ui.iaTempo": "{ms} ms",
    "ui.iaCandidato": "{lat}, {lng} \xB7 {pct} %",
    "ui.semCoordenada": "aucune coordonn\xE9e",
    "ui.real": "r\xE9el",
    "ui.palpiteLower": "estimation",
    "ui.legenda": "r\xE9el {real} \xB7 estimation {palpite}",
    "ui.distLine": "estimation \u2192 r\xE9el {dist}",
    "ui.autoOffBanner": "Auto-pin d\xE9sactiv\xE9 \xB7 GUESS automatique d\xE9sactiv\xE9",
    "ui.ultimaAcao": "Derni\xE8re action : {acao} \u2014 {motivo}",
    "ui.autoResumo": "Auto-pin {pin} \xB7 GUESS automatique {guess} \xB7 d\xE9placement uniquement : {move}",
    "ui.on": "activ\xE9",
    "ui.off": "d\xE9sactiv\xE9",
    "ui.sim": "oui",
    "ui.nao": "non",
    "ui.autoplayOff": "Autoplay d\xE9sactiv\xE9",
    "ui.autoplayOn": "Autoplay activ\xE9 \xB7 mode {modo}",
    "ui.modoSolo": "solo",
    "ui.modoTeam": "team (2v2)",
    "ui.modoDaily": "daily",
    "ui.modoCompetitive": "competitive (class\xE9)",
    "ui.requeue": "requeue {v}",
    "ui.maxHora": "max {n}/h",
    "ui.cooldown": "cooldown {n}s",
    "ui.paraDerrotas": "arr\xEAt apr\xE8s {n} d\xE9faites",
    "ui.semParadaDerrotas": "sans limite de d\xE9faites",
    "ui.legitResumo": "legit : c\xE8de 1 toutes les {n} {unidade}{sufixo}",
    "ui.vitorias": "victoires",
    "ui.partidas": "parties",
    "ui.ignoradoTeam": " (ignor\xE9 en team)",
    "ui.ignoradoDaily": " (ignor\xE9 en daily)",
    "ui.ignoradoCompetitive": " (ignor\xE9 en competitive)",
    "ui.ciclo": "cycle {atual}/{total} \xB7 c\xE9d\xE9es {cedidas}",
    "ui.proximaCedida": "prochaine c\xE9d\xE9e",
    "ui.pausadoF7": "EN PAUSE (F7)",
    "ui.hostNaoConectado": "host non connect\xE9 (utilisez -Auto ou --autoplay)",
    "ui.hostFase": "host : {fase}{motivo}",
    "ui.statPartidas": "Parties",
    "ui.statVitorias": "Victoires",
    "ui.statDerrotas": "D\xE9faites",
    "ui.statEmpates": "\xC9galit\xE9s",
    "ui.statWinrate": "Winrate",
    "ui.statUltimaHora": "Derni\xE8re heure",
    "ui.statSequencia": "S\xE9rie de d\xE9faites",
    "ui.statCliques": "Clics",
    "ui.partidaAtual": "Partie en cours",
    "ui.partidaAguardando": "Partie : en attente de donn\xE9es\u2026",
    "ui.partidaLinha": "Mode : {modo} \xB7 {movimento} \xB7 tour {rodada}/{total} \xB7 multiplicateur {mult} \xB7 code {codigo}",
    "ui.customOff": "Emojis du chat d\xE9sactiv\xE9s",
    "ui.customOn": "Emojis du chat activ\xE9s \xB7 mode {modo} \xB7 probabilit\xE9 {chance} % \xB7 cooldown {cooldown}s",
    "ui.humanNota": "Le Humanizer n'agit que lorsqu'il est activ\xE9 ; le driver de test (400\u2013520 ms) reste intact.",
    "ui.rangeResumo": "Range {range} \xB7 score {min}\u2013{max}",
    "ui.estadoCore": "\xC9tat du Core",
    "ui.copiarDiag": "Copier le diagnostic",
    "ui.copiarDiagTitle": "Copie la version, la config effective, l'\xE9tat de l'autoplay et les derni\xE8res erreurs",
    "ui.inspecao": "Inspection des s\xE9lecteurs",
    "ui.inspecaoVazia": "inspection : \u2014",
    "ui.historicoRecente": "Historique r\xE9cent",
    "ui.historicoVazio": "historique vide",
    "ui.cfgNota": "Raccourcis en capture : cliquez puis appuyez sur la touche.",
    "ui.cfgNotaLonga": "{hotkey} ouvre/ferme le panneau \xB7 {kill} kill switch \xB7 F3 bascule le r\xE9solveur pano \xB7 F4 bascule le HUD \xB7 F7 met en pause/reprend l'autoplay. Raccourcis en capture : cliquez puis appuyez sur la touche.",
    "ui.hint": "{hotkey} menu \xB7 F7 pause \xB7 {kill} couper",
    "ui.killBtn": "Kill switch ({tecla})",
    "ui.fecharBtn": "Fermer le panneau ({tecla})",
    "ui.pausar": "Pause",
    "ui.retomar": "Reprendre",
    "ui.pausaTitle": "F7 : mettre l'Autoplay en pause",
    "ui.retomaTitle": "F7 : reprendre l'Autoplay",
    "ui.pressione": "appuyez\u2026",
    "ui.subtitulo": "keyless \xB7 sans API",
    "ui.tituloTitle": "GeoGuessr Menu \xB7 keyless, sans cl\xE9 d'API",
    "ui.statusTitle": "\xC9tat r\xE9el du Core et de l'Autoplay",
    "ui.presetCustom": "Personnalis\xE9 : automatisation ou emojis diff\xE9rents des pr\xE9r\xE9glages \u2014 choisissez une carte ci-dessus ou ajustez les contr\xF4les.",
    "ui.rotuloPersonalizado": "Personnalis\xE9",
    "ui.idiomaTitle": "Langue du panneau",
    "ui.idiomaAria": "Langue",
    "ui.panoRodada": "{pano} \xB7 tour {rodada}/{total}",
    // estado do cabecalho
    "status.paradoKill": "Arr\xEAt\xE9 : kill switch",
    "status.parado": "Arr\xEAt\xE9 : {motivo}",
    "status.pausado": "En pause (F7)",
    "status.ok": "Pano r\xE9solu",
    "status.erro": "Erreur du pano",
    "status.resolvendo": "R\xE9solution du pano",
    "status.aguardando": "En attente du pano",
    // HUD
    "hud.linha1": "PANO {pano} \xB7 TOUR {rodada}/{total} \xB7 PAYS {pais}",
    "hud.off": "locator off \xB7 F3 active \xB7 F4 HUD",
    "hud.aguardando": "en attente du pano",
    "hud.pistasOcrBase": "OCR {v}",
    "hud.pistasIa": "IA {pct} %",
    "hud.resolvendo": "r\xE9solution {pano}\u2026",
    "hud.erro": "ERREUR {erro} \xB7 {latencia}",
    "hud.conf": "conf {v}",
    "hud.onde": "O\xD9 {onde}",
    "hud.cacheHit": "cache hit",
    "hud.dica": "{hotkey} panneau \xB7 F7 pause \xB7 {kill} coupe",
    "hud.contadores": "\xE9v\xE9nements {eventos} \xB7 panos {panos} \xB7 ok {ok} \xB7 erreurs {erro} \xB7 auto-pins {autoPins} \xB7 erreurs internes {errosInternos}",
    "fmt.autoPin": "auto-pin",
    // diagnostico (texto copiavel)
    "diag.titulo": "GeoGuessr Menu - diagnostic",
    "diag.gerado": "g\xE9n\xE9r\xE9 : {ts}",
    "diag.versao": "version : core {v} (API {v})",
    "diag.versoesApp": "versions de l'app : {v}",
    "diag.asar": "asar : {v} \xB7 Steam AppID {id}",
    "diag.estado": "\xE9tat : status={status} actif={ativo} mort={morto} pano={pano} tour={rodada}/{total} mode={modo}",
    "diag.contadores": "compteurs : {v}",
    "diag.ultimaAcao": "derni\xE8re action auto : {acao} ({motivo}) \xE0 {ts}",
    "diag.configEfetiva": "config effective :",
    "diag.autoplay": "autoplay :",
    "diag.playOn": "  play.on={on} \xB7 en pause (F7)={pausado}",
    "diag.hostSemResumo": "  host : pas de r\xE9sum\xE9 (host non d\xE9marr\xE9 avec --autoplay ou en attente du 1er tick)",
    "diag.hostResumo": "  host : phase={fase} enPause={pausado} motifArret={motivo} parties={partidas} victoires={vitorias} defaites={derrotas} egalites={empates} serieDefaites={seq} derniereHeure={hora} clics={cliques}",
    "diag.legit": "  legit : on={on} mode={modo} chaque={cada} victoiresCycle={vc} partiesCycle={pc} cedees={ced} cedant={cedendo}",
    "diag.ultimosErros": "derni\xE8res erreurs ({n} dans l'historique) :",
    "diag.nenhum": "  (aucune)",
    "diag.erroLinha": "  - {ts} \xB7 erreur={erro} \xB7 auto={auto} \xB7 motif={motivo} \xB7 pano={pano} \xB7 tour={rodada}",
    "diagui.status": "status {status} \xB7 actif {ativo} \xB7 mort {morto}",
    "diagui.pano": "pano {pano} \xB7 tour {rodada}/{total} \xB7 mode {modo}",
    "diagui.resposta": "r\xE9ponse {v}",
    "diagui.respostaOk": "ok {coord} \xB7 {fonte} \xB7 {latencia} \xB7 conf {conf}",
    "diagui.respostaErro": "erreur {erro}",
    "diagui.auto": "auto {v}",
    "diagui.pistas": "indices {v}",
    "diagui.ia": "IA locale {v}",
    "diagui.frames": "frames {frames} \xB7 diag.frames {estado}",
    "diagui.versoes": "versions exe {exe} \xB7 paquet {pacote} \xB7 ipc {ipc}",
    // abas
    "tab.locator": "Localiser",
    "tab.mapa": "Carte",
    "tab.auto": "Auto",
    "tab.human": "Humanizer",
    "tab.play": "Autoplay",
    "tab.custom": "Emojis",
    "tab.meta": "Meta",
    "tab.diag": "Diagnostic",
    "tab.cfg": "R\xE9glages",
    "aba.locator": "LOCATOR",
    "aba.mapa": "CARTE",
    "aba.auto": "AUTO",
    "aba.human": "HUMAN",
    "aba.play": "PLAY",
    "aba.custom": "CUSTOM",
    "aba.meta": "META",
    "aba.diag": "DIAG",
    "aba.cfg": "CFG",
    "intro.locator.titulo": "Localiser le pano",
    "intro.locator.descricao": "R\xE9sout le pano par la route keyless et affiche coordonn\xE9e, pays et source.",
    "intro.mapa.titulo": "Carte locale",
    "intro.mapa.descricao": "Compare le lieu r\xE9el et l'estimation en Web Mercator, sans tuiles externes.",
    "intro.auto.titulo": "Auto-pin et GUESS",
    "intro.auto.descricao": "Place l'estimation r\xE9solue et, si activ\xE9, clique GUESS \xE0 votre place. D\xE9sactiv\xE9 en Legit.",
    "intro.human.titulo": "Humanizer",
    "intro.human.descricao": "Humanise timing, offset, Range de score, souris et gestes ; session r\xE9aliste avec fen\xEAtre, fatigue, pauses et limites \u2014 n'agit qu'avec auto-pin/GUESS activ\xE9s. D\xE9sactiv\xE9 en Legit.",
    "intro.play.titulo": "Autoplay Quickplay et Daily",
    "intro.play.descricao": "Entre dans la file solo ou team, joue le Daily Challenge gratuit et r\xE9p\xE8te avec garde-fous. D\xE9sactiv\xE9 en Legit.",
    "intro.custom.titulo": "Emojis du chat",
    "intro.custom.descricao": "R\xE9agit aux emojis de l'adversaire pendant la partie. D\xE9sactiv\xE9 en Legit.",
    "intro.meta.titulo": "Meta : pays et indices",
    "intro.meta.descricao": "Tier list S/A/B/C avec plaques, sens de conduite, paysage, bollards et lignes de route ; recherche locale en portugais et anglais ; quiz hors ligne.",
    "intro.diag.titulo": "Diagnostic",
    "intro.diag.descricao": "Versions, \xE9tat du Core, logs, inspection des s\xE9lecteurs et historique.",
    "intro.cfg.titulo": "R\xE9glages",
    "intro.cfg.descricao": "Raccourcis, kill switch, mode streamer et r\xE9initialisation des pr\xE9f\xE9rences.",
    "nota.locator": "source unique keyless (GetMetadata, sans cl\xE9 d'API) ; cache et indicateur d'origine",
    "nota.mapa": "projection Web Mercator locale ; distance haversine ; sans tuiles/r\xE9seau",
    "nota.auto": "d\xE9sactiv\xE9s par d\xE9faut ; only_move exige le mode move ; validation c\xF4t\xE9 serveur",
    "nota.human": "profils move/nomove/nmpz : offset 20-400 m + queue rare, timing 1.5-6 s, souris B\xE9zier, pan/zoom/drag ; Range de score et session r\xE9aliste (fen\xEAtre, fatigue, pauses, limite quotidienne/d\xE9faites)",
    "nota.play": "Quickplay solo/team : file, ready-check, requeue avec cooldown, plafond horaire et arr\xEAt apr\xE8s d\xE9faites ; mode legit c\xE8de 1 partie par cycle (N victoires ou N parties) ; F7 pause",
    "nota.custom": "emojis dans le chat de la partie : imiter l'adversaire, envoyer GG ou al\xE9atoire ; jamais en cas de pr\xE9cipitation/urgence",
    "nota.meta": "donn\xE9es locales d'\xE9tude (sans r\xE9seau) ; les tiers S/A/B/C sont une r\xE9f\xE9rence rapide, pas une r\xE8gle absolue",
    "nota.diag": "4 versions mesur\xE9es ; asar sha256 ; export JSONL de l'historique",
    "nota.cfg": "pr\xE9f\xE9rences dans localStorage gg_core_cfg_v1 ; RShift panneau, F9 kill ; streamer masque HUD/panneau",
    // meta / tierlist
    "meta.buscaPlaceholder": "Chercher pays, plaque, indice\u2026",
    "meta.buscaAria": "Chercher dans la tier list",
    "meta.todos": "Tous",
    "meta.vazio": "Aucun pays trouv\xE9.",
    "meta.contagem": "{n} sur {total} pays",
    "meta.continente": "Continent",
    "meta.placas": "Plaques",
    "meta.direcao": "Sens de conduite",
    "meta.paisagem": "Paysage",
    "meta.bollards": "Bollards / poteaux",
    "meta.linhas": "Lignes de route",
    "meta.dica": "Indice cl\xE9",
    "meta.direita": "Droite",
    "meta.esquerda": "Gauche",
    "meta.filtroTier": "Filtrer par tier",
    // carte du pays + quiz hors ligne
    "card.titulo": "Carte du pays",
    "quiz.titulo": "Quiz hors ligne",
    "quiz.descricao": "Testez les pays de la tier list sans r\xE9seau ; le score reste en m\xE9moire uniquement.",
    "quiz.modo": "Mode",
    "quiz.modo.multipla": "Choix multiple",
    "quiz.modo.flashcard": "Flashcard",
    "quiz.campo": "Indice",
    "quiz.campo.aleatoria": "Al\xE9atoire",
    "quiz.iniciar": "Nouveau d\xE9fi",
    "quiz.revelar": "R\xE9v\xE9ler la r\xE9ponse",
    "quiz.acertei": "Trouv\xE9",
    "quiz.errei": "Rat\xE9",
    "quiz.proxima": "Suivant",
    "quiz.placar": "{acertos}/{total} bons \xB7 s\xE9rie {sequencia} \xB7 record {melhor}",
    "quiz.vazio": "Cliquez sur Nouveau d\xE9fi pour commencer.",
    "quiz.pergunta": "Quel pays correspond \xE0 cet indice ?",
    "quiz.perguntaFlash": "Quel est l'indice cl\xE9 de ce pays ?",
    "quiz.correto": "Correct !",
    "quiz.incorreto": "Incorrect. R\xE9ponse : {resposta}",
    "quiz.atalhos": "Raccourcis : 1\u20134 r\xE9pondent en choix multiple ; Entr\xE9e avance ; Espace r\xE9v\xE8le en flashcard.",
    // presets
    "preset.legit.subtitulo": "Jeu normal",
    "preset.legit.descricao": "Profil par d\xE9faut : overlay, HUD et mini-carte activ\xE9s ; vous placez et confirmez l'estimation. Sans auto-pin, humanizer, autoplay ni emojis.",
    "preset.auto-pin.subtitulo": "Place + GUESS",
    "preset.auto-pin.descricao": "Overlay + auto-pin : le HUD r\xE9sout le pano, place l'estimation et clique GUESS \xE0 votre place (humanizer auto, sans autoplay ni emojis).",
    "preset.autoplay-solo.subtitulo": "File Quickplay",
    "preset.autoplay-solo.descricao": "Auto-pin + humanizer, file Quickplay solo (6/h, cooldown 10 s, arr\xEAt apr\xE8s 3 d\xE9faites) et emojis CUSTOM.",
    "preset.competitive.rotulo": "Comp\xE9titif",
    "preset.competitive.subtitulo": "Class\xE9 (opt-in)",
    "preset.competitive.descricao": "Competitive Solo/Team : auto-pin + humanizer, file class\xE9e avec requeue (3/h, cooldown 60 s, arr\xEAt apr\xE8s 3 d\xE9faites). N\xE9cessite un abonnement et une confirmation.",
    // onboarding (A3)
    "ui.resolver": "R\xE9soudre",
    "onb.titulo": "Premiers pas",
    "onb.passo": "{atual}/{total}",
    "onb.pular": "Passer",
    "onb.anterior": "Retour",
    "onb.proximo": "Suivant",
    "onb.concluir": "Commencer",
    "onb.fechar": "Fermer",
    "onb.cartao1.titulo": "Bienvenue dans GeoGuessr Menu",
    "onb.cartao1.texto": "{hotkey} ouvre et ferme le menu \xB7 F7 met l'autoplay en pause \xB7 {kill} coupe tout instantan\xE9ment. Fonctionne avec le jeu lanc\xE9 depuis Steam.",
    "onb.cartao2.titulo": "Steam et jeu",
    "onb.cartao2.texto": "Les lanceurs d\xE9tectent Steam et le jeu automatiquement ; utilisez iniciar-steam.bat, -Auto ou -AutoPin, ou v\xE9rifiez avant avec iniciar-steam.ps1 -DryRun. Si le jeu est ailleurs, passez -Jogo <exe>.",
    "onb.cartao2.detectado": "Steam et jeu d\xE9tect\xE9s automatiquement.",
    "onb.cartao2.naoDetectado": "Steam ou jeu non d\xE9tect\xE9 : utilisez -Jogo <exe> ou installez le jeu via Steam.",
    "onb.cartao3.titulo": "Extension et mises \xE0 jour",
    "onb.cartao3.texto": "Pour jouer dans le navigateur (Daily web et clones OpenGuessr, WorldGuessr, FreeGuessr et Geotastic), ouvrez extensao.bat et chargez extension\\dist dans Chrome/Edge en mode d\xE9veloppeur. Le host pr\xE9vient lorsqu'une nouvelle version est disponible.",
    "onb.cartao3.extensao": "Copier le dossier de l'extension",
    "onb.cartao3.update": "V\xE9rifier les mises \xE0 jour",
    "onb.cartao3.updateDisponivel": "Mise \xE0 jour disponible : {versao}",
    "onb.cartao3.semAtualizacao": "Aucune mise \xE0 jour en attente (ou v\xE9rifiez dans le dashboard/hub).",
    "onb.cartao3.updateErro": "Impossible de v\xE9rifier maintenant (h\xF4te absent ou hors ligne)."
  };
  var ROTULOS_CONTROLES_FR = {
    "loc.on": "R\xE9soudre le pano",
    "loc.source": "Source",
    "loc.cache": "Cache par panoId",
    "loc.ttl": "TTL",
    "loc.confirm": "Confirmer le pano",
    "loc.hud": "HUD du pano",
    "loc.decimals": "D\xE9cimales",
    "loc.country": "Pays",
    "map.marker": "Marqueur",
    "map.line": "Ligne d'estimation",
    "map.dist": "Distance",
    "map.zoom": "Zoom",
    "map.style": "Style",
    "auto.pin": "Placer l'estimation",
    "auto.submit": "Envoyer l'estimation",
    "auto.only_move": "D\xE9placement uniquement",
    "auto.delay": "D\xE9lai",
    "auto.jitter": "Jitter",
    "human.on": "Humanizer",
    "human.perfil": "Profil",
    "human.offset": "Offset spatial",
    "human.mouse": "Souris B\xE9zier",
    "human.actions": "Pan/zoom/drag",
    "human.max_daily": "Max parties/jour",
    "human.range": "Range de score",
    "human.range_min": "Range min",
    "human.range_max": "Range max",
    "human.janela_inicio": "D\xE9but de fen\xEAtre",
    "human.janela_fim": "Fin de fen\xEAtre",
    "human.fadiga_apos": "Fatigue apr\xE8s",
    "human.max_derrotas": "Arr\xEAt apr\xE8s d\xE9faites",
    "human.pausa_min": "Pause min",
    "human.pausa_max": "Pause max",
    "human.pausa_longa_min": "Pause longue min",
    "human.pausa_longa_max": "Pause longue max",
    "human.pausa_longa_apos": "Pause longue toutes les",
    "play.on": "Autoplay Quickplay",
    "play.mode": "Mode",
    "play.requeue": "Requeue apr\xE8s la partie",
    "play.max_hour": "Max parties/heure",
    "play.cooldown_s": "Cooldown",
    "play.max_loss": "Arr\xEAt apr\xE8s d\xE9faites",
    "play.legit": "Mode legit",
    "play.legit_mode": "Legit par",
    "play.legit_cada": "C\xE9der toutes les",
    "custom.on": "R\xE9agir dans le chat",
    "custom.mode": "Mode",
    "custom.chance": "Probabilit\xE9",
    "custom.cooldown_s": "Cooldown",
    "diag.frames": "Frames r\xE9seau",
    "diag.export": "Exporter le log",
    "diag.sel": "Inspecter les s\xE9lecteurs",
    "diag.version": "Version de l'app",
    "cfg.hotkey": "Raccourci du menu",
    "cfg.kill": "Raccourci kill switch",
    "cfg.stealth": "Supprimer les exceptions",
    "cfg.streamer": "Mode streamer",
    "cfg.injecao": "Injection profonde",
    "cfg.card": "Carte du pays",
    "cfg.reset": "R\xE9initialiser les pr\xE9f\xE9rences"
  };
  var DETALHES_CONTROLES_FR = {
    "auto.submit": "clique GUESS automatiquement"
  };
  var TOOLTIPS_CONTROLES_FR = {
    "loc.on": "R\xE9sout automatiquement le panoId du tour par la route keyless (F3 bascule).",
    "loc.source": "Source de r\xE9solution : keyless-rpc est la seule source r\xE9seau (GetMetadata sans cl\xE9 d'API) ; manual et cache sont des indicateurs locaux.",
    "loc.cache": "Enregistre la coordonn\xE9e r\xE9solue par panoId dans le cache local et la r\xE9utilise dans le TTL.",
    "loc.ttl": "Dur\xE9e de validit\xE9 du cache par panoId, en heures (1-168).",
    "loc.confirm": "Confirme le pano dans le HUD lorsqu'une coordonn\xE9e est r\xE9solue.",
    "loc.hud": "Affiche ou masque le HUD du pano dans le coin sup\xE9rieur gauche (F4).",
    "loc.decimals": "D\xE9cimales affich\xE9es dans les coordonn\xE9es (4, 5 ou 6).",
    "loc.country": "Affiche le pays et le libell\xE9 O\xD9 (si disponible) dans le HUD et le r\xE9sum\xE9.",
    "map.marker": "Dessine les marqueurs r\xE9el et estimation sur la mini-carte.",
    "map.line": "Relie r\xE9el et estimation par une ligne pointill\xE9e sur la mini-carte.",
    "map.dist": "Affiche la distance haversine entre l'estimation et le lieu r\xE9el sur la mini-carte.",
    "map.zoom": "Zoom de la mini-carte (1 = continent, 6 = p\xE2t\xE9 de maisons).",
    "map.style": "Style du marqueur : pin, circle ou crosshair.",
    "auto.pin": "Place l'estimation sur la carte avec la coordonn\xE9e r\xE9solue d\xE8s que la r\xE9ponse arrive.",
    "auto.submit": "Envoyer l'estimation : clique GUESS automatiquement apr\xE8s placement (d\xE9sactiv\xE9 = place seulement).",
    "auto.only_move": "N'agit que sur les tours de type Move ; d\xE9sactiv\xE9 permet d'agir en No Move et NMPZ.",
    "auto.delay": "D\xE9lai de base avant de placer l'estimation, en millisecondes (50-3000).",
    "auto.jitter": "Variation al\xE9atoire ajout\xE9e au d\xE9lai, en millisecondes (0-500).",
    "human.on": "Active le Humanizer : timing, offset spatial, souris B\xE9zier et pan/zoom humains.",
    "human.perfil": "Profil du humanizer : auto choisit selon le type de tour ; move/nomove/nmpz forcent le mode.",
    "human.offset": "D\xE9cale l'estimation en m\xE8tres (jamais 0 m) selon le profil, avec une queue rare.",
    "human.mouse": "D\xE9place la souris sur une courbe B\xE9zier avec overshoot et micro-pauses.",
    "human.actions": "Effectue pan/zoom/drag dans Street View selon le type de tour.",
    "human.max_daily": "Nombre maximum de parties par jour avec le humanizer activ\xE9 (1-200).",
    "human.range": "Range de score plausible par tour : off (offset du profil), alto (4300-4800), medio (2800-4300), baixo (1000-2800) ou custom ; le score cible devient une distance sur la carte.",
    "human.range_min": "Score minimum du Range personnalis\xE9 (0-5000, pas 50). Modifier un curseur ajuste l'autre pour garder min <= max et passe Range en custom.",
    "human.range_max": "Score maximum du Range personnalis\xE9 (0-5000, pas 50). Modifier un curseur ajuste l'autre pour garder min <= max et passe Range en custom.",
    "human.janela_inicio": "D\xE9but de la fen\xEAtre horaire autoris\xE9e en heures UTC (0-24) ; avec fin <= d\xE9but la fen\xEAtre est d\xE9sactiv\xE9e (24 h).",
    "human.janela_fim": "Fin de la fen\xEAtre horaire autoris\xE9e en heures UTC (0-24) ; en dehors, la session se met en pause.",
    "human.fadiga_apos": "Apr\xE8s N parties dans la journ\xE9e, les pauses entre parties augmentent jusqu'\xE0 1.5x (0 d\xE9sactive).",
    "human.max_derrotas": "La session s'arr\xEAte apr\xE8s N d\xE9faites cons\xE9cutives (1-10).",
    "human.pausa_min": "Pause minimale entre les parties, en secondes (0-600).",
    "human.pausa_max": "Pause maximale entre les parties, en secondes (0-600).",
    "human.pausa_longa_min": "Pause longue minimale toutes les N parties, en secondes (0-1800).",
    "human.pausa_longa_max": "Pause longue maximale toutes les N parties, en secondes (0-1800).",
    "human.pausa_longa_apos": "Toutes les N parties la session ajoute une pause longue (1-50).",
    "play.on": "Active l'Autoplay Quickplay dans le Core ; le host doit \xEAtre lanc\xE9 avec --autoplay (-Auto) pour que la file fonctionne.",
    "play.mode": "Mode de file : solo (Quickplay solo), team (Team Duels 2v2), daily (Daily Challenge gratuit, une fois par jour) ou competitive (Duels class\xE9s, opt-in, 3 duels avec PLAY NEXT DUEL).",
    "play.requeue": "Apr\xE8s l'\xE9cran de r\xE9sultat, attend le cooldown et clique Play again.",
    "play.max_hour": "Plafond de parties termin\xE9es dans la derni\xE8re heure ; atteint, s'arr\xEAte avec limite-hora.",
    "play.cooldown_s": "Attente en secondes apr\xE8s un nouvel \xE9cran de r\xE9sultat avant de relancer la file.",
    "play.max_loss": "S'arr\xEAte apr\xE8s N d\xE9faites cons\xE9cutives (0 d\xE9sactive).",
    "play.legit": "Mode legit (Quickplay solo uniquement) : c\xE8de 1 partie par cycle avec des estimations erron\xE9es (1500-4500 km de la cible), en gardant humanizer, souris et GUESS normaux. Sans effet en team.",
    "play.legit_mode": "Comment compter le cycle legit : par victoires (c\xE8de apr\xE8s N victoires) ou par parties (c\xE8de \xE0 la N-i\xE8me partie).",
    "play.legit_cada": "Taille du cycle legit : N victoires ou N parties avant d'en c\xE9der une (1-20).",
    "custom.on": "R\xE9agit dans le chat de la partie avec des emojis (onglet CUSTOM) ; d\xE9sactiv\xE9 par d\xE9faut, activ\xE9 par le preset Autoplay solo et -Auto.",
    "custom.mode": "Comment choisir l'emoji : mirror (le m\xEAme que l'adversaire), gg (toujours :gg:) ou al\xE9atoire parmi les slots disponibles.",
    "custom.chance": "Probabilit\xE9 de r\xE9agir \xE0 chaque message de l'adversaire, en pourcentage (0-100).",
    "custom.cooldown_s": "Attente minimale entre les r\xE9actions du chat, en secondes (5-120).",
    "diag.frames": "Enregistre les frames r\xE9seau re\xE7ues dans le diagnostic (usage technique).",
    "diag.export": "T\xE9l\xE9charge l'historique en JSONL (ou le copie dans le presse-papiers).",
    "diag.sel": "Liste les boutons, canvas et data-testid de la page dans le diagnostic.",
    "diag.version": "Affiche les 4 versions mesur\xE9es de l'app et le sha256 de app.asar.",
    "cfg.hotkey": "Raccourci qui ouvre et ferme le panneau (par d\xE9faut RShift).",
    "cfg.kill": "Raccourci kill switch : retire l'overlay et arr\xEAte le Core (par d\xE9faut F9).",
    "cfg.stealth": "N'\xE9crit pas les logs du Core dans la console lorsqu'il est activ\xE9.",
    "cfg.streamer": "Mode streamer : masque HUD et panneau et nettoie l'\xE9cran pour le streaming (le host utilise --streamer).",
    "cfg.injecao": "Injection profonde : hooks main world de l'h\xF4te (WS/fetch/XHR/maps), Fetch.enable et envoi WS ; d\xE9sactiv\xE9e garde overlay, auto-pin et r\xE9solution keyless sans hooks (le host utilise --no-injecao).",
    "cfg.card": "Carte du pays dans le HUD : affiche tier, continent, plaques, sens de conduite, bollards et indice cl\xE9 du pays r\xE9solu ; masqu\xE9e en mode streamer.",
    "cfg.reset": "Restaure toutes les pr\xE9f\xE9rences par d\xE9faut et enregistre dans localStorage."
  };
  var ROTULOS_OPCOES_FR = {
    "loc.source": { "keyless-rpc": "Keyless (automatique)", manual: "Manuel", cache: "Cache uniquement" },
    "map.style": { pin: "Pin", circle: "Cercle", crosshair: "R\xE9ticule" },
    "human.perfil": { auto: "Automatique", move: "Move", nomove: "No Move", nmpz: "NMPZ" },
    "human.range": { off: "D\xE9sactiv\xE9", alto: "Haut (4300-4800)", medio: "Moyen (2800-4300)", baixo: "Bas (1000-2800)", custom: "Personnalis\xE9" },
    "play.mode": { solo: "Solo", team: "Team (2v2)", daily: "Daily", competitive: "Competitive" },
    "play.legit_mode": { vitorias: "Victoires", partidas: "Parties" },
    "custom.mode": { espelhar: "Imiter l'adversaire", gg: "GG", aleatorio: "Al\xE9atoire" }
  };

  // src/core/i18n.ts
  var IDIOMAS = ["pt", "en", "es", "fr", "de"];
  function normalizarIdioma(v) {
    if (typeof v !== "string") return null;
    const t2 = v.trim().toLowerCase();
    return t2 === "pt" || t2 === "en" || t2 === "es" || t2 === "fr" || t2 === "de" ? t2 : null;
  }
  var TEXTOS = {
    // genericos
    "ui.avancado": ["Avan\xE7ado", "Advanced"],
    "ui.avancadoTitle": [
      "Mostra todos os controles e as abas Diagn\xF3stico e Ajustes",
      "Shows all controls and the Diagnostics and Settings tabs"
    ],
    "ui.modo": ["Modo", "Mode"],
    "ui.presetsAria": ["Presets", "Presets"],
    "ui.abasAria": ["Se\xE7\xF5es", "Sections"],
    "ui.abaAvancada": ["Aba avan\xE7ada", "Advanced tab"],
    "ui.dicaBadge": ["DICA", "TIP"],
    "ui.copiar": ["Copiar", "Copy"],
    "ui.copiado": ["Copiado", "Copied"],
    "ui.falhou": ["Falhou", "Failed"],
    "ui.copiarCoordTitle": ["Copiar coordenada resolvida", "Copy resolved coordinate"],
    "ui.semCoordTitle": ["Sem coordenada resolvida", "No resolved coordinate"],
    "ui.ultimaResolucao": ["\xDAltima resolu\xE7\xE3o", "Last resolution"],
    "ui.aguardandoPano": ["Aguardando pano\u2026", "Waiting for pano\u2026"],
    "ui.falhaResolver": ["Falha ao resolver", "Failed to resolve"],
    "ui.oculto": ["oculto", "hidden"],
    "ui.pais": ["Pa\xEDs", "Country"],
    "ui.onde": ["ONDE", "WHERE"],
    "ui.confianca": ["Confian\xE7a", "Confidence"],
    "ui.palpite": ["Palpite", "Guess"],
    "ui.distancia": ["Dist\xE2ncia", "Distance"],
    "ui.latencia": ["Lat\xEAncia", "Latency"],
    "ui.pano": ["Pano", "Pano"],
    "ui.pistasTitulo": ["Pistas (OCR local)", "Clues (local OCR)"],
    "ui.pistasVazio": [
      "Sem OCR nesta rodada (host: --ocr ou --ia)",
      "No OCR this round (host: --ocr or --ia)"
    ],
    "ui.pistasPaises": ["Pa\xEDses prov\xE1veis", "Likely countries"],
    "ui.pistasIdiomas": ["Idiomas", "Languages"],
    "ui.pistasPlacas": ["Placas", "Plates"],
    "ui.pistasTlds": ["Dom\xEDnios", "Domains"],
    "ui.pistasTelefones": ["Telefones", "Phones"],
    "ui.pistasTexto": ["Texto OCR", "OCR text"],
    "ui.pistasSemPistas": ["sem pistas textuais", "no textual clues"],
    "ui.pistasMotivos": ["motivos", "reasons"],
    "ui.iaTitulo": ["IA local (GeoCLIP)", "Local AI (GeoCLIP)"],
    "ui.iaVazio": [
      "Pacote IA opcional n\xE3o instalado \xB7 baixe no hub local (1 clique, ~210 MB)",
      "Optional AI pack not installed \xB7 download in local hub (1 click, ~210 MB)"
    ],
    "ui.iaErro": ["IA falhou: {erro}", "AI failed: {erro}"],
    "ui.iaModelo": ["modelo {v}", "model {v}"],
    "ui.iaTempo": ["{ms} ms", "{ms} ms"],
    "ui.iaCandidato": ["{lat}, {lng} \xB7 {pct}%", "{lat}, {lng} \xB7 {pct}%"],
    "ui.semCoordenada": ["sem coordenada", "no coordinate"],
    "ui.real": ["real", "actual"],
    "ui.palpiteLower": ["palpite", "guess"],
    "ui.legenda": ["real {real} \xB7 palpite {palpite}", "actual {real} \xB7 guess {palpite}"],
    "ui.distLine": ["palpite \u2192 real {dist}", "guess \u2192 actual {dist}"],
    "ui.autoOffBanner": [
      "Auto-pin desligado \xB7 GUESS autom\xE1tico desligado",
      "Auto-pin off \xB7 automatic GUESS off"
    ],
    "ui.ultimaAcao": ["\xDAltima a\xE7\xE3o: {acao} \u2014 {motivo}", "Last action: {acao} \u2014 {motivo}"],
    "ui.autoResumo": [
      "Auto-pin {pin} \xB7 GUESS autom\xE1tico {guess} \xB7 s\xF3 em movimento: {move}",
      "Auto-pin {pin} \xB7 automatic GUESS {guess} \xB7 move only: {move}"
    ],
    "ui.on": ["ligado", "on"],
    "ui.off": ["desligado", "off"],
    "ui.sim": ["sim", "yes"],
    "ui.nao": ["n\xE3o", "no"],
    "ui.autoplayOff": ["Autoplay desligado", "Autoplay off"],
    "ui.autoplayOn": ["Autoplay ligado \xB7 modo {modo}", "Autoplay on \xB7 mode {modo}"],
    "ui.modoSolo": ["solo", "solo"],
    "ui.modoTeam": ["team (2v2)", "team (2v2)"],
    "ui.modoDaily": ["daily", "daily"],
    "ui.modoCompetitive": ["competitive (ranqueado)", "competitive (ranked)"],
    "ui.requeue": ["requeue {v}", "requeue {v}"],
    "ui.maxHora": ["m\xE1x {n}/h", "max {n}/h"],
    "ui.cooldown": ["cooldown {n}s", "cooldown {n}s"],
    "ui.paraDerrotas": ["para ap\xF3s {n} derrotas", "stops after {n} losses"],
    "ui.semParadaDerrotas": ["sem parada por derrotas", "no loss limit"],
    "ui.legitResumo": [
      "legit: cede 1 a cada {n} {unidade}{sufixo}",
      "legit: cedes 1 every {n} {unit}{suffix}"
    ],
    "ui.vitorias": ["vit\xF3rias", "wins"],
    "ui.partidas": ["partidas", "matches"],
    "ui.ignoradoTeam": [" (ignorado no team)", " (ignored in team)"],
    "ui.ignoradoDaily": [" (ignorado no daily)", " (ignored in daily)"],
    "ui.ignoradoCompetitive": [" (ignorado no competitive)", " (ignored in competitive)"],
    "ui.ciclo": ["ciclo {atual}/{total} \xB7 cedidas {cedidas}", "cycle {atual}/{total} \xB7 ceded {cedidas}"],
    "ui.proximaCedida": ["pr\xF3xima cedida", "next ceded"],
    "ui.pausadoF7": ["PAUSADO (F7)", "PAUSED (F7)"],
    "ui.hostNaoConectado": [
      "host n\xE3o conectado (use -Auto ou --autoplay)",
      "host not connected (use -Auto or --autoplay)"
    ],
    "ui.hostFase": ["host: {fase}{motivo}", "host: {fase}{motivo}"],
    "ui.statPartidas": ["Partidas", "Matches"],
    "ui.statVitorias": ["Vit\xF3rias", "Wins"],
    "ui.statDerrotas": ["Derrotas", "Losses"],
    "ui.statEmpates": ["Empates", "Ties"],
    "ui.statWinrate": ["Winrate", "Winrate"],
    "ui.statUltimaHora": ["\xDAltima hora", "Last hour"],
    "ui.statSequencia": ["Derrotas seguidas", "Loss streak"],
    "ui.statCliques": ["Cliques", "Clicks"],
    "ui.partidaAtual": ["Partida atual", "Current match"],
    "ui.partidaAguardando": ["Partida: aguardando dados\u2026", "Match: waiting for data\u2026"],
    "ui.partidaLinha": [
      "Modo: {modo} \xB7 {movimento} \xB7 rodada {rodada}/{total} \xB7 multiplicador {mult} \xB7 c\xF3digo {codigo}",
      "Mode: {modo} \xB7 {movimento} \xB7 round {rodada}/{total} \xB7 multiplier {mult} \xB7 code {codigo}"
    ],
    "ui.customOff": ["Emojis no chat desligados", "Chat emojis off"],
    "ui.customOn": [
      "Emojis no chat ligados \xB7 modo {modo} \xB7 chance {chance}% \xB7 cooldown {cooldown}s",
      "Chat emojis on \xB7 mode {modo} \xB7 chance {chance}% \xB7 cooldown {cooldown}s"
    ],
    "ui.humanNota": [
      "O Humanizer s\xF3 age com o Humanizer ligado; o driver de teste (400\u2013520 ms) continua intacto.",
      "The Humanizer only acts when enabled; the test driver (400\u2013520 ms) stays untouched."
    ],
    "ui.rangeResumo": [
      "Range {range} \xB7 score {min}\u2013{max}",
      "Range {range} \xB7 score {min}\u2013{max}"
    ],
    "ui.estadoCore": ["Estado do Core", "Core state"],
    "ui.copiarDiag": ["Copiar diagn\xF3stico", "Copy diagnostics"],
    "ui.copiarDiagTitle": [
      "Copia vers\xE3o, config efetiva, estado do autoplay e \xFAltimos erros",
      "Copies version, effective config, autoplay state and latest errors"
    ],
    "ui.inspecao": ["Inspe\xE7\xE3o de seletores", "Selector inspection"],
    "ui.inspecaoVazia": ["inspe\xE7\xE3o: \u2014", "inspection: \u2014"],
    "ui.historicoRecente": ["Hist\xF3rico recente", "Recent history"],
    "ui.historicoVazio": ["hist\xF3rico vazio", "empty history"],
    "ui.cfgNota": ["Atalhos em captura: clique e pressione a tecla.", "Capturing shortcuts: click and press the key."],
    "ui.cfgNotaLonga": [
      "{hotkey} abre/fecha o painel \xB7 {kill} kill switch \xB7 F3 alterna resolver pano \xB7 F4 alterna HUD \xB7 F7 pausa/retoma o autoplay. Keybinds em captura: clique e pressione a tecla.",
      "{hotkey} opens/closes the panel \xB7 {kill} kill switch \xB7 F3 toggles pano resolver \xB7 F4 toggles HUD \xB7 F7 pauses/resumes autoplay. Capturing shortcuts: click and press the key."
    ],
    "ui.hint": ["{hotkey} menu \xB7 F7 pausa \xB7 {kill} desligar", "{hotkey} menu \xB7 F7 pause \xB7 {kill} kill"],
    "ui.killBtn": ["Kill switch ({tecla})", "Kill switch ({tecla})"],
    "ui.fecharBtn": ["Fechar painel ({tecla})", "Close panel ({tecla})"],
    "ui.pausar": ["Pausar", "Pause"],
    "ui.retomar": ["Retomar", "Resume"],
    "ui.pausaTitle": ["F7: pausar o Autoplay", "F7: pause Autoplay"],
    "ui.retomaTitle": ["F7: retomar o Autoplay", "F7: resume Autoplay"],
    "ui.pressione": ["pressione\u2026", "press\u2026"],
    "ui.subtitulo": ["keyless \xB7 sem API", "keyless \xB7 no API"],
    "ui.tituloTitle": ["GeoGuessr Menu \xB7 keyless, sem API key", "GeoGuessr Menu \xB7 keyless, no API key"],
    "ui.statusTitle": ["Estado real do Core e do Autoplay", "Real Core and Autoplay state"],
    "ui.presetCustom": [
      "Personalizado: automa\xE7\xE3o ou emojis diferentes dos presets \u2014 escolha um card acima ou ajuste os controles.",
      "Custom: automation or emojis differ from presets \u2014 pick a card above or adjust the controls."
    ],
    "ui.rotuloPersonalizado": ["Personalizado", "Custom"],
    "ui.idiomaTitle": ["Idioma do painel", "Panel language"],
    "ui.idiomaAria": ["Idioma", "Language"],
    // estado do cabecalho
    "status.paradoKill": ["Parado: kill switch", "Stopped: kill switch"],
    "status.parado": ["Parado: {motivo}", "Stopped: {motivo}"],
    "status.pausado": ["Pausado (F7)", "Paused (F7)"],
    "status.ok": ["Pano resolvido", "Pano resolved"],
    "status.erro": ["Erro no pano", "Pano error"],
    "status.resolvendo": ["Resolvendo pano", "Resolving pano"],
    "status.aguardando": ["Aguardando pano", "Waiting for pano"],
    // HUD
    "hud.linha1": [
      "PANO {pano} \xB7 RODADA {rodada}/{total} \xB7 PA\xCDS {pais}",
      "PANO {pano} \xB7 ROUND {rodada}/{total} \xB7 COUNTRY {pais}"
    ],
    "hud.off": ["locator off \xB7 F3 liga \xB7 F4 HUD", "locator off \xB7 F3 toggles \xB7 F4 HUD"],
    "hud.aguardando": ["aguardando pano", "waiting for pano"],
    "hud.pistasOcrBase": ["OCR {v}", "OCR {v}"],
    "hud.pistasIa": ["IA {pct}%", "AI {pct}%"],
    "hud.resolvendo": ["resolvendo {pano}\u2026", "resolving {pano}\u2026"],
    "hud.erro": ["ERRO {erro} \xB7 {latencia}", "ERROR {erro} \xB7 {latencia}"],
    "hud.conf": ["conf {v}", "conf {v}"],
    "hud.onde": ["ONDE {onde}", "WHERE {onde}"],
    "hud.cacheHit": ["cache hit", "cache hit"],
    "hud.dica": ["{hotkey} painel \xB7 F7 pausa \xB7 {kill} desliga", "{hotkey} panel \xB7 F7 pause \xB7 {kill} kill"],
    "hud.contadores": [
      "eventos {eventos} \xB7 panos {panos} \xB7 ok {ok} \xB7 erro {erro} \xB7 auto-pins {autoPins} \xB7 erros internos {errosInternos}",
      "events {eventos} \xB7 panos {panos} \xB7 ok {ok} \xB7 errors {erro} \xB7 auto-pins {autoPins} \xB7 internal errors {errosInternos}"
    ],
    "fmt.autoPin": ["auto-pin", "auto-pin"],
    // diagnostico (texto copiavel)
    "diag.titulo": ["GeoGuessr Menu - diagnostico", "GeoGuessr Menu - diagnostics"],
    "diag.gerado": ["gerado: {ts}", "generated: {ts}"],
    "diag.versao": ["versao: core {v} (API {v})", "version: core {v} (API {v})"],
    "diag.versoesApp": ["versoes do app: {v}", "app versions: {v}"],
    "diag.asar": ["asar: {v} \xB7 Steam AppID {id}", "asar: {v} \xB7 Steam AppID {id}"],
    "diag.estado": [
      "estado: status={status} ativo={ativo} morto={morto} pano={pano} rodada={rodada}/{total} modo={modo}",
      "state: status={status} active={ativo} dead={morto} pano={pano} round={rodada}/{total} mode={modo}"
    ],
    "diag.contadores": ["contadores: {v}", "counters: {v}"],
    "diag.ultimaAcao": [
      "ultima acao auto: {acao} ({motivo}) em {ts}",
      "last auto action: {acao} ({motivo}) at {ts}"
    ],
    "diag.configEfetiva": ["config efetiva:", "effective config:"],
    "diag.autoplay": ["autoplay:", "autoplay:"],
    "diag.playOn": ["  play.on={on} \xB7 pausado (F7)={pausado}", "  play.on={on} \xB7 paused (F7)={pausado}"],
    "diag.hostSemResumo": [
      "  host: sem resumo (host nao iniciado com --autoplay ou aguardando o 1o tick)",
      "  host: no summary (host not started with --autoplay or waiting for the 1st tick)"
    ],
    "diag.hostResumo": [
      "  host: fase={fase} pausado={pausado} motivoParada={motivo} partidas={partidas} vitorias={vitorias} derrotas={derrotas} empates={empates} sequenciaDerrotas={seq} ultimaHora={hora} cliques={cliques}",
      "  host: phase={fase} paused={pausado} stopReason={motivo} matches={partidas} wins={vitorias} losses={derrotas} ties={empates} lossStreak={seq} lastHour={hora} clicks={cliques}"
    ],
    "diag.legit": [
      "  legit: on={on} modo={modo} cada={cada} vitoriasCiclo={vc} partidasCiclo={pc} cedidas={ced} cedendo={cedendo}",
      "  legit: on={on} mode={modo} every={cada} winsCycle={vc} matchesCycle={pc} ceded={ced} ceding={cedendo}"
    ],
    "diag.ultimosErros": ["ultimos erros ({n} no historico):", "latest errors ({n} in history):"],
    "diag.nenhum": ["  (nenhum)", "  (none)"],
    "diag.erroLinha": [
      "  - {ts} \xB7 erro={erro} \xB7 auto={auto} \xB7 motivo={motivo} \xB7 pano={pano} \xB7 rodada={rodada}",
      "  - {ts} \xB7 error={erro} \xB7 auto={auto} \xB7 reason={motivo} \xB7 pano={pano} \xB7 round={rodada}"
    ],
    "diagui.status": ["status {status} \xB7 ativo {ativo} \xB7 morto {morto}", "status {status} \xB7 active {ativo} \xB7 dead {morto}"],
    "diagui.pano": [
      "pano {pano} \xB7 rodada {rodada}/{total} \xB7 modo {modo}",
      "pano {pano} \xB7 round {rodada}/{total} \xB7 mode {modo}"
    ],
    "diagui.resposta": ["resposta {v}", "response {v}"],
    "diagui.respostaOk": [
      "ok {coord} \xB7 {fonte} \xB7 {latencia} \xB7 conf {conf}",
      "ok {coord} \xB7 {fonte} \xB7 {latencia} \xB7 conf {conf}"
    ],
    "diagui.respostaErro": ["erro {erro}", "error {erro}"],
    "diagui.auto": ["auto {v}", "auto {v}"],
    "diagui.pistas": ["pistas {v}", "clues {v}"],
    "diagui.ia": ["IA local {v}", "local AI {v}"],
    "diagui.frames": ["frames {frames} \xB7 diag.frames {estado}", "frames {frames} \xB7 diag.frames {estado}"],
    "diagui.versoes": [
      "versoes exe {exe} \xB7 pacote {pacote} \xB7 ipc {ipc}",
      "versions exe {exe} \xB7 package {pacote} \xB7 ipc {ipc}"
    ],
    // abas
    "tab.locator": ["Localizar", "Locate"],
    "tab.mapa": ["Mapa", "Map"],
    "tab.auto": ["Auto", "Auto"],
    "tab.human": ["Humanizer", "Humanizer"],
    "tab.play": ["Autoplay", "Autoplay"],
    "tab.custom": ["Emojis", "Emojis"],
    "tab.meta": ["Meta", "Meta"],
    "tab.diag": ["Diagn\xF3stico", "Diagnostics"],
    "tab.cfg": ["Ajustes", "Settings"],
    "aba.locator": ["LOCATOR", "LOCATOR"],
    "aba.mapa": ["MAPA", "MAP"],
    "aba.auto": ["AUTO", "AUTO"],
    "aba.human": ["HUMAN", "HUMAN"],
    "aba.play": ["PLAY", "PLAY"],
    "aba.custom": ["CUSTOM", "CUSTOM"],
    "aba.meta": ["META", "META"],
    "aba.diag": ["DIAG", "DIAG"],
    "aba.cfg": ["CFG", "CFG"],
    "intro.locator.titulo": ["Localizar pano", "Locate pano"],
    "intro.locator.descricao": [
      "Resolve o pano pela rota keyless e mostra coordenada, pa\xEDs e fonte.",
      "Resolves the pano through the keyless route and shows coordinate, country and source."
    ],
    "intro.mapa.titulo": ["Mapa local", "Local map"],
    "intro.mapa.descricao": [
      "Compara o local real e o palpite em Web Mercator, sem tiles externos.",
      "Compares the actual location and the guess in Web Mercator, with no external tiles."
    ],
    "intro.auto.titulo": ["Auto-pin e GUESS", "Auto-pin and GUESS"],
    "intro.auto.descricao": [
      "Marca o palpite resolvido e, se ligado, clica GUESS para voc\xEA. Desligado no Legit.",
      "Marks the resolved guess and, if enabled, clicks GUESS for you. Off in Legit."
    ],
    "intro.human.titulo": ["Humanizer", "Humanizer"],
    "intro.human.descricao": [
      "Humaniza timing, offset, Range de score, mouse e gestos; sess\xE3o realista com janela, fadiga, pausas e limites \u2014 s\xF3 age com auto-pin/GUESS ligados. Desligado no Legit.",
      "Humanizes timing, offset, score Range, mouse and gestures; realistic session with time window, fatigue, breaks and limits \u2014 only acts with auto-pin/GUESS on. Off in Legit."
    ],
    "intro.play.titulo": ["Autoplay Quickplay e Daily", "Quickplay and Daily Autoplay"],
    "intro.play.descricao": [
      "Entra na fila solo ou team, joga o Daily Challenge gratuito e repete com guardrails. Desligado no Legit.",
      "Joins the solo or team queue, plays the free Daily Challenge and repeats with guardrails. Off in Legit."
    ],
    "intro.custom.titulo": ["Emojis no chat", "Chat emojis"],
    "intro.custom.descricao": [
      "Reage a emojis do oponente durante a partida. Desligado no Legit.",
      "Reacts to opponent emojis during the match. Off in Legit."
    ],
    "intro.meta.titulo": ["Meta: pa\xEDses e pistas", "Meta: countries and clues"],
    "intro.meta.descricao": [
      "Tier list S/A/B/C com placas, dire\xE7\xE3o, paisagem, bollards e linhas de estrada; busca local em portugu\xEAs e ingl\xEAs; quiz offline.",
      "S/A/B/C tier list with plates, driving side, landscape, bollards and road lines; local search in Portuguese and English; offline quiz."
    ],
    "intro.diag.titulo": ["Diagn\xF3stico", "Diagnostics"],
    "intro.diag.descricao": [
      "Vers\xF5es, estado do Core, logs, inspe\xE7\xE3o de seletores e hist\xF3rico.",
      "Versions, Core state, logs, selector inspection and history."
    ],
    "intro.cfg.titulo": ["Ajustes", "Settings"],
    "intro.cfg.descricao": [
      "Atalhos, kill switch, modo streamer e reset de prefer\xEAncias.",
      "Shortcuts, kill switch, streamer mode and preference reset."
    ],
    "nota.locator": [
      "fonte unica keyless (GetMetadata, sem API key); cache e indicador de origem",
      "single keyless source (GetMetadata, no API key); cache is a source indicator"
    ],
    "nota.mapa": [
      "projecao Web Mercator local; distancia haversine; sem tiles/rede",
      "local Web Mercator projection; haversine distance; no tiles/network"
    ],
    "nota.auto": [
      "defaults desligados; only_move exige modo move; validacao no servidor",
      "defaults off; only_move requires move mode; server-side validation"
    ],
    "nota.human": [
      "perfis move/nomove/nmpz: offset 20-400 m + cauda rara, timing 1.5-6 s, mouse Bezier, pan/zoom/drag; Range de score e sessao realista (janela, fadiga, pausas, limite diario/derrotas)",
      "move/nomove/nmpz profiles: 20-400 m offset + rare tail, 1.5-6 s timing, Bezier mouse, pan/zoom/drag; score Range and realistic session (window, fatigue, breaks, daily/loss limits)"
    ],
    "nota.play": [
      "Quickplay solo/team: fila, ready-check, requeue com cooldown, teto por hora e parada por derrotas; modo legit cede 1 partida por ciclo (N vitorias ou N partidas); F7 pausa",
      "Solo/team Quickplay: queue, ready-check, requeue with cooldown, hourly cap and loss limit; legit mode cedes 1 match per cycle (N wins or N matches); F7 pauses"
    ],
    "nota.custom": [
      "emojis no chat da partida: espelhar o oponente, mandar GG ou aleatorio; nunca durante pressa/emergencia",
      "match chat emojis: mirror the opponent, send GG or random; never during rush/emergency"
    ],
    "nota.meta": [
      "dados locais de estudo (sem rede); tiers S/A/B/C sao referencia rapida, nao regra absoluta",
      "local study data (no network); S/A/B/C tiers are a quick reference, not an absolute rule"
    ],
    "nota.diag": [
      "4 versoes medidas; asar sha256; export JSONL do historico",
      "4 measured versions; asar sha256; history JSONL export"
    ],
    "nota.cfg": [
      "preferencias em localStorage gg_core_cfg_v1; RShift painel, F9 kill; streamer limpa HUD/painel",
      "preferences in localStorage gg_core_cfg_v1; RShift panel, F9 kill; streamer hides HUD/panel"
    ],
    // meta / tierlist
    "meta.buscaPlaceholder": ["Buscar pa\xEDs, placa, pista\u2026", "Search country, plate, clue\u2026"],
    "meta.buscaAria": ["Buscar na tier list", "Search the tier list"],
    "meta.todos": ["Todos", "All"],
    "meta.vazio": ["Nenhum pa\xEDs encontrado.", "No country found."],
    "meta.contagem": ["{n} de {total} pa\xEDs(es)", "{n} of {total} country(ies)"],
    "meta.continente": ["Continente", "Continent"],
    "meta.placas": ["Placas", "Plates"],
    "meta.direcao": ["Dire\xE7\xE3o", "Driving side"],
    "meta.paisagem": ["Paisagem", "Landscape"],
    "meta.bollards": ["Bollards / postes", "Bollards / posts"],
    "meta.linhas": ["Linhas de estrada", "Road lines"],
    "meta.dica": ["Dica de ouro", "Key clue"],
    "meta.direita": ["Direita", "Right"],
    "meta.esquerda": ["Esquerda", "Left"],
    "meta.filtroTier": ["Filtrar por tier", "Filter by tier"],
    // card do pais + quiz offline
    "card.titulo": ["Card do pa\xEDs", "Country card"],
    "quiz.titulo": ["Quiz offline", "Offline quiz"],
    "quiz.descricao": [
      "Teste os pa\xEDses da tier list sem rede; o placar fica s\xF3 na mem\xF3ria.",
      "Test the tier-list countries offline; the score stays in memory only."
    ],
    "quiz.modo": ["Modo", "Mode"],
    "quiz.modo.multipla": ["M\xFAltipla escolha", "Multiple choice"],
    "quiz.modo.flashcard": ["Flashcard", "Flashcard"],
    "quiz.campo": ["Pista", "Clue"],
    "quiz.campo.aleatoria": ["Aleat\xF3ria", "Random"],
    "quiz.iniciar": ["Novo desafio", "New quiz"],
    "quiz.revelar": ["Revelar resposta", "Reveal answer"],
    "quiz.acertei": ["Acertei", "Got it"],
    "quiz.errei": ["Errei", "Missed"],
    "quiz.proxima": ["Pr\xF3xima", "Next"],
    "quiz.placar": [
      "{acertos}/{total} acertos \xB7 sequ\xEAncia {sequencia} \xB7 melhor {melhor}",
      "{acertos}/{total} correct \xB7 streak {sequencia} \xB7 best {melhor}"
    ],
    "quiz.vazio": ["Clique em Novo desafio para come\xE7ar.", "Click New quiz to start."],
    "quiz.pergunta": ["Qual pa\xEDs combina com esta pista?", "Which country matches this clue?"],
    "quiz.perguntaFlash": ["Qual \xE9 a dica de ouro deste pa\xEDs?", "What is the key clue for this country?"],
    "quiz.correto": ["Correto!", "Correct!"],
    "quiz.incorreto": ["Incorreto. Resposta: {resposta}", "Incorrect. Answer: {resposta}"],
    "quiz.atalhos": [
      "Atalhos: 1\u20134 respondem na m\xFAltipla escolha; Enter avan\xE7a; Espa\xE7o revela no flashcard.",
      "Shortcuts: 1\u20134 answer in multiple choice; Enter advances; Space reveals in flashcard."
    ],
    // presets
    "preset.legit.subtitulo": ["Jogo normal", "Normal play"],
    "preset.legit.descricao": [
      "Perfil padr\xE3o: overlay, HUD e mini-mapa ligados; voc\xEA marca e confirma o palpite. Sem auto-pin, humanizer, autoplay ou emojis.",
      "Default profile: overlay, HUD and minimap on; you place and confirm the guess. No auto-pin, humanizer, autoplay or emojis."
    ],
    "preset.auto-pin.subtitulo": ["Marca + GUESS", "Marks + GUESS"],
    "preset.auto-pin.descricao": [
      "Overlay + auto-pin: o HUD resolve o pano, marca o palpite e clica GUESS para voc\xEA (humanizer auto, sem autoplay nem emojis).",
      "Overlay + auto-pin: the HUD resolves the pano, places the guess and clicks GUESS for you (auto humanizer, no autoplay or emojis)."
    ],
    "preset.autoplay-solo.subtitulo": ["Fila Quickplay", "Quickplay queue"],
    "preset.autoplay-solo.descricao": [
      "Auto-pin + humanizer, fila Quickplay solo (6/h, cooldown 10 s, para ap\xF3s 3 derrotas) e emojis CUSTOM.",
      "Auto-pin + humanizer, solo Quickplay queue (6/h, 10 s cooldown, stops after 3 losses) and CUSTOM emojis."
    ],
    "preset.competitive.rotulo": ["Competitivo", "Competitive"],
    "preset.competitive.subtitulo": ["Ranqueado (opt-in)", "Ranked (opt-in)"],
    "preset.competitive.descricao": [
      "Competitive Solo/Team: auto-pin + humanizer, fila ranqueada com requeue (3/h, cooldown 60 s, para ap\xF3s 3 derrotas). Exige assinatura e confirma\xE7\xE3o.",
      "Competitive Solo/Team: auto-pin + humanizer, ranked queue with requeue (3/h, 60 s cooldown, stops after 3 losses). Requires subscription and confirmation."
    ],
    // onboarding (A3)
    "ui.resolver": ["Resolver", "Resolver"],
    "ui.panoRodada": ["{pano} \xB7 rodada {rodada}/{total}", "{pano} \xB7 round {rodada}/{total}"],
    "onb.titulo": ["Primeiros passos", "Getting started"],
    "onb.passo": ["{atual}/{total}", "{atual}/{total}"],
    "onb.pular": ["Pular", "Skip"],
    "onb.anterior": ["Voltar", "Back"],
    "onb.proximo": ["Pr\xF3ximo", "Next"],
    "onb.concluir": ["Come\xE7ar", "Start"],
    "onb.fechar": ["Fechar", "Close"],
    "onb.cartao1.titulo": ["Bem-vindo ao GeoGuessr Menu", "Welcome to GeoGuessr Menu"],
    "onb.cartao1.texto": [
      "{hotkey} abre e fecha o menu \xB7 F7 pausa o autoplay \xB7 {kill} desliga tudo na hora. Funciona com o jogo aberto pela Steam.",
      "{hotkey} opens and closes the menu \xB7 F7 pauses autoplay \xB7 {kill} kills everything instantly. Works with the game launched from Steam."
    ],
    "onb.cartao2.titulo": ["Steam e jogo", "Steam and game"],
    "onb.cartao2.texto": [
      "Os iniciadores detectam Steam e jogo automaticamente; use iniciar-steam.bat, -Auto ou -AutoPin, ou confira antes com iniciar-steam.ps1 -DryRun. Se o jogo estiver em outra pasta, passe -Jogo <exe>.",
      "The launchers detect Steam and the game automatically; use iniciar-steam.bat, -Auto or -AutoPin, or check first with iniciar-steam.ps1 -DryRun. If the game is elsewhere, pass -Jogo <exe>."
    ],
    "onb.cartao2.detectado": ["Steam e jogo detectados automaticamente.", "Steam and game detected automatically."],
    "onb.cartao2.naoDetectado": [
      "Steam ou jogo n\xE3o detectados: use -Jogo <exe> ou instale o jogo pela Steam.",
      "Steam or game not detected: use -Jogo <exe> or install the game through Steam."
    ],
    "onb.cartao3.titulo": ["Extens\xE3o e atualiza\xE7\xF5es", "Extension and updates"],
    "onb.cartao3.texto": [
      "Para jogar no navegador (Daily web e clones OpenGuessr, WorldGuessr, FreeGuessr e Geotastic), abra extensao.bat e carregue extension\\dist no Chrome/Edge em modo desenvolvedor. O host avisa quando h\xE1 vers\xE3o nova.",
      "To play in the browser (web Daily and OpenGuessr, WorldGuessr, FreeGuessr and Geotastic clones), run extensao.bat and load extension\\dist in Chrome/Edge developer mode. The host notifies when a new version is out."
    ],
    "onb.cartao3.extensao": ["Copiar pasta da extens\xE3o", "Copy extension folder"],
    "onb.cartao3.update": ["Verificar atualiza\xE7\xE3o", "Check for update"],
    "onb.cartao3.updateDisponivel": ["Atualiza\xE7\xE3o dispon\xEDvel: {versao}", "Update available: {versao}"],
    "onb.cartao3.semAtualizacao": ["Sem atualiza\xE7\xE3o pendente (ou verifique no dashboard/hub).", "No pending update (or check in the dashboard/hub)."],
    "onb.cartao3.updateErro": ["N\xE3o foi poss\xEDvel verificar agora (sem host ou sem rede).", "Could not check right now (no host or offline)."]
  };
  var TEXTOS_OUTROS = {
    es: TEXTOS_ES,
    fr: TEXTOS_FR,
    de: TEXTOS_DE
  };
  function t(lang, chave, vars) {
    const par = TEXTOS[chave];
    let s;
    if (lang === "pt") s = par[0];
    else if (lang === "en") s = par[1];
    else s = TEXTOS_OUTROS[lang][chave];
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        s = s.split(`{${k}}`).join(String(v));
      }
    }
    return s;
  }
  var ROTULOS_CONTROLES_EN = {
    "loc.on": "Resolve pano",
    "loc.source": "Source",
    "loc.cache": "Cache by panoId",
    "loc.ttl": "TTL",
    "loc.confirm": "Confirm pano",
    "loc.hud": "Pano HUD",
    "loc.decimals": "Decimals",
    "loc.country": "Country",
    "map.marker": "Marker",
    "map.line": "Guess line",
    "map.dist": "Distance",
    "map.zoom": "Zoom",
    "map.style": "Style",
    "auto.pin": "Mark guess",
    "auto.submit": "Send guess",
    "auto.only_move": "Move only",
    "auto.delay": "Delay",
    "auto.jitter": "Jitter",
    "human.on": "Humanizer",
    "human.perfil": "Profile",
    "human.offset": "Spatial offset",
    "human.mouse": "Bezier mouse",
    "human.actions": "Pan/zoom/drag",
    "human.max_daily": "Max matches/day",
    "human.range": "Score range",
    "human.range_min": "Range min",
    "human.range_max": "Range max",
    "human.janela_inicio": "Window start",
    "human.janela_fim": "Window end",
    "human.fadiga_apos": "Fatigue after",
    "human.max_derrotas": "Stop after losses",
    "human.pausa_min": "Break min",
    "human.pausa_max": "Break max",
    "human.pausa_longa_min": "Long break min",
    "human.pausa_longa_max": "Long break max",
    "human.pausa_longa_apos": "Long break every",
    "play.on": "Autoplay Quickplay",
    "play.mode": "Mode",
    "play.requeue": "Requeue after match",
    "play.max_hour": "Max matches/hour",
    "play.cooldown_s": "Cooldown",
    "play.max_loss": "Stop after losses",
    "play.legit": "Legit mode",
    "play.legit_mode": "Legit by",
    "play.legit_cada": "Cede every",
    "custom.on": "React in chat",
    "custom.mode": "Mode",
    "custom.chance": "Chance",
    "custom.cooldown_s": "Cooldown",
    "diag.frames": "Network frames",
    "diag.export": "Export log",
    "diag.sel": "Inspect selectors",
    "diag.version": "App version",
    "cfg.hotkey": "Menu hotkey",
    "cfg.kill": "Kill switch hotkey",
    "cfg.stealth": "Suppress exceptions",
    "cfg.streamer": "Streamer mode",
    "cfg.injecao": "Deep injection",
    "cfg.card": "Country card",
    "cfg.reset": "Reset preferences"
  };
  var DETALHES_CONTROLES_EN = {
    "auto.submit": "clicks GUESS automatically"
  };
  var TOOLTIPS_CONTROLES_EN = {
    "loc.on": "Automatically resolves the round panoId through the keyless route (F3 toggles).",
    "loc.source": "Resolution source: keyless-rpc is the only network source (GetMetadata without API key); manual and cache are local indicators.",
    "loc.cache": "Stores the resolved coordinate per panoId in the local cache and reuses it within the TTL.",
    "loc.ttl": "Cache time-to-live per panoId, in hours (1-168).",
    "loc.confirm": "Confirms the pano in the HUD when a coordinate is resolved.",
    "loc.hud": "Shows or hides the pano HUD in the top-left corner (F4).",
    "loc.decimals": "Decimal places shown in coordinates (4, 5 or 6).",
    "loc.country": "Shows the country and WHERE label (when available) in the HUD and summary.",
    "map.marker": "Draws the actual and guess markers on the minimap.",
    "map.line": "Connects actual and guess with a dashed line on the minimap.",
    "map.dist": "Shows the haversine distance between guess and actual location on the minimap.",
    "map.zoom": "Minimap zoom (1 = continent, 6 = city block).",
    "map.style": "Marker style: pin, circle or crosshair.",
    "auto.pin": "Places the guess on the map with the resolved coordinate as soon as the response arrives.",
    "auto.submit": "Send guess: automatically clicks GUESS after placing the guess (off = mark only).",
    "auto.only_move": "Only acts on Move rounds; off allows acting on No Move and NMPZ.",
    "auto.delay": "Base delay before placing the guess, in milliseconds (50-3000).",
    "auto.jitter": "Random variation added to the delay, in milliseconds (0-500).",
    "human.on": "Enables the Humanizer: human timing, spatial offset, Bezier mouse and pan/zoom.",
    "human.perfil": "Humanizer profile: auto picks from the round type; move/nomove/nmpz force the mode.",
    "human.offset": "Shifts the guess in meters (never 0 m) per profile, with a rare tail.",
    "human.mouse": "Moves the mouse on a Bezier curve with overshoot and micro-pauses.",
    "human.actions": "Performs pan/zoom/drag in Street View according to the round type.",
    "human.max_daily": "Maximum matches per day with the humanizer on (1-200).",
    "human.range": "Plausible score Range per round: off (profile offset), alto (4300-4800), medio (2800-4300), baixo (1000-2800) or custom; the target score becomes a distance on the map.",
    "human.range_min": "Minimum score for the custom Range (0-5000, step 50). Moving one slider clamps the other to keep min <= max and switches Range to custom.",
    "human.range_max": "Maximum score for the custom Range (0-5000, step 50). Moving one slider clamps the other to keep min <= max and switches Range to custom.",
    "human.janela_inicio": "Start of the allowed time window in UTC hours (0-24); with end <= start the window is off (24 h).",
    "human.janela_fim": "End of the allowed time window in UTC hours (0-24); outside it the session pauses.",
    "human.fadiga_apos": "After N matches in the day, breaks between matches grow up to 1.5x (0 disables).",
    "human.max_derrotas": "The session stops after N consecutive losses (1-10).",
    "human.pausa_min": "Minimum break between matches, in seconds (0-600).",
    "human.pausa_max": "Maximum break between matches, in seconds (0-600).",
    "human.pausa_longa_min": "Minimum long break every N matches, in seconds (0-1800).",
    "human.pausa_longa_max": "Maximum long break every N matches, in seconds (0-1800).",
    "human.pausa_longa_apos": "Every N matches the session adds a long break (1-50).",
    "play.on": "Turns on Autoplay Quickplay in the Core; the host must be started with --autoplay (-Auto) for the queue to run.",
    "play.mode": "Queue mode: solo (solo Quickplay), team (Team Duels 2v2), daily (free Daily Challenge, once a day) or competitive (ranked Duels, opt-in, 3 duels with PLAY NEXT DUEL).",
    "play.requeue": "After the result screen, waits for the cooldown and clicks Play again.",
    "play.max_hour": "Cap of matches finished in the last hour; when reached, stops with limite-hora.",
    "play.cooldown_s": "Wait in seconds after a new result screen before requeueing.",
    "play.max_loss": "Stops after N consecutive losses (0 disables).",
    "play.legit": "Legit mode (solo Quickplay only): cedes 1 match per cycle with wrong guesses (1500-4500 km from the target), keeping humanizer, mouse and GUESS normal. No effect in team mode.",
    "play.legit_mode": "How the legit cycle is counted: by wins (cede after N wins) or by matches (cede on the Nth match).",
    "play.legit_cada": "Legit cycle size: N wins or N matches until ceding one (1-20).",
    "custom.on": "Reacts in the match chat with emojis (CUSTOM tab); off by default, enabled by the Autoplay solo preset and -Auto.",
    "custom.mode": "How to pick the emoji: mirror (same emoji as the opponent), gg (always :gg:) or random among available slots.",
    "custom.chance": "Probability of reacting to each opponent message, in percent (0-100).",
    "custom.cooldown_s": "Minimum wait between chat reactions, in seconds (5-120).",
    "diag.frames": "Records network frames received in diagnostics (technical use).",
    "diag.export": "Downloads the history as JSONL (or copies it to the clipboard).",
    "diag.sel": "Lists buttons, canvas and data-testid from the page in diagnostics.",
    "diag.version": "Shows the 4 measured app versions and the app.asar sha256.",
    "cfg.hotkey": "Shortcut that opens and closes the panel (default RShift).",
    "cfg.kill": "Kill switch shortcut: removes the overlay and stops the Core (default F9).",
    "cfg.stealth": "Does not write Core logs to the console when on.",
    "cfg.streamer": "Streamer mode: hides HUD and panel and clears the screen for streaming (host uses --streamer).",
    "cfg.injecao": "Deep injection: host main-world hooks (WS/fetch/XHR/maps), Fetch.enable and WS send; when off keeps overlay, auto-pin and keyless resolution without hooks (host uses --no-injecao).",
    "cfg.card": "Country card in the HUD: shows tier, continent, plates, driving side, bollards and key clue for the resolved country; hidden in streamer mode.",
    "cfg.reset": "Restores all preferences to defaults and saves to localStorage."
  };
  var ROTULOS_OPCOES_EN = {
    "loc.source": { "keyless-rpc": "Keyless (automatic)", manual: "Manual", cache: "Cache only" },
    "map.style": { pin: "Pin", circle: "Circle", crosshair: "Crosshair" },
    "human.perfil": { auto: "Automatic", move: "Move", nomove: "No Move", nmpz: "NMPZ" },
    "human.range": { off: "Off", alto: "High (4300-4800)", medio: "Medium (2800-4300)", baixo: "Low (1000-2800)", custom: "Custom" },
    "play.mode": { solo: "Solo", team: "Team (2v2)", daily: "Daily", competitive: "Competitive" },
    "play.legit_mode": { vitorias: "Wins", partidas: "Matches" },
    "custom.mode": { espelhar: "Mirror opponent", gg: "GG", aleatorio: "Random" }
  };
  var CATALOGOS_OUTROS = {
    es: {
      rotulos: ROTULOS_CONTROLES_ES,
      detalhes: DETALHES_CONTROLES_ES,
      tooltips: TOOLTIPS_CONTROLES_ES,
      opcoes: ROTULOS_OPCOES_ES
    },
    fr: {
      rotulos: ROTULOS_CONTROLES_FR,
      detalhes: DETALHES_CONTROLES_FR,
      tooltips: TOOLTIPS_CONTROLES_FR,
      opcoes: ROTULOS_OPCOES_FR
    },
    de: {
      rotulos: ROTULOS_CONTROLES_DE,
      detalhes: DETALHES_CONTROLES_DE,
      tooltips: TOOLTIPS_CONTROLES_DE,
      opcoes: ROTULOS_OPCOES_DE
    }
  };
  function rotuloControleLang(id, lang, padraoPt) {
    if (lang === "pt") return padraoPt;
    if (lang === "en") return ROTULOS_CONTROLES_EN[id] ?? padraoPt;
    return CATALOGOS_OUTROS[lang].rotulos[id] ?? padraoPt;
  }
  function detalheControleLang(id, lang, padraoPt) {
    if (lang === "pt") return padraoPt;
    if (lang === "en") return DETALHES_CONTROLES_EN[id] ?? padraoPt;
    return CATALOGOS_OUTROS[lang].detalhes[id] ?? padraoPt;
  }
  function dicaControleLang(id, lang, padraoPt) {
    if (lang === "pt") return padraoPt;
    if (lang === "en") return TOOLTIPS_CONTROLES_EN[id] ?? padraoPt;
    return CATALOGOS_OUTROS[lang].tooltips[id] ?? padraoPt;
  }
  function rotuloOpcaoLang(id, valor, lang, padraoPt) {
    if (lang === "pt") return padraoPt;
    if (lang === "en") return ROTULOS_OPCOES_EN[id]?.[valor] ?? padraoPt;
    return CATALOGOS_OUTROS[lang].opcoes[id]?.[valor] ?? padraoPt;
  }
  function presetTextoLang(id, campo, lang, padraoPt) {
    if (lang === "pt") return padraoPt;
    if (campo === "rotulo") {
      if (id === "competitive") return t(lang, "preset.competitive.rotulo");
      return padraoPt;
    }
    const chave = `preset.${id}.${campo === "subtitulo" ? "subtitulo" : "descricao"}`;
    return chave in TEXTOS ? t(lang, chave) : padraoPt;
  }
  function notaLang(aba, lang, padraoPt) {
    if (lang === "pt") return padraoPt;
    const chave = `nota.${aba}`;
    return chave in TEXTOS ? t(lang, chave) : padraoPt;
  }
  function introLang(aba, lang, padrao) {
    if (lang === "pt") return padrao;
    const kt = `intro.${aba}.titulo`;
    const kd = `intro.${aba}.descricao`;
    if (!(kt in TEXTOS) || !(kd in TEXTOS)) return padrao;
    return { titulo: t(lang, kt), descricao: t(lang, kd) };
  }
  function rotuloAbaLang(aba, lang, padraoPt) {
    if (lang === "pt") return padraoPt;
    const chave = `tab.${aba}`;
    return chave in TEXTOS ? t(lang, chave) : padraoPt;
  }

  // src/core/pistas.ts
  var PISTAS_TEXTO_MAX = 2e3;
  var PAISES_BASE = [
    ["BR", "Brasil", -14.235, -51.925],
    ["AR", "Argentina", -38.416, -63.616],
    ["CL", "Chile", -35.675, -71.543],
    ["UY", "Uruguai", -32.522, -55.765],
    ["PY", "Paraguai", -23.442, -58.443],
    ["BO", "Bolivia", -16.29, -63.589],
    ["PE", "Peru", -9.19, -75.015],
    ["EC", "Equador", -1.831, -78.183],
    ["CO", "Colombia", 4.571, -74.297],
    ["VE", "Venezuela", 6.424, -66.59],
    ["GY", "Guiana", 4.86, -58.93],
    ["SR", "Suriname", 3.919, -56.027],
    ["MX", "Mexico", 23.635, -102.553],
    ["US", "Estados Unidos", 37.09, -95.712],
    ["CA", "Canada", 56.13, -106.347],
    ["GT", "Guatemala", 15.783, -90.23],
    ["CR", "Costa Rica", 9.748, -83.754],
    ["PA", "Panama", 8.538, -80.783],
    ["CU", "Cuba", 21.522, -77.781],
    ["DO", "Republica Dominicana", 18.736, -70.163],
    ["PR", "Porto Rico", 18.22, -66.59],
    ["JM", "Jamaica", 18.11, -77.3],
    ["HT", "Haiti", 18.97, -72.29],
    ["HN", "Honduras", 15.2, -86.24],
    ["NI", "Nicaragua", 12.87, -85.21],
    ["SV", "El Salvador", 13.79, -88.9],
    ["BZ", "Belize", 17.19, -88.5],
    ["GB", "Reino Unido", 55.38, -3.44],
    ["IE", "Irlanda", 53.41, -8.24],
    ["FR", "Franca", 46.228, 2.214],
    ["DE", "Alemanha", 51.166, 10.452],
    ["IT", "Italia", 41.87, 12.57],
    ["ES", "Espanha", 40.46, -3.75],
    ["PT", "Portugal", 39.4, -8.22],
    ["NL", "Paises Baixos", 52.13, 5.29],
    ["BE", "Belgica", 50.5, 4.47],
    ["LU", "Luxemburgo", 49.82, 6.13],
    ["CH", "Suica", 46.82, 8.23],
    ["AT", "Austria", 47.52, 14.55],
    ["PL", "Polonia", 51.92, 19.15],
    ["CZ", "Republica Tcheca", 49.82, 15.47],
    ["SK", "Eslovaquia", 48.67, 19.7],
    ["HU", "Hungria", 47.16, 19.5],
    ["RO", "Romenia", 45.94, 24.97],
    ["BG", "Bulgaria", 42.73, 25.49],
    ["GR", "Grecia", 39.07, 21.82],
    ["HR", "Croacia", 45.1, 15.2],
    ["SI", "Eslovenia", 46.15, 14.99],
    ["RS", "Servia", 44.02, 21.01],
    ["BA", "Bosnia", 43.92, 17.68],
    ["ME", "Montenegro", 42.71, 19.37],
    ["MK", "Macedonia do Norte", 41.61, 21.75],
    ["AL", "Albania", 41.15, 20.17],
    ["TR", "Turquia", 38.96, 35.24],
    ["RU", "Russia", 61.52, 105.32],
    ["UA", "Ucrania", 48.38, 31.17],
    ["BY", "Belarus", 53.71, 27.95],
    ["MD", "Moldavia", 47.41, 28.37],
    ["LT", "Lituania", 55.17, 23.88],
    ["LV", "Letonia", 56.88, 24.6],
    ["EE", "Estonia", 58.6, 25.01],
    ["FI", "Finlandia", 61.92, 25.75],
    ["SE", "Suecia", 60.13, 18.64],
    ["NO", "Noruega", 60.47, 8.47],
    ["DK", "Dinamarca", 56.26, 9.5],
    ["IS", "Islandia", 64.96, -19.02],
    ["GE", "Georgia", 42.32, 43.36],
    ["AM", "Armenia", 40.07, 45.04],
    ["AZ", "Azerbaijao", 40.14, 47.58],
    ["KZ", "Cazaquistao", 48.02, 66.92],
    ["UZ", "Uzbequistao", 41.38, 64.59],
    ["MN", "Mongolia", 46.86, 103.85],
    ["JP", "Japao", 36.2, 138.25],
    ["KR", "Coreia do Sul", 35.91, 127.77],
    ["CN", "China", 35.86, 104.2],
    ["TW", "Taiwan", 23.7, 120.96],
    ["HK", "Hong Kong", 22.32, 114.17],
    ["TH", "Tailandia", 15.87, 100.99],
    ["VN", "Vietna", 14.06, 108.28],
    ["LA", "Laos", 19.86, 102.5],
    ["KH", "Camboja", 12.57, 104.99],
    ["MM", "Mianmar", 21.91, 95.96],
    ["MY", "Malasia", 4.21, 101.98],
    ["SG", "Singapura", 1.35, 103.82],
    ["ID", "Indonesia", -0.79, 113.92],
    ["PH", "Filipinas", 12.88, 121.77],
    ["IN", "India", 20.59, 78.96],
    ["PK", "Paquistao", 30.38, 69.35],
    ["BD", "Bangladesh", 23.68, 90.36],
    ["LK", "Sri Lanka", 7.87, 80.77],
    ["NP", "Nepal", 28.39, 84.12],
    ["AU", "Australia", -25.27, 133.78],
    ["NZ", "Nova Zelandia", -40.9, 174.89],
    ["ZA", "Africa do Sul", -30.56, 22.94],
    ["EG", "Egito", 26.82, 30.8],
    ["MA", "Marrocos", 31.79, -7.09],
    ["DZ", "Argelia", 28.03, 1.66],
    ["TN", "Tunisia", 33.89, 9.54],
    ["NG", "Nigeria", 9.08, 8.68],
    ["KE", "Quenia", -0.02, 37.91],
    ["GH", "Gana", 7.95, -1.02],
    ["SN", "Senegal", 14.5, -14.45],
    ["ET", "Etiopia", 9.15, 40.49],
    ["TZ", "Tanzania", -6.37, 34.89],
    ["UG", "Uganda", 1.37, 32.29],
    ["IL", "Israel", 31.05, 34.85],
    ["JO", "Jordania", 30.59, 36.24],
    ["LB", "Libano", 33.85, 35.86],
    ["SA", "Arabia Saudita", 23.89, 45.08],
    ["AE", "Emirados Arabes Unidos", 23.42, 53.85],
    ["QA", "Catar", 25.35, 51.18],
    ["KW", "Kuwait", 29.31, 47.48],
    ["OM", "Oma", 21.51, 55.92],
    ["IQ", "Iraque", 33.22, 43.68],
    ["IR", "Ira", 32.43, 53.69],
    ["CY", "Chipre", 35.13, 33.43],
    ["MT", "Malta", 35.94, 14.38]
  ];
  var MAPA_PAISES = new Map(
    PAISES_BASE.map(([id, nome, lat, lng]) => [id, { id, nome, lat, lng }])
  );
  function normalizarPistas(texto3) {
    return texto3.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9+./@:_-]+/g, " ").replace(/\s+/g, " ").trim();
  }
  var IDIOMAS2 = [
    {
      idioma: "pt",
      palavras: [
        "rua",
        "avenida",
        "estrada",
        "rodovia",
        "praca",
        "travessa",
        "bairro",
        "municipio",
        "cidade",
        "saude",
        "farmacia",
        "padaria",
        "acougue",
        "mercado",
        "supermercado",
        "escola",
        "igreja",
        "posto",
        "hospital",
        "delegacia",
        "prefeitura",
        "correios",
        "entrada",
        "saida",
        "proibido",
        "estacionamento",
        "atencao",
        "cuidado",
        "perigo",
        "trabalho",
        "servico",
        "endereco",
        "telefone",
        "obrigado",
        "bom dia",
        "nao",
        "rua da",
        "rua dos",
        "avenida brasil",
        "praca da"
      ],
      paises: [["BR", 1], ["PT", 0.55]]
    },
    {
      idioma: "es",
      palavras: [
        "calle",
        "avenida",
        "carretera",
        "plaza",
        "barrio",
        "ciudad",
        "salud",
        "farmacia",
        "panaderia",
        "carniceria",
        "mercado",
        "supermercado",
        "escuela",
        "iglesia",
        "hospital",
        "policia",
        "municipalidad",
        "correo",
        "entrada",
        "salida",
        "prohibido",
        "estacionamiento",
        "atencion",
        "cuidado",
        "peligro",
        "trabajo",
        "servicio",
        "direccion",
        "telefono",
        "gracias",
        "buenos dias",
        "no",
        "calle de",
        "avenida de"
      ],
      paises: [["ES", 1], ["AR", 0.75], ["MX", 0.75], ["CO", 0.7], ["CL", 0.7], ["PE", 0.65], ["UY", 0.65], ["PY", 0.6], ["BO", 0.55], ["EC", 0.55], ["VE", 0.55], ["GT", 0.5], ["CR", 0.5], ["PA", 0.5], ["CU", 0.5], ["DO", 0.5], ["HN", 0.45], ["NI", 0.45], ["SV", 0.45]]
    },
    {
      idioma: "fr",
      palavras: [
        "rue",
        "avenue",
        "boulevard",
        "route",
        "place",
        "quartier",
        "ville",
        "sante",
        "pharmacie",
        "boulangerie",
        "boucherie",
        "marche",
        "supermarche",
        "ecole",
        "eglise",
        "hopital",
        "police",
        "mairie",
        "poste",
        "entree",
        "sortie",
        "interdit",
        "stationnement",
        "attention",
        "danger",
        "travail",
        "service",
        "adresse",
        "telephone",
        "merci",
        "bonjour",
        "fromagerie",
        "brasserie",
        "coiffeur",
        "tabac",
        "impasse",
        "chemin",
        "rond point"
      ],
      paises: [["FR", 1], ["BE", 0.4], ["CH", 0.35], ["CA", 0.3], ["LU", 0.25]]
    },
    {
      idioma: "de",
      palavras: [
        "strasse",
        "strassen",
        "platz",
        "weg",
        "gasse",
        "stadt",
        "dorf",
        "apotheke",
        "backerei",
        "metzgerei",
        "markt",
        "supermarkt",
        "schule",
        "kirche",
        "krankenhaus",
        "polizei",
        "rathaus",
        "post",
        "eingang",
        "ausgang",
        "verboten",
        "parken",
        "achtung",
        "gefahr",
        "arbeit",
        "dienst",
        "adresse",
        "telefon",
        "danke",
        "guten tag",
        "bahnhof",
        "hauptstrasse",
        "bahnstrasse",
        "gartenstrasse",
        "bergstrasse"
      ],
      paises: [["DE", 1], ["AT", 0.85], ["CH", 0.6]]
    },
    {
      idioma: "it",
      palavras: [
        "via",
        "viale",
        "piazza",
        "corso",
        "strada",
        "borgo",
        "citta",
        "farmacia",
        "panetteria",
        "macelleria",
        "mercato",
        "supermercato",
        "scuola",
        "chiesa",
        "ospedale",
        "polizia",
        "comune",
        "posta",
        "entrata",
        "uscita",
        "vietato",
        "parcheggio",
        "attenzione",
        "pericolo",
        "lavoro",
        "servizio",
        "indirizzo",
        "telefono",
        "grazie",
        "buongiorno",
        "trattoria",
        "gelateria",
        "tabaccheria"
      ],
      paises: [["IT", 1], ["CH", 0.35], ["MT", 0.15]]
    },
    {
      idioma: "nl",
      palavras: [
        "straat",
        "laan",
        "weg",
        "plein",
        "gracht",
        "stad",
        "dorp",
        "apotheek",
        "bakkerij",
        "slagerij",
        "markt",
        "supermarkt",
        "school",
        "kerk",
        "ziekenhuis",
        "politie",
        "gemeente",
        "postkantoor",
        "ingang",
        "uitgang",
        "verboden",
        "parkeren",
        "let op",
        "gevaar",
        "werk",
        "dienst",
        "adres",
        "telefoon",
        "bedankt",
        "goedemorgen"
      ],
      paises: [["NL", 1], ["BE", 0.7]]
    },
    {
      idioma: "pl",
      palavras: [
        "ulica",
        "aleja",
        "plac",
        "rynek",
        "miasto",
        "apteka",
        "piekarnia",
        "sklep",
        "szkola",
        "kosciol",
        "szpital",
        "policja",
        "poczta",
        "wejscie",
        "wyjscie",
        "zakaz",
        "parking",
        "uwaga",
        "niebezpieczenstwo",
        "praca",
        "usluga",
        "adres",
        "telefon",
        "dziekuje",
        "dzien dobry"
      ],
      paises: [["PL", 1]]
    },
    {
      idioma: "cs",
      palavras: [
        "ulice",
        "namesti",
        "trida",
        "mesto",
        "lekarna",
        "pekarna",
        "obchod",
        "skola",
        "kostel",
        "nemocnice",
        "policie",
        "posta",
        "vstup",
        "vychod",
        "zakaz",
        "parkovani",
        "pozor",
        "nebezpeci",
        "prace",
        "sluzba",
        "adresa",
        "telefon",
        "dekuji",
        "dobry den"
      ],
      paises: [["CZ", 1], ["SK", 0.6]]
    },
    {
      idioma: "sk",
      palavras: [
        "ulica",
        "namestie",
        "trieda",
        "mesto",
        "lekaren",
        "pekaren",
        "obchod",
        "skola",
        "kostol",
        "nemocnica",
        "policia",
        "posta",
        "vstup",
        "vychod",
        "zakaz",
        "parkovanie",
        "pozor",
        "nebezpecenstvo",
        "praca",
        "sluzba",
        "adresa",
        "telefon",
        "dakujem",
        "dobry den"
      ],
      paises: [["SK", 1], ["CZ", 0.6]]
    },
    {
      idioma: "hu",
      palavras: [
        "utca",
        "ut",
        "ter",
        "korut",
        "varos",
        "gyogyszertar",
        "pekarie",
        "bolt",
        "piac",
        "iskola",
        "templom",
        "korhaz",
        "rendorseg",
        "posta",
        "bejarat",
        "kijarat",
        "tilos",
        "parkolo",
        "figyelem",
        "veszely",
        "munka",
        "szolgaltatas",
        "cim",
        "telefon",
        "koszonom",
        "jo napot"
      ],
      paises: [["HU", 1]]
    },
    {
      idioma: "ro",
      palavras: [
        "strada",
        "bulevardul",
        "piata",
        "oras",
        "farmacie",
        "brutarie",
        "piata",
        "supermarket",
        "scoala",
        "biserica",
        "spital",
        "politie",
        "primarie",
        "posta",
        "intrare",
        "iesire",
        "interzis",
        "parcare",
        "atentie",
        "pericol",
        "munca",
        "serviciu",
        "adresa",
        "telefon",
        "multumesc",
        "buna ziua"
      ],
      paises: [["RO", 1], ["MD", 0.6]]
    },
    {
      idioma: "tr",
      palavras: [
        "sokak",
        "cadde",
        "cadde",
        "bulvar",
        "meydan",
        "sehir",
        "eczane",
        "firin",
        "market",
        "okul",
        "cami",
        "hastane",
        "polis",
        "belediye",
        "postane",
        "giris",
        "cikis",
        "yasak",
        "park",
        "dikkat",
        "tehlike",
        "is",
        "hizmet",
        "adres",
        "telefon",
        "tesekkurler",
        "merhaba",
        "mahalle"
      ],
      paises: [["TR", 1], ["CY", 0.2]]
    },
    {
      idioma: "sv",
      palavras: [
        "gata",
        "vagen",
        "torg",
        "stad",
        "apotek",
        "bageri",
        "marknad",
        "skola",
        "kyrka",
        "sjukhus",
        "polis",
        "kommun",
        "post",
        "ingang",
        "utgang",
        "forbjudet",
        "parkering",
        "varning",
        "fara",
        "arbete",
        "tjanst",
        "adress",
        "telefon",
        "tack",
        "god dag"
      ],
      paises: [["SE", 1], ["FI", 0.3]]
    },
    {
      idioma: "no",
      palavras: [
        "gate",
        "veien",
        "plass",
        "by",
        "apotek",
        "bakeri",
        "marked",
        "skole",
        "kirke",
        "sykehus",
        "politi",
        "kommune",
        "post",
        "inngang",
        "utgang",
        "forbudt",
        "parkering",
        "advarsel",
        "fare",
        "arbeid",
        "tjeneste",
        "adresse",
        "telefon",
        "takk",
        "god dag"
      ],
      paises: [["NO", 1]]
    },
    {
      idioma: "da",
      palavras: [
        "gade",
        "vej",
        "plads",
        "by",
        "apotek",
        "bageri",
        "marked",
        "skole",
        "kirke",
        "hospital",
        "politi",
        "kommune",
        "post",
        "indgang",
        "udgang",
        "forbudt",
        "parkering",
        "advarsel",
        "fare",
        "arbejde",
        "tjeneste",
        "adresse",
        "telefon",
        "tak",
        "god dag"
      ],
      paises: [["DK", 1]]
    },
    {
      idioma: "fi",
      palavras: [
        "katu",
        "tie",
        "tori",
        "kaupunki",
        "apteekki",
        "leipomo",
        "kauppa",
        "koulu",
        "kirkko",
        "sairaala",
        "poliisi",
        "kunta",
        "posti",
        "sisaan",
        "ulos",
        "kielletty",
        "pysakointi",
        "varoitus",
        "vaara",
        "tyo",
        "palvelu",
        "osoite",
        "puhelin",
        "kiitos",
        "hyvaa paivaa"
      ],
      paises: [["FI", 1]]
    },
    {
      idioma: "id",
      palavras: [
        "jalan",
        "gang",
        "lapangan",
        "kota",
        "apotek",
        "toko",
        "pasar",
        "sekolah",
        "gereja",
        "masjid",
        "rumah sakit",
        "polisi",
        "kantor",
        "kantor pos",
        "masuk",
        "keluar",
        "dilarang",
        "parkir",
        "hati hati",
        "bahaya",
        "kerja",
        "layanan",
        "alamat",
        "telepon",
        "terima kasih",
        "selamat pagi"
      ],
      paises: [["ID", 1], ["MY", 0.35]]
    },
    {
      idioma: "vi",
      palavras: [
        "duong",
        "pho",
        "quang truong",
        "thanh pho",
        "nha thuoc",
        "cho",
        "truong hoc",
        "chua",
        "benh vien",
        "cong an",
        "buu dien",
        "loi vao",
        "loi ra",
        "cam",
        "dau xe",
        "chu y",
        "nguy hiem",
        "cong viec",
        "dich vu",
        "dia chi",
        "dien thoai",
        "cam on",
        "xin chao"
      ],
      paises: [["VN", 1]]
    },
    {
      idioma: "en",
      palavras: [
        "street",
        "road",
        "avenue",
        "lane",
        "highway",
        "square",
        "city",
        "pharmacy",
        "bakery",
        "market",
        "supermarket",
        "school",
        "church",
        "hospital",
        "police",
        "town hall",
        "post office",
        "entrance",
        "exit",
        "no entry",
        "parking",
        "warning",
        "danger",
        "work",
        "service",
        "address",
        "phone",
        "thank you",
        "hello"
      ],
      paises: [["GB", 0.6], ["US", 0.55], ["AU", 0.5], ["CA", 0.45], ["NZ", 0.4], ["IE", 0.35], ["ZA", 0.3]]
    }
  ];
  var TLD_PAIS = {
    br: "BR",
    ar: "AR",
    cl: "CL",
    uy: "UY",
    py: "PY",
    bo: "BO",
    pe: "PE",
    ec: "EC",
    co: "CO",
    ve: "VE",
    mx: "MX",
    us: "US",
    ca: "CA",
    gt: "GT",
    cr: "CR",
    pa: "PA",
    cu: "CU",
    do: "DO",
    pr: "PR",
    uk: "GB",
    gb: "GB",
    ie: "IE",
    fr: "FR",
    de: "DE",
    it: "IT",
    es: "ES",
    pt: "PT",
    nl: "NL",
    be: "BE",
    lu: "LU",
    ch: "CH",
    at: "AT",
    pl: "PL",
    cz: "CZ",
    sk: "SK",
    hu: "HU",
    ro: "RO",
    bg: "BG",
    gr: "GR",
    hr: "HR",
    si: "SI",
    rs: "RS",
    ba: "BA",
    me: "ME",
    mk: "MK",
    al: "AL",
    tr: "TR",
    ru: "RU",
    ua: "UA",
    by: "BY",
    md: "MD",
    lt: "LT",
    lv: "LV",
    ee: "EE",
    fi: "FI",
    se: "SE",
    no: "NO",
    dk: "DK",
    is: "IS",
    ge: "GE",
    am: "AM",
    az: "AZ",
    kz: "KZ",
    uz: "UZ",
    mn: "MN",
    jp: "JP",
    kr: "KR",
    cn: "CN",
    tw: "TW",
    hk: "HK",
    th: "TH",
    vn: "VN",
    la: "LA",
    kh: "KH",
    mm: "MM",
    my: "MY",
    sg: "SG",
    id: "ID",
    ph: "PH",
    in: "IN",
    pk: "PK",
    bd: "BD",
    lk: "LK",
    np: "NP",
    au: "AU",
    nz: "NZ",
    za: "ZA",
    eg: "EG",
    ma: "MA",
    dz: "DZ",
    tn: "TN",
    ng: "NG",
    ke: "KE",
    gh: "GH",
    sn: "SN",
    et: "ET",
    tz: "TZ",
    ug: "UG",
    il: "IL",
    jo: "JO",
    lb: "LB",
    sa: "SA",
    ae: "AE",
    qa: "QA",
    kw: "KW",
    om: "OM",
    iq: "IQ",
    ir: "IR",
    cy: "CY",
    mt: "MT"
  };
  var TELEFONE_PAIS = {
    "55": "BR",
    "54": "AR",
    "56": "CL",
    "598": "UY",
    "595": "PY",
    "591": "BO",
    "51": "PE",
    "593": "EC",
    "57": "CO",
    "58": "VE",
    "592": "GY",
    "597": "SR",
    "52": "MX",
    "1": "US",
    "353": "IE",
    "44": "GB",
    "33": "FR",
    "49": "DE",
    "39": "IT",
    "34": "ES",
    "351": "PT",
    "31": "NL",
    "32": "BE",
    "352": "LU",
    "41": "CH",
    "43": "AT",
    "48": "PL",
    "420": "CZ",
    "421": "SK",
    "36": "HU",
    "40": "RO",
    "359": "BG",
    "30": "GR",
    "385": "HR",
    "386": "SI",
    "381": "RS",
    "387": "BA",
    "382": "ME",
    "389": "MK",
    "355": "AL",
    "90": "TR",
    "7": "RU",
    "380": "UA",
    "375": "BY",
    "373": "MD",
    "370": "LT",
    "371": "LV",
    "372": "EE",
    "358": "FI",
    "46": "SE",
    "47": "NO",
    "45": "DK",
    "354": "IS",
    "995": "GE",
    "374": "AM",
    "994": "AZ",
    "998": "UZ",
    "976": "MN",
    "81": "JP",
    "82": "KR",
    "86": "CN",
    "886": "TW",
    "852": "HK",
    "66": "TH",
    "84": "VN",
    "856": "LA",
    "855": "KH",
    "95": "MM",
    "60": "MY",
    "65": "SG",
    "62": "ID",
    "63": "PH",
    "91": "IN",
    "92": "PK",
    "880": "BD",
    "94": "LK",
    "977": "NP",
    "61": "AU",
    "64": "NZ",
    "27": "ZA",
    "20": "EG",
    "212": "MA",
    "213": "DZ",
    "216": "TN",
    "234": "NG",
    "254": "KE",
    "233": "GH",
    "221": "SN",
    "251": "ET",
    "255": "TZ",
    "256": "UG",
    "972": "IL",
    "962": "JO",
    "961": "LB",
    "966": "SA",
    "971": "AE",
    "974": "QA",
    "965": "KW",
    "968": "OM",
    "964": "IQ",
    "98": "IR",
    "357": "CY",
    "356": "MT"
  };
  var CODIGOS_TELEFONE = Object.keys(TELEFONE_PAIS).sort((a, b2) => b2.length - a.length);
  var MOEDA_PAIS = [
    [/r\$\s*\d/i, "BR", "R$"],
    [/\bbrl\b/i, "BR", "BRL"],
    [/[₽]|\brub\b/i, "RU", "\u20BD/RUB"],
    [/₴|\buah\b/i, "UA", "\u20B4/UAH"],
    [/₺|\btry\b/i, "TR", "\u20BA/TRY"],
    [/₹|\binr\b/i, "IN", "\u20B9/INR"],
    [/₩|\bkrw\b/i, "KR", "\u20A9/KRW"],
    [/\b(?:zl|pln)\b/i, "PL", "z\u0142/PLN"],
    [/kč|\bczk\b/i, "CZ", "K\u010D/CZK"],
    [/\bchf\b/i, "CH", "CHF"],
    [/\b(?:ars|clp|cop|pen|uyu|gs)\b/i, "AR", "ARS"]
  ];
  var PLACAS = [
    // Mercosul Brasil: ABC1D23
    { re: /\b[A-Z]{3}[0-9][A-Z][0-9]{2}\b/, pais: "BR", rotulo: "placa Mercosul BR", peso: 2.2 },
    // Brasil antigo: ABC1234
    { re: /\b[A-Z]{3}[ -]?[0-9]{4}\b/, pais: "BR", rotulo: "placa antiga BR", peso: 0.8 },
    // Franca: AB-123-CD
    { re: /\b[A-Z]{2}-[0-9]{3}-[A-Z]{2}\b/, pais: "FR", rotulo: "placa FR", peso: 2 },
    // Italia: AB 123 CD
    { re: /\b[A-Z]{2} [0-9]{3} [A-Z]{2}\b/, pais: "IT", rotulo: "placa IT", peso: 1.8 },
    // Reino Unido: AB12 CDE
    { re: /\b[A-Z]{2}[0-9]{2} [A-Z]{3}\b/, pais: "GB", rotulo: "placa GB", peso: 1.8 }
  ];
  var LUGARES = [
    ["brasil", "BR", 3.5],
    ["brazil", "BR", 3.5],
    ["rio de janeiro", "BR", 2.8],
    ["sao paulo", "BR", 2.8],
    ["brasilia", "BR", 2.8],
    ["belo horizonte", "BR", 2.4],
    ["curitiba", "BR", 2.4],
    ["salvador", "BR", 2],
    ["recife", "BR", 2],
    ["fortaleza", "BR", 2],
    ["manaus", "BR", 2.4],
    ["porto alegre", "BR", 2.4],
    ["florianopolis", "BR", 2.2],
    ["campinas", "BR", 2],
    ["goiania", "BR", 2],
    ["belem", "BR", 2],
    ["argentina", "AR", 3.5],
    ["buenos aires", "AR", 2.8],
    ["cordoba", "AR", 1.8],
    ["rosario", "AR", 1.8],
    ["mendoza", "AR", 2],
    ["bariloche", "AR", 2.2],
    ["chile", "CL", 3.5],
    ["santiago", "CL", 2.2],
    ["valparaiso", "CL", 2.2],
    ["concepcion", "CL", 1.8],
    ["uruguai", "UY", 3.5],
    ["uruguay", "UY", 3.5],
    ["montevideu", "UY", 2.8],
    ["montevideo", "UY", 2.8],
    ["paraguai", "PY", 3.5],
    ["paraguay", "PY", 3.5],
    ["assuncao", "PY", 2.6],
    ["asuncion", "PY", 2.6],
    ["bolivia", "BO", 3.5],
    ["la paz", "BO", 2.4],
    ["sucre", "BO", 2.2],
    ["santa cruz", "BO", 1.6],
    ["peru", "PE", 3.5],
    ["lima", "PE", 2],
    ["cusco", "PE", 2.6],
    ["arequipa", "PE", 2],
    ["equador", "EC", 3.5],
    ["ecuador", "EC", 3.5],
    ["quito", "EC", 2.8],
    ["guayaquil", "EC", 2.2],
    ["colombia", "CO", 3.5],
    ["bogota", "CO", 2.8],
    ["medellin", "CO", 2.6],
    ["cali", "CO", 2],
    ["venezuela", "VE", 3.5],
    ["caracas", "VE", 2.6],
    ["mexico", "MX", 3.2],
    ["cidade do mexico", "MX", 2.6],
    ["guadalajara", "MX", 2.2],
    ["monterrey", "MX", 2.2],
    ["canada", "CA", 3.2],
    ["toronto", "CA", 2.4],
    ["vancouver", "CA", 2.4],
    ["montreal", "CA", 2.4],
    ["estados unidos", "US", 3.2],
    ["united states", "US", 3.2],
    ["new york", "US", 2.4],
    ["los angeles", "US", 2.2],
    ["chicago", "US", 2],
    ["miami", "US", 2],
    ["seattle", "US", 2],
    ["houston", "US", 1.8],
    ["portugal", "PT", 3.5],
    ["lisboa", "PT", 2.8],
    ["lisbon", "PT", 2.8],
    ["porto", "PT", 2],
    ["algarve", "PT", 2.2],
    ["espanha", "ES", 3.5],
    ["spain", "ES", 3.5],
    ["madrid", "ES", 2.4],
    ["barcelona", "ES", 2.4],
    ["sevilla", "ES", 2.2],
    ["valencia", "ES", 1.8],
    ["bilbao", "ES", 2],
    ["malaga", "ES", 2],
    ["franca", "FR", 3.5],
    ["france", "FR", 3.5],
    ["paris", "FR", 2.6],
    ["lyon", "FR", 2.2],
    ["marseille", "FR", 2.2],
    ["toulouse", "FR", 2],
    ["nice", "FR", 1.6],
    ["bordeaux", "FR", 2],
    ["lille", "FR", 1.8],
    ["alemanha", "DE", 3.5],
    ["germany", "DE", 3.5],
    ["berlin", "DE", 2.4],
    ["munich", "DE", 2.2],
    ["munchen", "DE", 2.2],
    ["hamburg", "DE", 2.2],
    ["frankfurt", "DE", 2],
    ["koln", "DE", 2],
    ["cologne", "DE", 2],
    ["stuttgart", "DE", 2],
    ["italia", "IT", 3.5],
    ["italy", "IT", 3.5],
    ["roma", "IT", 2.2],
    ["rome", "IT", 2.2],
    ["milao", "IT", 2.2],
    ["milano", "IT", 2.2],
    ["milan", "IT", 2.2],
    ["napoli", "IT", 2],
    ["naples", "IT", 2],
    ["venezia", "IT", 2.2],
    ["venice", "IT", 2.2],
    ["firenze", "IT", 2.2],
    ["florence", "IT", 2.2],
    ["torino", "IT", 2],
    ["holanda", "NL", 3.5],
    ["netherlands", "NL", 3.5],
    ["paises baixos", "NL", 3.2],
    ["amsterda", "NL", 2.6],
    ["amsterdam", "NL", 2.6],
    ["rotterdam", "NL", 2.2],
    ["utrecht", "NL", 2],
    ["belgica", "BE", 3.5],
    ["belgium", "BE", 3.5],
    ["bruxelas", "BE", 2.6],
    ["brussels", "BE", 2.6],
    ["antuerpia", "BE", 2.2],
    ["antwerpen", "BE", 2.2],
    ["gent", "BE", 1.8],
    ["suica", "CH", 3.5],
    ["switzerland", "CH", 3.5],
    ["zurique", "CH", 2.4],
    ["zurich", "CH", 2.4],
    ["genebra", "CH", 2.4],
    ["geneva", "CH", 2.4],
    ["basileia", "CH", 2.2],
    ["basel", "CH", 2.2],
    ["berna", "CH", 2],
    ["austria", "AT", 3.5],
    ["viena", "AT", 2.4],
    ["vienna", "AT", 2.4],
    ["salzburg", "AT", 2.2],
    ["innsbruck", "AT", 2.2],
    ["polonia", "PL", 3.5],
    ["poland", "PL", 3.5],
    ["varsovia", "PL", 2.4],
    ["warsaw", "PL", 2.4],
    ["warszawa", "PL", 2.4],
    ["cracovia", "PL", 2.4],
    ["krakow", "PL", 2.4],
    ["republica tcheca", "CZ", 3.5],
    ["czechia", "CZ", 3.5],
    ["tchequia", "CZ", 3.2],
    ["praga", "CZ", 2.4],
    ["prague", "CZ", 2.4],
    ["praha", "CZ", 2.4],
    ["eslovaquia", "SK", 3.5],
    ["slovakia", "SK", 3.5],
    ["bratislava", "SK", 2.6],
    ["hungria", "HU", 3.5],
    ["hungary", "HU", 3.5],
    ["budapeste", "HU", 2.6],
    ["budapest", "HU", 2.6],
    ["romenia", "RO", 3.5],
    ["romania", "RO", 3.5],
    ["bucareste", "RO", 2.6],
    ["bucharest", "RO", 2.6],
    ["bulgaria", "BG", 3.5],
    ["sofia", "BG", 2],
    ["grecia", "GR", 3.5],
    ["greece", "GR", 3.5],
    ["atenas", "GR", 2.4],
    ["athens", "GR", 2.4],
    ["croacia", "HR", 3.5],
    ["croatia", "HR", 3.5],
    ["zagreb", "HR", 2.4],
    ["split", "HR", 1.8],
    ["dubrovnik", "HR", 2.2],
    ["eslovenia", "SI", 3.5],
    ["slovenia", "SI", 3.5],
    ["liubliana", "SI", 2.4],
    ["ljubljana", "SI", 2.4],
    ["servia", "RS", 3.5],
    ["serbia", "RS", 3.5],
    ["belgrado", "RS", 2.4],
    ["belgrade", "RS", 2.4],
    ["turquia", "TR", 3.5],
    ["turkey", "TR", 3.5],
    ["turkiye", "TR", 3.5],
    ["istambul", "TR", 2.4],
    ["istanbul", "TR", 2.4],
    ["ancara", "TR", 2.4],
    ["ankara", "TR", 2.4],
    ["russia", "RU", 3.5],
    ["moscou", "RU", 2.4],
    ["moscow", "RU", 2.4],
    ["moscovo", "RU", 2.4],
    ["sao petersburgo", "RU", 2.4],
    ["ucrania", "UA", 3.5],
    ["ukraine", "UA", 3.5],
    ["kyiv", "UA", 2.4],
    ["kiev", "UA", 2.4],
    ["lviv", "UA", 2.2],
    ["belarus", "BY", 3.5],
    ["minsk", "BY", 2.4],
    ["moldavia", "MD", 3.5],
    ["moldova", "MD", 3.5],
    ["lituania", "LT", 3.5],
    ["lithuania", "LT", 3.5],
    ["vilnius", "LT", 2.4],
    ["letonia", "LV", 3.5],
    ["latvia", "LV", 3.5],
    ["riga", "LV", 2.2],
    ["estonia", "EE", 3.5],
    ["tallinn", "EE", 2.2],
    ["finlandia", "FI", 3.5],
    ["finland", "FI", 3.5],
    ["helsinque", "FI", 2.4],
    ["helsinki", "FI", 2.4],
    ["suecia", "SE", 3.5],
    ["sweden", "SE", 3.5],
    ["estocolmo", "SE", 2.4],
    ["stockholm", "SE", 2.4],
    ["gotemburgo", "SE", 2],
    ["gothenburg", "SE", 2],
    ["noruega", "NO", 3.5],
    ["norway", "NO", 3.5],
    ["oslo", "NO", 2.2],
    ["bergen", "NO", 2.2],
    ["dinamarca", "DK", 3.5],
    ["denmark", "DK", 3.5],
    ["copenhague", "DK", 2.4],
    ["copenhagen", "DK", 2.4],
    ["islandia", "IS", 3.5],
    ["iceland", "IS", 3.5],
    ["reykjavik", "IS", 2.4],
    ["japao", "JP", 3.5],
    ["japan", "JP", 3.5],
    ["toquio", "JP", 2.4],
    ["tokyo", "JP", 2.4],
    ["osaka", "JP", 2.2],
    ["kyoto", "JP", 2.2],
    ["coreia do sul", "KR", 3.5],
    ["south korea", "KR", 3.5],
    ["seul", "KR", 2.4],
    ["seoul", "KR", 2.4],
    ["busan", "KR", 2],
    ["china", "CN", 3],
    ["pequim", "CN", 2.2],
    ["beijing", "CN", 2.2],
    ["xangai", "CN", 2.2],
    ["shanghai", "CN", 2.2],
    ["taiwan", "TW", 3.5],
    ["taipei", "TW", 2.2],
    ["hong kong", "HK", 3.2],
    ["tailandia", "TH", 3.5],
    ["thailand", "TH", 3.5],
    ["bangkok", "TH", 2.4],
    ["vietna", "VN", 3.5],
    ["vietnam", "VN", 3.5],
    ["hanoi", "VN", 2.2],
    ["indonesia", "ID", 3.5],
    ["jacarta", "ID", 2.4],
    ["jakarta", "ID", 2.4],
    ["bali", "ID", 2.4],
    ["malasia", "MY", 3.5],
    ["malaysia", "MY", 3.5],
    ["kuala lumpur", "MY", 2.4],
    ["singapura", "SG", 3.5],
    ["singapore", "SG", 3.5],
    ["filipinas", "PH", 3.5],
    ["philippines", "PH", 3.5],
    ["manila", "PH", 2.2],
    ["india", "IN", 3.2],
    ["mumbai", "IN", 2.2],
    ["nova deli", "IN", 2.4],
    ["new delhi", "IN", 2.4],
    ["bangalore", "IN", 2.2],
    ["paquistao", "PK", 3.5],
    ["pakistan", "PK", 3.5],
    ["bangladesh", "BD", 3.5],
    ["nepal", "NP", 3.5],
    ["sri lanka", "LK", 3.5],
    ["australia", "AU", 3.5],
    ["sydney", "AU", 2.4],
    ["melbourne", "AU", 2.4],
    ["brisbane", "AU", 2.2],
    ["perth", "AU", 2],
    ["nova zelandia", "NZ", 3.5],
    ["new zealand", "NZ", 3.5],
    ["auckland", "NZ", 2.4],
    ["wellington", "NZ", 2.2],
    ["africa do sul", "ZA", 3.5],
    ["south africa", "ZA", 3.5],
    ["cidade do cabo", "ZA", 2.4],
    ["cape town", "ZA", 2.4],
    ["joanesburgo", "ZA", 2.2],
    ["johannesburg", "ZA", 2.2],
    ["egito", "EG", 3.5],
    ["egypt", "EG", 3.5],
    ["cairo", "EG", 2.4],
    ["marrocos", "MA", 3.5],
    ["morocco", "MA", 3.5],
    ["marrakech", "MA", 2.2],
    ["casablanca", "MA", 2.2],
    ["tunisia", "TN", 3.5],
    ["tunis", "TN", 2],
    ["nigeria", "NG", 3.5],
    ["lagos", "NG", 2],
    ["quenia", "KE", 3.5],
    ["kenya", "KE", 3.5],
    ["nairobi", "KE", 2.2],
    ["israel", "IL", 3.5],
    ["jerusalem", "IL", 2.2],
    ["tel aviv", "IL", 2.4],
    ["jordania", "JO", 3.5],
    ["jordan", "JO", 3.5],
    ["libano", "LB", 3.5],
    ["lebanon", "LB", 3.5],
    ["arabia saudita", "SA", 3.5],
    ["saudi arabia", "SA", 3.5],
    ["emirados arabes", "AE", 3.5],
    ["dubai", "AE", 2.4],
    ["abu dhabi", "AE", 2.4],
    ["catar", "QA", 3],
    ["kuwait", "KW", 3.2],
    ["iraque", "IQ", 3.5],
    ["iraq", "IQ", 3.5],
    ["ira", "IR", 2.8],
    ["georgia", "GE", 2.4],
    ["armenia", "AM", 3.5],
    ["azerbaijao", "AZ", 3.5],
    ["cazaquistao", "KZ", 3.5],
    ["kazakhstan", "KZ", 3.5],
    ["uzbequistao", "UZ", 3.5],
    ["mongolia", "MN", 3.5],
    ["chipre", "CY", 3.2],
    ["malta", "MT", 3.2]
  ];
  var SCRIPT_PAISES = [
    {
      nome: "cirilico",
      re: /[\u0400-\u04FF]/g,
      minimo: 4,
      paises: [["RU", 0.55], ["UA", 0.35], ["BY", 0.25], ["BG", 0.25], ["RS", 0.25], ["KZ", 0.25], ["MK", 0.2], ["MN", 0.2]]
    },
    {
      nome: "japones",
      re: /[\u3040-\u30FF\u4E00-\u9FFF]/g,
      minimo: 2,
      paises: [["JP", 1]]
    },
    {
      nome: "coreano",
      re: /[\uAC00-\uD7AF\u1100-\u11FF]/g,
      minimo: 2,
      paises: [["KR", 1]]
    },
    { nome: "tailandes", re: /[\u0E00-\u0E7F]/g, minimo: 3, paises: [["TH", 1]] },
    { nome: "grego", re: /[\u0370-\u03FF]/g, minimo: 3, paises: [["GR", 0.85], ["CY", 0.35]] },
    { nome: "hebraico", re: /[\u0590-\u05FF]/g, minimo: 3, paises: [["IL", 1]] },
    {
      nome: "arabe",
      re: /[\u0600-\u06FF]/g,
      minimo: 3,
      paises: [["SA", 0.4], ["AE", 0.35], ["EG", 0.35], ["JO", 0.3], ["MA", 0.3], ["DZ", 0.3], ["TN", 0.3], ["IQ", 0.3], ["LB", 0.25]]
    },
    { nome: "devanagari", re: /[\u0900-\u097F]/g, minimo: 3, paises: [["IN", 0.7], ["NP", 0.45]] },
    { nome: "georgiano", re: /[\u10A0-\u10FF]/g, minimo: 2, paises: [["GE", 1]] },
    { nome: "armeno", re: /[\u0530-\u058F]/g, minimo: 2, paises: [["AM", 1]] },
    { nome: "bengali", re: /[\u0980-\u09FF]/g, minimo: 3, paises: [["BD", 0.8], ["IN", 0.35]] }
  ];
  function contemPalavra(textoNorm, palavra) {
    if (palavra.includes(" ")) return textoNorm.includes(palavra);
    const alvo = palavra.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const i = textoNorm.indexOf(alvo);
    if (i < 0) return false;
    const antes = i === 0 ? "" : textoNorm[i - 1] ?? "";
    const depois = textoNorm[i + alvo.length] ?? "";
    const alfa = (c) => c !== "" && /[a-z0-9]/.test(c);
    return !alfa(antes) && !alfa(depois);
  }
  function normalizarLugar(s) {
    return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }
  var LUGARES_NORM = LUGARES.map(([n, p, w]) => [
    normalizarLugar(n),
    p,
    w
  ]);
  function sanitizarTextoPistas(texto3) {
    if (typeof texto3 !== "string") return "";
    return texto3.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, " ").replace(/[\uE000-\uF8FF]/g, " ").replace(/[\u{F0000}-\u{FFFFD}]/gu, " ").replace(/\s+/g, " ").trim().slice(0, PISTAS_TEXTO_MAX);
  }
  function analisarPistas(entrada) {
    const texto3 = sanitizarTextoPistas(entrada);
    const vazio = {
      texto: texto3,
      candidatos: [],
      idiomas: [],
      tlds: [],
      telefones: [],
      placas: [],
      evidencias: [],
      lat: null,
      lng: null
    };
    if (texto3.length < 2) return vazio;
    const norm = normalizarPistas(texto3);
    const acumulado = /* @__PURE__ */ new Map();
    const evidencias = [];
    const somar = (pais, peso, tipo, motivo, trecho) => {
      if (!MAPA_PAISES.has(pais) || !(peso > 0)) return;
      let acc = acumulado.get(pais);
      if (!acc) {
        acc = { peso: 0, motivos: /* @__PURE__ */ new Set() };
        acumulado.set(pais, acc);
      }
      acc.peso += peso;
      acc.motivos.add(motivo);
      if (evidencias.length < 60) evidencias.push({ tipo, pais, peso: Math.round(peso * 100) / 100, motivo, trecho });
    };
    const idiomas = [];
    for (const lex of IDIOMAS2) {
      const achadas = [];
      for (const p of lex.palavras) {
        if (achadas.includes(p)) continue;
        if (contemPalavra(norm, p)) achadas.push(p);
      }
      if (achadas.length === 0) continue;
      const pontos = Math.round((0.7 + 0.45 * (achadas.length - 1)) * 10) / 10;
      const fator = Math.min(2.6, pontos);
      idiomas.push({ idioma: lex.idioma, pontos: Math.round(fator * 10) / 10 });
      for (const [pais, rel] of lex.paises) {
        somar(pais, fator * rel, "idioma", `idioma ${lex.idioma}: ${achadas.slice(0, 3).join(", ")}`, achadas[0] ?? "");
      }
    }
    idiomas.sort((a, b2) => b2.pontos - a.pontos);
    for (const sp of SCRIPT_PAISES) {
      const chars = texto3.match(sp.re);
      if (chars === null || chars.length < sp.minimo) continue;
      const fator = Math.min(1.8, 0.55 + 0.06 * chars.length);
      for (const [pais, rel] of sp.paises) {
        somar(pais, fator * rel, "script", `escrita ${sp.nome} (${chars.length} caracteres)`, sp.nome);
      }
    }
    const tlds = [];
    const reTld = /\b(?:www\.)?[a-z0-9][a-z0-9-]{0,30}\.([a-z]{2})\b/g;
    let mt;
    while ((mt = reTld.exec(norm)) !== null) {
      const tld = mt[1] ?? "";
      const pais = TLD_PAIS[tld];
      if (pais === void 0) continue;
      const trecho = mt[0];
      if (tld === "co" && !/com\.co$/i.test(trecho)) continue;
      if (!tlds.includes(tld)) tlds.push(tld);
      somar(pais, 3, "tld", `dominio .${tld}`, trecho);
    }
    const telefones = [];
    const reTel = /(?:\+|00)\s?([0-9]{1,3})(?![0-9])/g;
    while ((mt = reTel.exec(texto3)) !== null) {
      const digitos = mt[1] ?? "";
      let codigo = "";
      for (const c of CODIGOS_TELEFONE) {
        if (digitos === c || digitos.startsWith(c)) {
          codigo = c;
          break;
        }
      }
      if (codigo === "") continue;
      const pais = TELEFONE_PAIS[codigo];
      if (pais === void 0) continue;
      const peso = codigo === "1" || codigo === "7" ? 2 : 2.8;
      const trecho = mt[0];
      if (!telefones.includes(`+${codigo}`)) telefones.push(`+${codigo}`);
      if ((pais === "US" || pais === "RU") && (codigo === "1" || codigo === "7")) {
        const alternativo = codigo === "1" ? "CA" : "KZ";
        somar(pais, peso * 0.7, "telefone", `codigo +${codigo}`, trecho);
        somar(alternativo, peso * 0.3, "telefone", `codigo +${codigo}`, trecho);
      } else {
        somar(pais, peso, "telefone", `codigo +${codigo}`, trecho);
      }
    }
    for (const [re, pais, rotulo] of MOEDA_PAIS) {
      const m = texto3.match(re);
      if (m === null) continue;
      const peso = rotulo === "ARS" ? 1.4 : 2.2;
      somar(pais, peso, "moeda", `moeda ${rotulo}`, m[0]);
      if (rotulo === "ARS") {
        for (const alt of ["CL", "CO", "PE", "UY"]) somar(alt, 0.6, "moeda", `moeda ${rotulo}`, m[0]);
      }
    }
    const placas = [];
    const originalMaiusulo = texto3.slice(0, PISTAS_TEXTO_MAX);
    for (const pp of PLACAS) {
      const m = originalMaiusulo.match(pp.re);
      if (m === null) continue;
      const trecho = m[0];
      if (!placas.includes(trecho)) placas.push(trecho);
      somar(pp.pais, pp.peso, "placa", pp.rotulo, trecho);
    }
    for (const [lugar, pais, peso] of LUGARES_NORM) {
      if (!contemPalavra(norm, lugar)) continue;
      somar(pais, peso, "nome", `nome "${lugar}"`, lugar);
    }
    const ordenados = [...acumulado.entries()].sort((a, b2) => b2[1].peso - a[1].peso || a[0].localeCompare(b2[0]));
    const topPeso = ordenados[0]?.[1].peso ?? 0;
    const candidatos = [];
    for (const [pais, acc] of ordenados.slice(0, 5)) {
      const info = MAPA_PAISES.get(pais);
      if (!info) continue;
      const confianca = Math.round(Math.min(0.95, acc.peso / (acc.peso + 2.6)) * 100) / 100;
      candidatos.push({
        pais,
        nome: info.nome,
        peso: Math.round(acc.peso * 100) / 100,
        confianca,
        motivos: [...acc.motivos].slice(0, 8),
        lat: info.lat,
        lng: info.lng
      });
    }
    const top = candidatos[0];
    return {
      texto: texto3,
      candidatos,
      idiomas,
      tlds,
      telefones,
      placas,
      evidencias,
      lat: top ? top.lat : null,
      lng: top ? top.lng : null
    };
  }
  function resumoPistas(r) {
    if (r.candidatos.length === 0) return "";
    return r.candidatos.slice(0, 3).map((c) => `${c.pais} ${Math.round(c.confianca * 100)}%`).join(" \xB7 ");
  }

  // src/core/humanizer.ts
  var PERFIS_HUMANIZADORES = {
    move: {
      modo: "move",
      offsetMinM: 20,
      offsetMaxM: 80,
      caudaProb: 0.08,
      caudaMinM: 500,
      caudaMaxM: 3e3,
      delayMinMs: 1500,
      delayMaxMs: 6e3,
      passosMin: 8,
      passosMax: 25,
      pressMinMs: 60,
      pressMaxMs: 140,
      mouseDuracaoMinMs: 180,
      mouseDuracaoMaxMs: 520,
      acoesMin: 1,
      acoesMax: 3,
      permiteDrag: true
    },
    nomove: {
      modo: "nomove",
      offsetMinM: 60,
      offsetMaxM: 200,
      caudaProb: 0.06,
      caudaMinM: 500,
      caudaMaxM: 3e3,
      delayMinMs: 1500,
      delayMaxMs: 6e3,
      passosMin: 8,
      passosMax: 25,
      pressMinMs: 60,
      pressMaxMs: 140,
      mouseDuracaoMinMs: 180,
      mouseDuracaoMaxMs: 520,
      acoesMin: 1,
      acoesMax: 2,
      permiteDrag: false
    },
    nmpz: {
      modo: "nmpz",
      offsetMinM: 100,
      offsetMaxM: 400,
      caudaProb: 0.05,
      caudaMinM: 500,
      caudaMaxM: 3e3,
      delayMinMs: 1500,
      delayMaxMs: 6e3,
      passosMin: 8,
      passosMax: 25,
      pressMinMs: 60,
      pressMaxMs: 140,
      mouseDuracaoMinMs: 180,
      mouseDuracaoMaxMs: 520,
      acoesMin: 0,
      acoesMax: 0,
      permiteDrag: false
    }
  };
  var RANGES_HUMANO = ["off", "alto", "medio", "baixo", "custom"];
  var RANGE_CUSTOM_PADRAO = { min: 3500, max: 4700 };
  var RANGES_HUMANO_SCORE = {
    alto: { min: 4300, max: 4800 },
    medio: { min: 2800, max: 4300 },
    baixo: { min: 1e3, max: 2800 }
  };
  function normalizarScoreHumano(v, padrao) {
    const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : Number.NaN;
    if (!Number.isFinite(n)) return padrao;
    const limitado = Math.min(5e3, Math.max(0, n));
    return Math.min(5e3, Math.max(0, Math.round(limitado / 50) * 50));
  }
  function janelaRangeHumano(range, minScore, maxScore) {
    if (range === "alto" || range === "medio" || range === "baixo") {
      return { ...RANGES_HUMANO_SCORE[range] };
    }
    if (range !== "custom") return null;
    let min = normalizarScoreHumano(minScore, RANGE_CUSTOM_PADRAO.min);
    let max = normalizarScoreHumano(maxScore, RANGE_CUSTOM_PADRAO.max);
    if (min > max) [min, max] = [max, min];
    return { min, max };
  }
  function distanciaParaPontuacao(pontuacao, maxErrorDistance = 18499075) {
    const mapa = Number.isFinite(maxErrorDistance) && maxErrorDistance > 0 ? maxErrorDistance : 18499075;
    if (!Number.isFinite(pontuacao) || pontuacao >= 5e3) return 0;
    if (pontuacao <= 1) return mapa;
    const s = Math.min(5e3, Math.max(1, pontuacao));
    const d = -(mapa / 10) * Math.log(s / 5e3);
    return Math.min(mapa, Math.max(0, d));
  }
  var PERFIS_ERRO_DEF = {
    cuidadoso: { id: "cuidadoso", rotulo: "Cuidadoso", curva: 0.72 },
    equilibrado: { id: "equilibrado", rotulo: "Equilibrado", curva: 1 },
    erratico: { id: "erratico", rotulo: "Err\xE1tico", curva: 1.35 }
  };
  function perfilErroDoModo(modo) {
    if (modo === "nomove") return "cuidadoso";
    if (modo === "nmpz") return "erratico";
    return "equilibrado";
  }
  function sortearPontuacaoRange(janela, aleatorio = Math.random, perfilErro = "equilibrado") {
    const min = Math.min(5e3, Math.max(0, janela.min));
    const max = Math.min(5e3, Math.max(min, janela.max));
    const u = rng01(aleatorio);
    const curva = PERFIS_ERRO_DEF[perfilErro]?.curva ?? 1;
    const t2 = curva === 1 ? u : Math.pow(u, curva);
    return min + (max - min) * t2;
  }
  function sortearOffsetRangeM(range, rangeMin, rangeMax, aleatorio = Math.random, perfilErro = "equilibrado") {
    const janela = janelaRangeHumano(range, rangeMin, rangeMax);
    if (janela === null) return null;
    const alvo = sortearPontuacaoRange(janela, aleatorio, perfilErro);
    const offsetM = distanciaParaPontuacao(alvo);
    return {
      offsetM: Math.max(1, Number(offsetM.toFixed(1))),
      pontuacaoAlvo: Number(alvo.toFixed(1)),
      janela
    };
  }
  function criarPersonalidadeSessao(sementeOuRng = Math.random) {
    const r1 = typeof sementeOuRng === "function" ? rng01(sementeOuRng) : rng01(() => sementeOuRng);
    const r2 = typeof sementeOuRng === "function" ? rng01(sementeOuRng) : rng01(() => sementeOuRng * 7.31 % 1);
    const r3 = typeof sementeOuRng === "function" ? rng01(sementeOuRng) : rng01(() => sementeOuRng * 13.17 % 1);
    const r4 = typeof sementeOuRng === "function" ? rng01(sementeOuRng) : rng01(() => sementeOuRng * 19.73 % 1);
    const semente = typeof sementeOuRng === "number" && Number.isFinite(sementeOuRng) ? sementeOuRng : Number((r1 * 1e3).toFixed(3));
    return {
      semente,
      fatorReacao: Number((0.88 + 0.24 * r1).toFixed(3)),
      fatorMouse: Number((0.9 + 0.22 * r2).toFixed(3)),
      fatorCamera: Number((0.85 + 0.3 * r3).toFixed(3)),
      fatorPausa: Number((0.9 + 0.2 * r4).toFixed(3))
    };
  }
  function limitar(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }
  function rng01(aleatorio) {
    let r = 0;
    try {
      r = aleatorio();
    } catch {
      r = 0;
    }
    return Number.isFinite(r) ? limitar(r, 0, 1) : 0;
  }
  function uniforme(min, max, r) {
    return min + (max - min) * r;
  }
  function normalPadrao(aleatorio) {
    const u1 = Math.max(1e-9, rng01(aleatorio));
    const u2 = rng01(aleatorio);
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }
  function perfilHumanizador(perfil) {
    if (perfil === "nomove") return PERFIS_HUMANIZADORES.nomove;
    if (perfil === "nmpz") return PERFIS_HUMANIZADORES.nmpz;
    return PERFIS_HUMANIZADORES.move;
  }
  function resolverPerfilHumano(perfilConfig, modoPano = null, movimento = null) {
    if (perfilConfig === "move" || perfilConfig === "nomove" || perfilConfig === "nmpz") {
      return perfilConfig;
    }
    const mov = typeof movimento === "string" ? movimento.trim().toLowerCase() : "";
    if (mov === "nmpz" || mov === "nomove" || mov === "move") return mov;
    const pano = typeof modoPano === "string" ? modoPano.trim().toLowerCase() : "";
    if (pano === "nomove" || pano === "nmpz") return pano;
    return "move";
  }
  function sortearOffsetM(perfilBruto, aleatorio = Math.random) {
    const p = perfilHumanizador(perfilBruto);
    const rCauda = rng01(aleatorio);
    const rValor = rng01(aleatorio);
    const m = rCauda < p.caudaProb ? uniforme(p.caudaMinM, p.caudaMaxM, rValor) : uniforme(p.offsetMinM, p.offsetMaxM, rValor);
    return Math.max(1, Number(m.toFixed(1)));
  }
  var RAIO_M = 63710088e-1;
  function deslocarPonto(lat, lng, offsetM, bearingRad) {
    const latBase = limitar(lat * Math.PI / 180, -Math.PI / 2 + 1e-6, Math.PI / 2 - 1e-6);
    const lngBase = lng * Math.PI / 180;
    const d = Math.max(0, offsetM) / RAIO_M;
    if (d === 0) return { lat, lng };
    const lat2 = Math.asin(
      Math.sin(latBase) * Math.cos(d) + Math.cos(latBase) * Math.sin(d) * Math.cos(bearingRad)
    );
    const lng2 = lngBase + Math.atan2(
      Math.sin(bearingRad) * Math.sin(d) * Math.cos(latBase),
      Math.cos(d) - Math.sin(latBase) * Math.sin(lat2)
    );
    const latGraus = limitar(lat2 * 180 / Math.PI, -85, 85);
    let lngGraus = lng2 * 180 / Math.PI;
    lngGraus = ((lngGraus + 180) % 360 + 360) % 360 - 180;
    return { lat: Number(latGraus.toFixed(6)), lng: Number(lngGraus.toFixed(6)) };
  }
  function sortearPontoHumano(lat, lng, perfilBruto, aleatorio = Math.random, range) {
    const perfil = perfilHumanizador(perfilBruto).modo;
    const rangeRes = range ? sortearOffsetRangeM(
      range.range,
      range.range_min,
      range.range_max,
      aleatorio,
      range.perfilErro ?? perfilErroDoModo(perfil)
    ) : null;
    const offsetM = rangeRes !== null ? rangeRes.offsetM : sortearOffsetM(perfil, aleatorio);
    const bearingRad = uniforme(0, Math.PI * 2, rng01(aleatorio));
    let destino = deslocarPonto(lat, lng, offsetM, bearingRad);
    if (Math.abs(destino.lat - lat) < 1e-7 && Math.abs(destino.lng - lng) < 1e-7) {
      destino = deslocarPonto(lat, lng, Math.max(offsetM, 1.5), bearingRad + 0.1);
    }
    return {
      lat: destino.lat,
      lng: destino.lng,
      offsetM,
      bearingRad,
      perfil,
      pontuacaoAlvo: rangeRes !== null ? rangeRes.pontuacaoAlvo : null
    };
  }
  var CEDIDO_OFFSET_MIN_M = 15e5;
  var CEDIDO_OFFSET_MAX_M = 45e5;
  function sortearPontoCedido(lat, lng, aleatorio = Math.random) {
    const offsetM = Math.round(uniforme(CEDIDO_OFFSET_MIN_M, CEDIDO_OFFSET_MAX_M, rng01(aleatorio)));
    const bearingRad = uniforme(0, Math.PI * 2, rng01(aleatorio));
    let destino = deslocarPonto(lat, lng, offsetM, bearingRad);
    if (Math.abs(destino.lat) >= 84.5) {
      destino = deslocarPonto(lat, lng, offsetM, bearingRad + Math.PI);
    }
    return { lat: destino.lat, lng: destino.lng, offsetM, bearingRad };
  }
  function sortearAtrasoHumanoMs(perfilBruto, aleatorio = Math.random, fatorReacao = 1) {
    const p = perfilHumanizador(perfilBruto);
    const mu = Math.log(Math.sqrt(p.delayMinMs * p.delayMaxMs));
    const sigma = 0.32;
    const z = normalPadrao(aleatorio);
    const bruto = Math.exp(mu + sigma * z);
    const fator = Number.isFinite(fatorReacao) ? limitar(fatorReacao, 0.7, 1.3) : 1;
    return Math.round(limitar(bruto * fator, p.delayMinMs, p.delayMaxMs));
  }
  var MARGEM_SEGURANCA_TIMER_S = 2.5;
  var RESERVA_HOST_CORE_MS = 5500;
  var DURACAO_POS_PALPITE_PADRAO_S = 15;
  function interpretarTextoTimer(texto3) {
    if (typeof texto3 !== "string") return null;
    const m = texto3.trim().match(/^(\d{1,3}):([0-5]\d)$/);
    if (m === null) return null;
    const minutos = Number(m[1]);
    const segundos = Number(m[2]);
    if (!Number.isFinite(minutos) || !Number.isFinite(segundos)) return null;
    return minutos * 60 + segundos;
  }
  function planejarOrcamentoTempo(entrada) {
    const agoraMs = typeof entrada.agoraMs === "number" && Number.isFinite(entrada.agoraMs) ? entrada.agoraMs : Date.now();
    const margemS = typeof entrada.margemS === "number" && Number.isFinite(entrada.margemS) && entrada.margemS >= 0 ? entrada.margemS : MARGEM_SEGURANCA_TIMER_S;
    const duracaoS = typeof entrada.duracaoPosPalpiteS === "number" && Number.isFinite(entrada.duracaoPosPalpiteS) && entrada.duracaoPosPalpiteS > 0 ? entrada.duracaoPosPalpiteS : DURACAO_POS_PALPITE_PADRAO_S;
    let restante = typeof entrada.restanteS === "number" && Number.isFinite(entrada.restanteS) ? entrada.restanteS : null;
    let origem = restante !== null ? "timer" : "sem-timer";
    if (typeof entrada.oponentePalpitouMs === "number" && Number.isFinite(entrada.oponentePalpitouMs)) {
      const decorrido = (agoraMs - entrada.oponentePalpitouMs) / 1e3;
      if (decorrido >= 0 && decorrido <= duracaoS + 3) {
        const porOponente = duracaoS - decorrido;
        if (restante === null || porOponente < restante) {
          restante = porOponente;
          origem = "insta-guess";
        }
      }
    }
    if (restante === null) {
      return {
        nivel: "normal",
        restanteS: null,
        prazoMs: null,
        margemS,
        permiteGestos: true,
        permiteIntermediarios: true,
        permiteCamera: true,
        pausaMaxMs: 2500,
        motivo: "sem timer ativo"
      };
    }
    restante = Math.max(0, restante);
    const utilS = restante - margemS;
    const prazoMs = agoraMs + Math.max(0, Math.round(utilS * 1e3));
    const nivel = utilS >= 10 ? "normal" : utilS >= 4 ? "pressa" : "emergencia";
    return {
      nivel,
      restanteS: Number(restante.toFixed(2)),
      prazoMs,
      margemS,
      permiteGestos: nivel === "normal",
      permiteIntermediarios: nivel === "normal",
      permiteCamera: nivel === "normal",
      pausaMaxMs: nivel === "normal" ? 2500 : nivel === "pressa" ? 300 : 0,
      motivo: `${origem} ${restante.toFixed(1)}s \xB7 util ${Math.max(0, utilS).toFixed(1)}s`
    };
  }

  // src/core/nucleo.ts
  var VERSAO_CORE = "1.4.0";
  var CHAVE_CONFIG = "gg_core_cfg_v1";
  var CHAVE_DICA = "gg_core_dica_v1";
  var CHAVE_ONBOARDING = "gg_core_onboarding_v1";
  var DICA_MS = 1e4;
  var FONTES_UI = ["keyless-rpc", "manual", "cache"];
  var ESTILOS_MAPA = ["pin", "circle", "crosshair"];
  var PERFIS_HUMANO = ["auto", "move", "nomove", "nmpz"];
  var MODOS_AUTOPLAY_CORE = ["solo", "team", "daily", "competitive"];
  var MODOS_LEGIT_CORE = ["vitorias", "partidas"];
  var MODOS_CUSTOM = ["espelhar", "gg", "aleatorio"];
  var CONFIG_PADRAO = {
    loc: {
      on: true,
      source: "keyless-rpc",
      cache: true,
      ttl: 24,
      confirm: true,
      hud: true,
      decimals: 5,
      country: true
    },
    map: {
      marker: true,
      line: true,
      dist: true,
      zoom: 3,
      style: "crosshair"
    },
    auto: {
      pin: false,
      submit: false,
      only_move: true,
      delay: 400,
      jitter: 120
    },
    human: {
      on: false,
      perfil: "auto",
      offset: true,
      mouse: true,
      actions: true,
      max_daily: 30,
      range: "off",
      range_min: 3500,
      range_max: 4700,
      janela_inicio: 0,
      janela_fim: 24,
      fadiga_apos: 10,
      max_derrotas: 3,
      pausa_min: 15,
      pausa_max: 45,
      pausa_longa_min: 60,
      pausa_longa_max: 180,
      pausa_longa_apos: 5
    },
    play: {
      on: false,
      mode: "solo",
      requeue: true,
      max_hour: 10,
      cooldown_s: 60,
      max_loss: 3,
      legit: false,
      legit_mode: "vitorias",
      legit_cada: 3
    },
    custom: {
      on: false,
      mode: "espelhar",
      chance: 50,
      cooldown_s: 20
    },
    diag: {
      frames: false
    },
    cfg: {
      hotkey: "RSHIFT",
      kill: "F9",
      stealth: true,
      streamer: false,
      injecao: true,
      card: true,
      lang: "pt"
    }
  };
  function clonarConfig(config) {
    return {
      loc: { ...config.loc },
      map: { ...config.map },
      auto: { ...config.auto },
      human: { ...config.human },
      play: { ...config.play },
      custom: { ...config.custom },
      diag: { ...config.diag },
      cfg: { ...config.cfg }
    };
  }
  var CONTROLES = [
    { id: "loc.on", aba: "locator", tipo: "toggle", rotulo: "Resolver pano", padrao: true, hotkey: "F3", nota: "panoId da rodada" },
    { id: "loc.source", aba: "locator", tipo: "dropdown", rotulo: "Fonte", opcoes: FONTES_UI, padrao: "keyless-rpc", nota: "keyless e a unica fonte de rede" },
    { id: "loc.cache", aba: "locator", tipo: "toggle", rotulo: "Cache por panoId", padrao: true },
    { id: "loc.ttl", aba: "locator", tipo: "slider", rotulo: "TTL", min: 1, max: 168, step: 1, unidade: "h", padrao: 24 },
    { id: "loc.confirm", aba: "locator", tipo: "toggle", rotulo: "Confirmar pano", padrao: true },
    { id: "loc.hud", aba: "locator", tipo: "toggle", rotulo: "HUD do pano", padrao: true, hotkey: "F4" },
    { id: "loc.decimals", aba: "locator", tipo: "dropdown", rotulo: "Casas decimais", opcoes: ["4", "5", "6"], padrao: 5 },
    { id: "loc.country", aba: "locator", tipo: "toggle", rotulo: "Pais", padrao: true },
    { id: "map.marker", aba: "mapa", tipo: "toggle", rotulo: "Marcador", padrao: true },
    { id: "map.line", aba: "mapa", tipo: "toggle", rotulo: "Linha do palpite", padrao: true },
    { id: "map.dist", aba: "mapa", tipo: "toggle", rotulo: "Distancia", padrao: true },
    { id: "map.zoom", aba: "mapa", tipo: "slider", rotulo: "Zoom", min: 1, max: 6, step: 1, padrao: 3 },
    { id: "map.style", aba: "mapa", tipo: "dropdown", rotulo: "Estilo", opcoes: ESTILOS_MAPA, padrao: "crosshair" },
    { id: "auto.pin", aba: "auto", tipo: "toggle", rotulo: "Marcar palpite", padrao: false },
    { id: "auto.submit", aba: "auto", tipo: "toggle", rotulo: "Enviar palpite", detalhe: "clica GUESS automaticamente", padrao: false },
    { id: "auto.only_move", aba: "auto", tipo: "toggle", rotulo: "So em movimento", padrao: true },
    { id: "auto.delay", aba: "auto", tipo: "slider", rotulo: "Atraso", min: 50, max: 3e3, step: 50, unidade: "ms", padrao: 400 },
    { id: "auto.jitter", aba: "auto", tipo: "slider", rotulo: "Jitter", min: 0, max: 500, step: 10, unidade: "ms", padrao: 120 },
    { id: "human.on", aba: "human", tipo: "toggle", rotulo: "Humanizer", padrao: false, nota: "operacao: timing/offset/mouse humanos" },
    { id: "human.perfil", aba: "human", tipo: "dropdown", rotulo: "Perfil", opcoes: PERFIS_HUMANO, padrao: "auto" },
    { id: "human.offset", aba: "human", tipo: "toggle", rotulo: "Offset espacial", padrao: true },
    { id: "human.mouse", aba: "human", tipo: "toggle", rotulo: "Mouse Bezier", padrao: true },
    { id: "human.actions", aba: "human", tipo: "toggle", rotulo: "Pan/zoom/drag", padrao: true },
    { id: "human.max_daily", aba: "human", tipo: "slider", rotulo: "Max partidas/dia", min: 1, max: 200, step: 1, padrao: 30 },
    { id: "human.range", aba: "human", tipo: "dropdown", rotulo: "Range de score", opcoes: RANGES_HUMANO, padrao: "off", nota: "alvo de pontuacao plausivel por rodada" },
    { id: "human.range_min", aba: "human", tipo: "slider", rotulo: "Range min", min: 0, max: 5e3, step: 50, padrao: 3500 },
    { id: "human.range_max", aba: "human", tipo: "slider", rotulo: "Range max", min: 0, max: 5e3, step: 50, padrao: 4700 },
    { id: "human.janela_inicio", aba: "human", tipo: "slider", rotulo: "Janela inicio", min: 0, max: 24, step: 1, unidade: "h", padrao: 0 },
    { id: "human.janela_fim", aba: "human", tipo: "slider", rotulo: "Janela fim", min: 0, max: 24, step: 1, unidade: "h", padrao: 24 },
    { id: "human.fadiga_apos", aba: "human", tipo: "slider", rotulo: "Fadiga apos", min: 0, max: 100, step: 1, padrao: 10, nota: "pausas crescem ate 1.5x (0 desliga)" },
    { id: "human.max_derrotas", aba: "human", tipo: "slider", rotulo: "Parar apos derrotas", min: 1, max: 10, step: 1, padrao: 3 },
    { id: "human.pausa_min", aba: "human", tipo: "slider", rotulo: "Pausa min", min: 0, max: 600, step: 5, unidade: "s", padrao: 15 },
    { id: "human.pausa_max", aba: "human", tipo: "slider", rotulo: "Pausa max", min: 0, max: 600, step: 5, unidade: "s", padrao: 45 },
    { id: "human.pausa_longa_min", aba: "human", tipo: "slider", rotulo: "Pausa longa min", min: 0, max: 1800, step: 10, unidade: "s", padrao: 60 },
    { id: "human.pausa_longa_max", aba: "human", tipo: "slider", rotulo: "Pausa longa max", min: 0, max: 1800, step: 10, unidade: "s", padrao: 180 },
    { id: "human.pausa_longa_apos", aba: "human", tipo: "slider", rotulo: "Pausa longa apos", min: 1, max: 50, step: 1, padrao: 5, nota: "a cada N partidas" },
    { id: "play.on", aba: "play", tipo: "toggle", rotulo: "Autoplay Quickplay", padrao: false, nota: "F7 pausa/retoma a fila" },
    { id: "play.mode", aba: "play", tipo: "dropdown", rotulo: "Modo", opcoes: MODOS_AUTOPLAY_CORE, padrao: "solo" },
    { id: "play.requeue", aba: "play", tipo: "toggle", rotulo: "Requeue pos-partida", padrao: true },
    { id: "play.max_hour", aba: "play", tipo: "slider", rotulo: "Max partidas/hora", min: 1, max: 60, step: 1, padrao: 10 },
    { id: "play.cooldown_s", aba: "play", tipo: "slider", rotulo: "Cooldown", min: 0, max: 900, step: 10, unidade: "s", padrao: 60 },
    { id: "play.max_loss", aba: "play", tipo: "slider", rotulo: "Parar apos derrotas", min: 0, max: 10, step: 1, padrao: 3 },
    { id: "play.legit", aba: "play", tipo: "toggle", rotulo: "Modo legit", padrao: false, nota: "so Quickplay solo: cede 1 partida por ciclo" },
    { id: "play.legit_mode", aba: "play", tipo: "dropdown", rotulo: "Legit por", opcoes: MODOS_LEGIT_CORE, padrao: "vitorias" },
    { id: "play.legit_cada", aba: "play", tipo: "slider", rotulo: "Ceder a cada", min: 1, max: 20, step: 1, padrao: 3 },
    { id: "custom.on", aba: "custom", tipo: "toggle", rotulo: "Reagir no chat", padrao: false, nota: "emoji no chat da partida (CUSTOM)" },
    { id: "custom.mode", aba: "custom", tipo: "dropdown", rotulo: "Modo", opcoes: MODOS_CUSTOM, padrao: "espelhar" },
    { id: "custom.chance", aba: "custom", tipo: "slider", rotulo: "Chance", min: 0, max: 100, step: 5, unidade: "%", padrao: 50 },
    { id: "custom.cooldown_s", aba: "custom", tipo: "slider", rotulo: "Cooldown", min: 5, max: 120, step: 5, unidade: "s", padrao: 20 },
    { id: "diag.frames", aba: "diag", tipo: "toggle", rotulo: "Frames de rede", padrao: false },
    { id: "diag.export", aba: "diag", tipo: "button", rotulo: "Exportar log" },
    { id: "diag.sel", aba: "diag", tipo: "button", rotulo: "Inspecionar seletores" },
    { id: "diag.version", aba: "diag", tipo: "button", rotulo: "Versao do app" },
    { id: "cfg.hotkey", aba: "cfg", tipo: "keybind", rotulo: "Atalho do menu", padrao: "RSHIFT" },
    { id: "cfg.kill", aba: "cfg", tipo: "keybind", rotulo: "Atalho de kill switch", padrao: "F9" },
    { id: "cfg.stealth", aba: "cfg", tipo: "toggle", rotulo: "Suprimir excecao", padrao: true },
    { id: "cfg.streamer", aba: "cfg", tipo: "toggle", rotulo: "Modo streamer", padrao: false, nota: "limpa HUD/painel da tela" },
    { id: "cfg.injecao", aba: "cfg", tipo: "toggle", rotulo: "Injecao profunda", padrao: true, nota: "hooks/WS/maps/Fetch no jogo" },
    { id: "cfg.card", aba: "cfg", tipo: "toggle", rotulo: "Card do pais", padrao: true, nota: "HUD com tier e pistas do pais" },
    { id: "cfg.reset", aba: "cfg", tipo: "button", rotulo: "Resetar preferencias" }
  ];
  var IDS_CONTROLES = CONTROLES.map((c) => c.id);
  var CONTROLES_EDITAVEIS = CONTROLES.filter(
    (c) => c.tipo !== "button"
  );
  var CONTROLES_BOTOES = CONTROLES.filter(
    (c) => c.tipo === "button"
  );
  var ABAS = [
    { id: "locator", label: "LOCATOR" },
    { id: "mapa", label: "MAPA" },
    { id: "auto", label: "AUTO" },
    { id: "human", label: "HUMAN" },
    { id: "play", label: "PLAY" },
    { id: "custom", label: "CUSTOM" },
    { id: "meta", label: "META" },
    { id: "diag", label: "DIAG" },
    { id: "cfg", label: "CFG" }
  ];
  var ABAS_ESTUDO = ["meta"];
  var NOTAS_ABA = {
    locator: "fonte unica keyless (GetMetadata, sem API key); cache e indicador de origem",
    mapa: "projecao Web Mercator local; distancia haversine; sem tiles/rede",
    auto: "defaults desligados; only_move exige modo move; validacao no servidor",
    human: "perfis move/nomove/nmpz: offset 20-400 m + cauda rara, timing 1.5-6 s, mouse Bezier, pan/zoom/drag; Range de score e sessao realista (janela, fadiga, pausas, limite diario/derrotas)",
    play: "Quickplay solo/team + Daily Challenge: fila, ready-check, requeue com cooldown, teto por hora e parada por derrotas; recupera falha de fila, timeout e tela travada; modo legit cede 1 partida por ciclo (N vitorias ou N partidas); F7 pausa",
    custom: "emojis no chat da partida: espelhar o oponente, mandar GG ou aleatorio; nunca durante pressa/emergencia",
    meta: "dados locais de estudo (sem rede); tiers S/A/B/C sao referencia rapida, nao regra absoluta",
    diag: "4 versoes medidas; asar sha256; export JSONL do historico",
    cfg: "preferencias em localStorage gg_core_cfg_v1; RShift painel, F9 kill; streamer limpa HUD/painel; card do pais e injecao profunda opcionais"
  };
  var FONTES_SET = new Set(FONTES_UI);
  var ESTILOS_SET = new Set(ESTILOS_MAPA);
  var TECLA_VALIDA = /^(F([1-9]|1[0-2])|[A-Z0-9]|ARROW(UP|DOWN|LEFT|RIGHT)|SPACE|ESCAPE|TAB|ENTER|BACKSPACE|DELETE|HOME|END|PAGEUP|PAGEDOWN|INSERT|RSHIFT|LSHIFT)$/;
  var ALIASES_TECLA = {
    ESC: "ESCAPE",
    DEL: "DELETE",
    INS: "INSERT",
    PGUP: "PAGEUP",
    PGDN: "PAGEDOWN",
    // Shift esquerdo/direito: `event.key` é só "Shift"; o lado vem de `event.code`.
    SHIFTRIGHT: "RSHIFT",
    RIGHTSHIFT: "RSHIFT",
    SHIFTLEFT: "LSHIFT",
    LEFTSHIFT: "LSHIFT"
  };
  function texto(v) {
    if (typeof v !== "string") return null;
    const t2 = v.trim();
    return t2 === "" ? null : t2;
  }
  function booleano(v) {
    return typeof v === "boolean" ? v : null;
  }
  function normalizarSlider(v, min, max, step) {
    let n = null;
    if (typeof v === "number" && Number.isFinite(v)) n = v;
    else if (typeof v === "string" && v.trim() !== "") {
      const p = Number(v);
      if (Number.isFinite(p)) n = p;
    }
    if (n === null) return null;
    const limitado = Math.min(max, Math.max(min, n));
    const passos = Math.round((limitado - min) / step);
    const snapped = min + passos * step;
    return Math.min(max, Math.max(min, Number(snapped.toFixed(6))));
  }
  function normalizarFonte(v) {
    const t2 = texto(v);
    return t2 !== null && FONTES_SET.has(t2) ? t2 : null;
  }
  function normalizarEstilo(v) {
    const t2 = texto(v);
    return t2 !== null && ESTILOS_SET.has(t2) ? t2 : null;
  }
  function normalizarPerfilHumano(v) {
    const t2 = texto(v);
    if (t2 === null) return null;
    return PERFIS_HUMANO.includes(t2) ? t2 : null;
  }
  function normalizarModoAutoplay(v) {
    const t2 = texto(v);
    if (t2 === null) return null;
    return MODOS_AUTOPLAY_CORE.includes(t2) ? t2 : null;
  }
  function normalizarModoCustom(v) {
    const t2 = texto(v);
    if (t2 === null) return null;
    return MODOS_CUSTOM.includes(t2) ? t2 : null;
  }
  function normalizarModoLegit(v) {
    const t2 = texto(v);
    if (t2 === null) return null;
    return MODOS_LEGIT_CORE.includes(t2) ? t2 : null;
  }
  function normalizarRangeHumano(v) {
    const t2 = texto(v);
    if (t2 === null) return null;
    return RANGES_HUMANO.includes(t2) ? t2 : null;
  }
  function normalizarDecimais(v) {
    const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : Number.NaN;
    return n === 4 || n === 5 || n === 6 ? n : null;
  }
  function normalizarTecla(v) {
    if (typeof v !== "string") return null;
    if (v === " ") return "SPACE";
    const t2 = v.trim();
    if (t2 === "") return null;
    const k = t2.toUpperCase();
    const alias = ALIASES_TECLA[k] ?? k;
    return alias.length <= 24 && TECLA_VALIDA.test(alias) ? alias : null;
  }
  function teclaDoEvento(evento) {
    if (!evento) return null;
    const key = typeof evento.key === "string" ? evento.key : "";
    const code = typeof evento.code === "string" ? evento.code : "";
    if (key === "Shift" || key === "ShiftRight" || key === "ShiftLeft") {
      if (code === "ShiftRight") return "RSHIFT";
      if (code === "ShiftLeft") return "LSHIFT";
    }
    return normalizarTecla(evento.key);
  }
  function rotuloTecla(tecla) {
    const k = normalizarTecla(tecla);
    if (k === "RSHIFT") return "RShift";
    if (k === "LSHIFT") return "LShift";
    return k ?? tecla;
  }
  function teclaConflita(tecla, alvo, cfg) {
    const k = normalizarTecla(tecla);
    if (k === null) return true;
    if (k === "F3" || k === "F4") return true;
    return k === (alvo === "cfg.hotkey" ? cfg.cfg.kill : cfg.cfg.hotkey);
  }
  function lerControle(config, id) {
    switch (id) {
      case "loc.on":
        return config.loc.on;
      case "loc.source":
        return config.loc.source;
      case "loc.cache":
        return config.loc.cache;
      case "loc.ttl":
        return config.loc.ttl;
      case "loc.confirm":
        return config.loc.confirm;
      case "loc.hud":
        return config.loc.hud;
      case "loc.decimals":
        return config.loc.decimals;
      case "loc.country":
        return config.loc.country;
      case "map.marker":
        return config.map.marker;
      case "map.line":
        return config.map.line;
      case "map.dist":
        return config.map.dist;
      case "map.zoom":
        return config.map.zoom;
      case "map.style":
        return config.map.style;
      case "auto.pin":
        return config.auto.pin;
      case "auto.submit":
        return config.auto.submit;
      case "auto.only_move":
        return config.auto.only_move;
      case "auto.delay":
        return config.auto.delay;
      case "auto.jitter":
        return config.auto.jitter;
      case "human.on":
        return config.human.on;
      case "human.perfil":
        return config.human.perfil;
      case "human.offset":
        return config.human.offset;
      case "human.mouse":
        return config.human.mouse;
      case "human.actions":
        return config.human.actions;
      case "human.max_daily":
        return config.human.max_daily;
      case "human.range":
        return config.human.range;
      case "human.range_min":
        return config.human.range_min;
      case "human.range_max":
        return config.human.range_max;
      case "human.janela_inicio":
        return config.human.janela_inicio;
      case "human.janela_fim":
        return config.human.janela_fim;
      case "human.fadiga_apos":
        return config.human.fadiga_apos;
      case "human.max_derrotas":
        return config.human.max_derrotas;
      case "human.pausa_min":
        return config.human.pausa_min;
      case "human.pausa_max":
        return config.human.pausa_max;
      case "human.pausa_longa_min":
        return config.human.pausa_longa_min;
      case "human.pausa_longa_max":
        return config.human.pausa_longa_max;
      case "human.pausa_longa_apos":
        return config.human.pausa_longa_apos;
      case "play.on":
        return config.play.on;
      case "play.mode":
        return config.play.mode;
      case "play.requeue":
        return config.play.requeue;
      case "play.max_hour":
        return config.play.max_hour;
      case "play.cooldown_s":
        return config.play.cooldown_s;
      case "play.max_loss":
        return config.play.max_loss;
      case "play.legit":
        return config.play.legit;
      case "play.legit_mode":
        return config.play.legit_mode;
      case "play.legit_cada":
        return config.play.legit_cada;
      case "custom.on":
        return config.custom.on;
      case "custom.mode":
        return config.custom.mode;
      case "custom.chance":
        return config.custom.chance;
      case "custom.cooldown_s":
        return config.custom.cooldown_s;
      case "diag.frames":
        return config.diag.frames;
      case "cfg.hotkey":
        return config.cfg.hotkey;
      case "cfg.kill":
        return config.cfg.kill;
      case "cfg.stealth":
        return config.cfg.stealth;
      case "cfg.streamer":
        return config.cfg.streamer;
      case "cfg.injecao":
        return config.cfg.injecao !== false;
      case "cfg.card":
        return config.cfg.card !== false;
      case "cfg.lang":
        return config.cfg.lang ?? "pt";
      default:
        return void 0;
    }
  }
  function ajustarRangeAposSlider(cfg) {
    const r = cfg.human.range;
    if (r === "alto" || r === "medio" || r === "baixo") {
      const p = RANGES_HUMANO_SCORE[r];
      if (cfg.human.range_min === p.min && cfg.human.range_max === p.max) return;
    }
    cfg.human.range = "custom";
  }
  function aplicarValor(cfg, id, valor) {
    switch (id) {
      case "loc.on": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.loc.on = b2;
        return true;
      }
      case "loc.source": {
        const f = normalizarFonte(valor);
        if (f === null) return false;
        cfg.loc.source = f;
        return true;
      }
      case "loc.cache": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.loc.cache = b2;
        return true;
      }
      case "loc.ttl": {
        const n = normalizarSlider(valor, 1, 168, 1);
        if (n === null) return false;
        cfg.loc.ttl = n;
        return true;
      }
      case "loc.confirm": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.loc.confirm = b2;
        return true;
      }
      case "loc.hud": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.loc.hud = b2;
        return true;
      }
      case "loc.decimals": {
        const d = normalizarDecimais(valor);
        if (d === null) return false;
        cfg.loc.decimals = d;
        return true;
      }
      case "loc.country": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.loc.country = b2;
        return true;
      }
      case "map.marker": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.map.marker = b2;
        return true;
      }
      case "map.line": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.map.line = b2;
        return true;
      }
      case "map.dist": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.map.dist = b2;
        return true;
      }
      case "map.zoom": {
        const n = normalizarSlider(valor, 1, 6, 1);
        if (n === null) return false;
        cfg.map.zoom = n;
        return true;
      }
      case "map.style": {
        const e = normalizarEstilo(valor);
        if (e === null) return false;
        cfg.map.style = e;
        return true;
      }
      case "auto.pin": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.auto.pin = b2;
        return true;
      }
      case "auto.submit": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.auto.submit = b2;
        return true;
      }
      case "auto.only_move": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.auto.only_move = b2;
        return true;
      }
      case "auto.delay": {
        const n = normalizarSlider(valor, 50, 3e3, 50);
        if (n === null) return false;
        cfg.auto.delay = n;
        return true;
      }
      case "auto.jitter": {
        const n = normalizarSlider(valor, 0, 500, 10);
        if (n === null) return false;
        cfg.auto.jitter = n;
        return true;
      }
      case "human.on": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.human.on = b2;
        return true;
      }
      case "human.perfil": {
        const p = normalizarPerfilHumano(valor);
        if (p === null) return false;
        cfg.human.perfil = p;
        return true;
      }
      case "human.offset": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.human.offset = b2;
        return true;
      }
      case "human.mouse": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.human.mouse = b2;
        return true;
      }
      case "human.actions": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.human.actions = b2;
        return true;
      }
      case "human.max_daily": {
        const n = normalizarSlider(valor, 1, 200, 1);
        if (n === null) return false;
        cfg.human.max_daily = n;
        return true;
      }
      case "human.range": {
        const r = normalizarRangeHumano(valor);
        if (r === null) return false;
        cfg.human.range = r;
        if (r === "alto" || r === "medio" || r === "baixo") {
          cfg.human.range_min = RANGES_HUMANO_SCORE[r].min;
          cfg.human.range_max = RANGES_HUMANO_SCORE[r].max;
        } else if (r === "custom") {
          const j = janelaRangeHumano("custom", cfg.human.range_min, cfg.human.range_max);
          if (j) {
            cfg.human.range_min = j.min;
            cfg.human.range_max = j.max;
          }
        }
        return true;
      }
      case "human.range_min": {
        const n = normalizarSlider(valor, 0, 5e3, 50);
        if (n === null) return false;
        cfg.human.range_min = n;
        if (cfg.human.range_max < n) cfg.human.range_max = n;
        ajustarRangeAposSlider(cfg);
        return true;
      }
      case "human.range_max": {
        const n = normalizarSlider(valor, 0, 5e3, 50);
        if (n === null) return false;
        cfg.human.range_max = n;
        if (cfg.human.range_min > n) cfg.human.range_min = n;
        ajustarRangeAposSlider(cfg);
        return true;
      }
      case "human.janela_inicio": {
        const n = normalizarSlider(valor, 0, 24, 1);
        if (n === null) return false;
        cfg.human.janela_inicio = n;
        return true;
      }
      case "human.janela_fim": {
        const n = normalizarSlider(valor, 0, 24, 1);
        if (n === null) return false;
        cfg.human.janela_fim = n;
        return true;
      }
      case "human.fadiga_apos": {
        const n = normalizarSlider(valor, 0, 100, 1);
        if (n === null) return false;
        cfg.human.fadiga_apos = n;
        return true;
      }
      case "human.max_derrotas": {
        const n = normalizarSlider(valor, 1, 10, 1);
        if (n === null) return false;
        cfg.human.max_derrotas = n;
        return true;
      }
      case "human.pausa_min": {
        const n = normalizarSlider(valor, 0, 600, 5);
        if (n === null) return false;
        cfg.human.pausa_min = n;
        if (cfg.human.pausa_max < n) cfg.human.pausa_max = n;
        return true;
      }
      case "human.pausa_max": {
        const n = normalizarSlider(valor, 0, 600, 5);
        if (n === null) return false;
        cfg.human.pausa_max = n;
        if (cfg.human.pausa_min > n) cfg.human.pausa_min = n;
        return true;
      }
      case "human.pausa_longa_min": {
        const n = normalizarSlider(valor, 0, 1800, 10);
        if (n === null) return false;
        cfg.human.pausa_longa_min = n;
        if (cfg.human.pausa_longa_max < n) cfg.human.pausa_longa_max = n;
        return true;
      }
      case "human.pausa_longa_max": {
        const n = normalizarSlider(valor, 0, 1800, 10);
        if (n === null) return false;
        cfg.human.pausa_longa_max = n;
        if (cfg.human.pausa_longa_min > n) cfg.human.pausa_longa_min = n;
        return true;
      }
      case "human.pausa_longa_apos": {
        const n = normalizarSlider(valor, 1, 50, 1);
        if (n === null) return false;
        cfg.human.pausa_longa_apos = n;
        return true;
      }
      case "play.on": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.play.on = b2;
        return true;
      }
      case "play.mode": {
        const m = normalizarModoAutoplay(valor);
        if (m === null) return false;
        cfg.play.mode = m;
        return true;
      }
      case "play.requeue": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.play.requeue = b2;
        return true;
      }
      case "play.max_hour": {
        const n = normalizarSlider(valor, 1, 60, 1);
        if (n === null) return false;
        cfg.play.max_hour = n;
        return true;
      }
      case "play.cooldown_s": {
        const n = normalizarSlider(valor, 0, 900, 10);
        if (n === null) return false;
        cfg.play.cooldown_s = n;
        return true;
      }
      case "play.max_loss": {
        const n = normalizarSlider(valor, 0, 10, 1);
        if (n === null) return false;
        cfg.play.max_loss = n;
        return true;
      }
      case "play.legit": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.play.legit = b2;
        return true;
      }
      case "play.legit_mode": {
        const m = normalizarModoLegit(valor);
        if (m === null) return false;
        cfg.play.legit_mode = m;
        return true;
      }
      case "play.legit_cada": {
        const n = normalizarSlider(valor, 1, 20, 1);
        if (n === null) return false;
        cfg.play.legit_cada = n;
        return true;
      }
      case "custom.on": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.custom.on = b2;
        return true;
      }
      case "custom.mode": {
        const m = normalizarModoCustom(valor);
        if (m === null) return false;
        cfg.custom.mode = m;
        return true;
      }
      case "custom.chance": {
        const n = normalizarSlider(valor, 0, 100, 5);
        if (n === null) return false;
        cfg.custom.chance = n;
        return true;
      }
      case "custom.cooldown_s": {
        const n = normalizarSlider(valor, 5, 120, 5);
        if (n === null) return false;
        cfg.custom.cooldown_s = n;
        return true;
      }
      case "diag.frames": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.diag.frames = b2;
        return true;
      }
      case "cfg.hotkey": {
        const k = normalizarTecla(valor);
        if (k === null) return false;
        cfg.cfg.hotkey = k;
        return true;
      }
      case "cfg.kill": {
        const k = normalizarTecla(valor);
        if (k === null) return false;
        cfg.cfg.kill = k;
        return true;
      }
      case "cfg.stealth": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.cfg.stealth = b2;
        return true;
      }
      case "cfg.streamer": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.cfg.streamer = b2;
        return true;
      }
      case "cfg.injecao": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.cfg.injecao = b2;
        return true;
      }
      case "cfg.card": {
        const b2 = booleano(valor);
        if (b2 === null) return false;
        cfg.cfg.card = b2;
        return true;
      }
      case "cfg.lang": {
        const l = normalizarIdioma(valor);
        if (l === null) return false;
        cfg.cfg.lang = l;
        return true;
      }
      default:
        return false;
    }
  }
  function achatarPatch(patch, prefixo = "", saida = {}) {
    if (patch === null || typeof patch !== "object" || Array.isArray(patch)) return saida;
    for (const [chave, valor] of Object.entries(patch)) {
      if (chave.includes(".")) {
        saida[prefixo + chave] = valor;
      } else if (valor !== null && typeof valor === "object" && !Array.isArray(valor)) {
        achatarPatch(valor, `${prefixo}${chave}.`, saida);
      } else if (prefixo !== "") {
        saida[prefixo + chave] = valor;
      }
    }
    return saida;
  }
  function aplicarPatch(base, patch) {
    const novo = clonarConfig(base);
    const plano = achatarPatch(patch);
    const entradas = Object.entries(plano);
    for (const [id, valor] of entradas) {
      if (id === "human.range") continue;
      aplicarValor(novo, id, valor);
    }
    if (Object.prototype.hasOwnProperty.call(plano, "human.range")) {
      aplicarValor(novo, "human.range", plano["human.range"]);
    }
    if (teclaConflita(novo.cfg.hotkey, "cfg.hotkey", novo)) novo.cfg.hotkey = base.cfg.hotkey;
    if (teclaConflita(novo.cfg.kill, "cfg.kill", novo)) novo.cfg.kill = base.cfg.kill;
    return novo;
  }
  var _dados;
  var MemoryStorageCore = class {
    constructor() {
      __privateAdd(this, _dados, /* @__PURE__ */ new Map());
    }
    getItem(chave) {
      return __privateGet(this, _dados).get(chave) ?? null;
    }
    setItem(chave, valor) {
      __privateGet(this, _dados).set(chave, valor);
    }
    removeItem(chave) {
      __privateGet(this, _dados).delete(chave);
    }
    get tamanho() {
      return __privateGet(this, _dados).size;
    }
  };
  _dados = new WeakMap();
  function carregarConfig(storage) {
    if (!storage) return clonarConfig(CONFIG_PADRAO);
    let bruto;
    try {
      bruto = storage.getItem(CHAVE_CONFIG);
    } catch {
      return clonarConfig(CONFIG_PADRAO);
    }
    if (bruto === null || bruto.trim() === "") return clonarConfig(CONFIG_PADRAO);
    try {
      const dados = JSON.parse(bruto);
      if (dados === null || typeof dados !== "object" || Array.isArray(dados)) {
        return clonarConfig(CONFIG_PADRAO);
      }
      return aplicarPatch(CONFIG_PADRAO, dados);
    } catch {
      return clonarConfig(CONFIG_PADRAO);
    }
  }
  function salvarConfig(storage, config) {
    if (!storage) return false;
    try {
      storage.setItem(CHAVE_CONFIG, JSON.stringify(config));
      return true;
    } catch {
      return false;
    }
  }
  function decidirAutoPano(estado, config) {
    if (config.auto.pin !== true) return { acao: "skip", motivo: "auto.pin desligado" };
    if (estado?.temCoordenada === false) return { acao: "skip", motivo: "sem coordenada" };
    if (config.auto.only_move === true) {
      const modo = typeof estado?.modo === "string" ? estado.modo.trim().toLowerCase() : "";
      if (modo === "") return { acao: "skip", motivo: "only_move: modo ausente" };
      if (modo !== "move") return { acao: "skip", motivo: `only_move: modo "${modo}"` };
    }
    return {
      acao: "auto-pin",
      motivo: config.auto.only_move === true ? "only_move: modo move" : "pin habilitado"
    };
  }
  function podeDispararAuto(estado, config, panoId) {
    if (config.auto.pin !== true) return { acao: "skip", motivo: "auto.pin desligado no disparo" };
    if (panoId !== null && estado?.panoId !== panoId) {
      return { acao: "skip", motivo: "pano mudou antes do disparo" };
    }
    return decidirAutoPano(estado, config);
  }
  function calcularAtrasoMs(config, aleatorio = Math.random) {
    const base = normalizarSlider(config.auto.delay, 50, 3e3, 50) ?? 400;
    const jitter = normalizarSlider(config.auto.jitter, 0, 500, 10) ?? 0;
    let r = 0;
    try {
      r = aleatorio();
    } catch {
      r = 0;
    }
    const fator = Number.isFinite(r) ? Math.min(1, Math.max(0, r)) : 0;
    return Math.max(0, Math.round(base + jitter * fator));
  }
  function montarPedidoAuto(lat, lng, panoId, config) {
    return { lat, lng, submit: config.auto.submit === true, panoId };
  }
  var RAIO_TERRA_M = 63710088e-1;
  var LAT_MAX_MERCATOR = 85.05112878;
  var ESCALA_MUNDO_BASE_PX = 256 * 512;
  function rad(graus) {
    return graus * Math.PI / 180;
  }
  function normalizarLng(lng) {
    if (!Number.isFinite(lng)) return 0;
    return ((lng + 180) % 360 + 360) % 360 - 180;
  }
  function escalaMundoPx(zoom) {
    const z = Number.isFinite(zoom) ? Math.min(6, Math.max(1, zoom)) : 1;
    return ESCALA_MUNDO_BASE_PX * 2 ** z;
  }
  function haversineM(a, b2) {
    const dLat = rad(b2.lat - a.lat);
    const dLng = rad(normalizarLng(b2.lng - a.lng));
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b2.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * RAIO_TERRA_M * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function xMundo(lng, escala) {
    return (normalizarLng(lng) + 180) / 360 * escala;
  }
  function yMundo(lat, escala) {
    const phi = rad(Math.min(LAT_MAX_MERCATOR, Math.max(-LAT_MAX_MERCATOR, lat)));
    return (1 - Math.log(Math.tan(Math.PI / 4 + phi / 2)) / Math.PI) / 2 * escala;
  }
  function projetarMercator(lat, lng, opcoes) {
    const escala = escalaMundoPx(opcoes.zoom);
    const xc = xMundo(opcoes.centroLng, escala);
    const yc = yMundo(opcoes.centroLat, escala);
    let dx = xMundo(lng, escala) - xc;
    if (dx > escala / 2) dx -= escala;
    else if (dx < -escala / 2) dx += escala;
    return {
      x: opcoes.largura / 2 + dx,
      y: opcoes.altura / 2 + (yMundo(lat, escala) - yc)
    };
  }
  function formatarCoord(lat, lng, decimals = 5) {
    const d = normalizarDecimais(decimals) ?? 5;
    const fmt = (v) => {
      if (!Number.isFinite(v)) return "\u2014";
      const limite = 0.5 * 10 ** -d;
      const limpo = Math.abs(v) < limite ? 0 : v;
      return limpo.toFixed(d);
    };
    return `${fmt(lat)}, ${fmt(lng)}`;
  }
  function formatarDistancia(m) {
    if (typeof m !== "number" || !Number.isFinite(m) || m < 0) return "\u2014";
    if (m < 999.5) return `${Math.round(m)} m`;
    const km = m / 1e3;
    return km < 100 ? `${km.toFixed(2)} km` : `${km.toFixed(1)} km`;
  }
  function truncarPanoId(panoId, inicio = 8, fim = 4) {
    if (typeof panoId !== "string" || panoId.trim() === "") return "\u2014";
    const p = panoId.trim();
    if (p.length <= inicio + fim + 1) return p;
    return `${p.slice(0, inicio)}\u2026${p.slice(-fim)}`;
  }
  function formatarLatencia(ms) {
    if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return "\u2014";
    return `${Math.round(ms)} ms`;
  }
  function rotuloFonte(fonte) {
    switch (fonte) {
      case "keyless-rpc":
        return "keyless";
      case "manual":
        return "manual";
      case "cache":
        return "cache";
      default:
        return "\u2014";
    }
  }
  function confiancaDe(fonte) {
    return fonte === "manual" ? 0.5 : 0.9;
  }
  var CAPACIDADE_HISTORICO = 50;
  function entradaHistorico(parcial = {}, agora = /* @__PURE__ */ new Date()) {
    return {
      ts: parcial.ts ?? agora.toISOString(),
      panoId: parcial.panoId ?? null,
      rodada: parcial.rodada ?? null,
      lat: parcial.lat ?? null,
      lng: parcial.lng ?? null,
      fonte: parcial.fonte ?? null,
      confianca: parcial.confianca ?? null,
      latencia_ms: parcial.latencia_ms ?? null,
      erro: parcial.erro ?? null,
      palpite: parcial.palpite ? { lat: parcial.palpite.lat, lng: parcial.palpite.lng } : null,
      distancia_m: parcial.distancia_m ?? null,
      auto: parcial.auto ?? null,
      motivo: parcial.motivo ?? null
    };
  }
  var _itens;
  var Historico = class {
    constructor() {
      __privateAdd(this, _itens, []);
    }
    adicionar(entrada) {
      __privateGet(this, _itens).push(entrada);
      if (__privateGet(this, _itens).length > CAPACIDADE_HISTORICO) {
        __privateGet(this, _itens).splice(0, __privateGet(this, _itens).length - CAPACIDADE_HISTORICO);
      }
    }
    listar() {
      return __privateGet(this, _itens).map((e) => ({
        ...e,
        palpite: e.palpite ? { lat: e.palpite.lat, lng: e.palpite.lng } : null
      }));
    }
    get tamanho() {
      return __privateGet(this, _itens).length;
    }
    limpar() {
      __privateGet(this, _itens).length = 0;
    }
    exportarJsonl() {
      if (__privateGet(this, _itens).length === 0) return "";
      return `${__privateGet(this, _itens).map((e) => JSON.stringify(e)).join("\n")}
`;
    }
  };
  _itens = new WeakMap();
  function criarEstado(agora = /* @__PURE__ */ new Date()) {
    return {
      ativo: true,
      morto: false,
      status: "aguardando",
      pano: null,
      resposta: null,
      palpite: null,
      pistas: null,
      ia: null,
      contadores: {
        eventos: 0,
        panos: 0,
        ok: 0,
        erro: 0,
        autoPins: 0,
        errosInternos: 0
      },
      ultimaAuto: null,
      iniciadoEm: agora.toISOString()
    };
  }
  function clonarEstado(estado) {
    return {
      ...estado,
      pano: estado.pano ? { ...estado.pano } : null,
      resposta: estado.resposta ? { ...estado.resposta } : null,
      palpite: estado.palpite ? { ...estado.palpite } : null,
      pistas: estado.pistas ? {
        ...estado.pistas,
        candidatos: estado.pistas.candidatos.map((c) => ({ ...c, motivos: [...c.motivos] })),
        idiomas: estado.pistas.idiomas.map((i) => ({ ...i })),
        tlds: [...estado.pistas.tlds],
        telefones: [...estado.pistas.telefones],
        placas: [...estado.pistas.placas],
        evidencias: estado.pistas.evidencias.map((e) => ({ ...e }))
      } : null,
      ia: estado.ia ? { ...estado.ia, candidatos: estado.ia.candidatos.map((c) => ({ ...c })) } : null,
      contadores: { ...estado.contadores },
      ultimaAuto: estado.ultimaAuto ? { ...estado.ultimaAuto } : null
    };
  }
  function inteiroNaoNegativo(v) {
    if (typeof v !== "number" || !Number.isFinite(v)) return null;
    const n = Math.trunc(v);
    return n >= 0 ? n : null;
  }
  function coordenadaValida(lat, lng) {
    return typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
  }
  function sanitizarPano(entrada, agora = /* @__PURE__ */ new Date()) {
    if (entrada === null || typeof entrada !== "object" || Array.isArray(entrada)) return null;
    const e = entrada;
    const panoId = typeof e.panoId === "string" ? e.panoId.trim() : "";
    if (panoId === "" || panoId.length > 256) return null;
    return {
      panoId,
      rodada: inteiroNaoNegativo(e.rodada),
      total: inteiroNaoNegativo(e.total),
      modo: texto(e.modo),
      url: typeof e.url === "string" ? e.url.slice(0, 2048) : null,
      ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : agora.toISOString()
    };
  }
  var ERROS_CONHECIDOS = /* @__PURE__ */ new Set([
    "OVER_QUERY_LIMIT",
    "NOT_FOUND",
    "TIMEOUT",
    "BAD_PANOID",
    "UPSTREAM"
  ]);
  function erroConhecido(v) {
    if (typeof v !== "string") return null;
    const t2 = v.trim().toUpperCase();
    return ERROS_CONHECIDOS.has(t2) ? t2 : null;
  }
  var ONDE_MAX_CHARS = 120;
  function sanitizarOnde(v) {
    if (typeof v !== "string") return null;
    const limpo = v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, " ").replace(/[\uE000-\uF8FF]/g, " ").replace(/[\u{F0000}-\u{FFFFD}]/gu, " ").replace(/\s+/g, " ").trim();
    if (limpo === "") return null;
    return limpo.length > ONDE_MAX_CHARS ? limpo.slice(0, ONDE_MAX_CHARS).trimEnd() : limpo;
  }
  function sanitizarResposta(entrada, agora = /* @__PURE__ */ new Date()) {
    const e = entrada !== null && typeof entrada === "object" && !Array.isArray(entrada) ? entrada : {};
    const okBruto = e.ok === true;
    const lat = typeof e.lat === "number" && Number.isFinite(e.lat) && e.lat >= -90 && e.lat <= 90 ? e.lat : null;
    const lng = typeof e.lng === "number" && Number.isFinite(e.lng) && e.lng >= -180 && e.lng <= 180 ? e.lng : null;
    const ok = okBruto && lat !== null && lng !== null;
    const fonte = normalizarFonte(e.fonte) ?? (ok ? "keyless-rpc" : null);
    const confBruta = typeof e.confianca === "number" && Number.isFinite(e.confianca) ? Math.min(1, Math.max(0, e.confianca)) : null;
    const confianca = ok ? confBruta ?? confiancaDe(fonte) : null;
    const latencia = typeof e.latencia_ms === "number" && Number.isFinite(e.latencia_ms) && e.latencia_ms >= 0 ? Math.round(e.latencia_ms) : null;
    const paisBruto = typeof e.pais === "string" ? e.pais.trim().toUpperCase() : "";
    const pais = /^[A-Z]{2}$/.test(paisBruto) ? paisBruto : null;
    const onde = sanitizarOnde(e.onde);
    const cache = e.cache === "hit" || e.cache === "miss" ? e.cache : null;
    const erroReveal = typeof e.erro_vs_reveal_m === "number" && Number.isFinite(e.erro_vs_reveal_m) && e.erro_vs_reveal_m >= 0 ? e.erro_vs_reveal_m : null;
    return {
      ok,
      lat: ok ? lat : null,
      lng: ok ? lng : null,
      fonte,
      confianca,
      latencia_ms: latencia,
      erro: ok ? null : erroConhecido(e.erro) ?? "UPSTREAM",
      pais,
      onde,
      cache,
      erro_vs_reveal_m: erroReveal,
      ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : agora.toISOString()
    };
  }
  function sanitizarPalpite(entrada, agora = /* @__PURE__ */ new Date()) {
    const e = entrada !== null && typeof entrada === "object" && !Array.isArray(entrada) ? entrada : {};
    if (!coordenadaValida(e.lat, e.lng)) return null;
    return {
      lat: e.lat,
      lng: e.lng,
      auto: e.auto === true,
      ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : agora.toISOString()
    };
  }
  function sanitizarIa(entrada, agora = /* @__PURE__ */ new Date()) {
    if (entrada === null || typeof entrada !== "object" || Array.isArray(entrada)) return null;
    const e = entrada;
    const okBruto = e.ok === true;
    const candidatos = [];
    if (okBruto && Array.isArray(e.candidatos)) {
      for (const bruto of e.candidatos) {
        if (candidatos.length >= 5) break;
        if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) continue;
        const c = bruto;
        if (!coordenadaValida(c.lat, c.lng)) continue;
        const prob = typeof c.prob === "number" && Number.isFinite(c.prob) ? Math.min(1, Math.max(0, c.prob)) : 0;
        if (!(prob > 0)) continue;
        const paisBruto = typeof c.pais === "string" ? c.pais.trim().toUpperCase() : "";
        const pais = /^[A-Z]{2}$/.test(paisBruto) ? paisBruto : null;
        candidatos.push({ lat: c.lat, lng: c.lng, prob, pais });
      }
      candidatos.sort((a, b2) => b2.prob - a.prob);
    }
    const ok = okBruto && candidatos.length > 0;
    const erroBruto = typeof e.erro === "string" ? e.erro.trim().slice(0, 120) : "";
    if (!ok && !okBruto && erroBruto === "") return null;
    if (!ok && okBruto) {
      return {
        ok: false,
        candidatos: [],
        erro: "sem-candidatos",
        duracao_ms: duracaoMsValida(e.duracao_ms),
        modelo: typeof e.modelo === "string" && e.modelo.trim() !== "" ? e.modelo.trim().slice(0, 60) : "geoclip",
        ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : agora.toISOString()
      };
    }
    return {
      ok,
      candidatos: ok ? candidatos : [],
      erro: ok ? null : erroBruto || "ia-falhou",
      duracao_ms: duracaoMsValida(e.duracao_ms),
      modelo: typeof e.modelo === "string" && e.modelo.trim() !== "" ? e.modelo.trim().slice(0, 60) : "geoclip",
      ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : agora.toISOString()
    };
  }
  function duracaoMsValida(v) {
    return typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : null;
  }
  function reduzirPano(estado, pano, locOn) {
    const c = estado.contadores;
    return {
      ...estado,
      status: locOn ? "resolvendo" : "aguardando",
      pano,
      resposta: null,
      palpite: null,
      pistas: null,
      ia: null,
      ultimaAuto: null,
      contadores: { ...c, eventos: c.eventos + 1, panos: c.panos + 1 }
    };
  }
  function reduzirPistas(estado, pistas) {
    return { ...estado, pistas };
  }
  function reduzirIa(estado, ia) {
    return { ...estado, ia };
  }
  function reduzirResposta(estado, resposta) {
    const c = estado.contadores;
    const efetiva = resposta.ok && resposta.onde === null && estado.resposta?.ok === true && estado.resposta.onde !== null ? { ...resposta, onde: estado.resposta.onde } : resposta;
    return {
      ...estado,
      status: efetiva.ok ? "ok" : "erro",
      resposta: efetiva,
      contadores: {
        ...c,
        eventos: c.eventos + 1,
        ok: c.ok + (efetiva.ok ? 1 : 0),
        erro: c.erro + (efetiva.ok ? 0 : 1)
      }
    };
  }
  function reduzirOnde(estado, panoId, textoBruto) {
    if (!estado.ativo || estado.morto) return null;
    const atual = estado.pano?.panoId ?? null;
    if (atual === null || typeof panoId !== "string" || panoId.trim() !== atual) return null;
    if (estado.resposta === null || !estado.resposta.ok) return null;
    const texto3 = sanitizarOnde(textoBruto);
    if (texto3 === null || estado.resposta.onde === texto3) return null;
    return { ...estado, resposta: { ...estado.resposta, onde: texto3 } };
  }
  function respostaAceitavel(estado, resposta) {
    const bruto = resposta?.panoId;
    const informado = typeof bruto === "string" && bruto.trim() !== "" ? bruto.trim().slice(0, 256) : null;
    const atual = estado.pano?.panoId ?? null;
    if (informado !== null) {
      if (atual === null || informado !== atual) return "stale";
    } else if (atual === null) {
      return "ignorada";
    }
    if (estado.resposta?.ok === true) return "duplicada";
    return "aceitar";
  }
  function reduzirPalpite(estado, palpite) {
    const c = estado.contadores;
    return {
      ...estado,
      palpite,
      contadores: { ...c, eventos: c.eventos + 1 }
    };
  }
  function distanciaPalpiteM(estado) {
    const r = estado.resposta;
    const p = estado.palpite;
    if (!r || !r.ok || r.lat === null || r.lng === null || !p) return null;
    return haversineM({ lat: r.lat, lng: r.lng }, { lat: p.lat, lng: p.lng });
  }
  function registrarAuto(estado, acao, motivo, agora = /* @__PURE__ */ new Date()) {
    return { ...estado, ultimaAuto: { acao, motivo, ts: agora.toISOString() } };
  }
  function registrarPin(estado) {
    return {
      ...estado,
      contadores: { ...estado.contadores, autoPins: estado.contadores.autoPins + 1 }
    };
  }
  function registrarFrame(estado) {
    return {
      ...estado,
      contadores: { ...estado.contadores, eventos: estado.contadores.eventos + 1 }
    };
  }
  function registrarErroInterno(estado) {
    return {
      ...estado,
      contadores: { ...estado.contadores, errosInternos: estado.contadores.errosInternos + 1 }
    };
  }
  function aplicarKill(estado) {
    return { ...estado, ativo: false, morto: true };
  }
  function montarLinhasHud(estado, config) {
    const lang = config.cfg.lang ?? "pt";
    const pano = estado.pano;
    const r = estado.resposta;
    const pais = config.loc.country ? r?.pais ?? "\u2014" : "\u2014";
    if (lang !== "pt") {
      const linha12 = t(lang, "hud.linha1", {
        pano: truncarPanoId(pano?.panoId ?? null),
        rodada: pano?.rodada ?? "\u2014",
        total: pano?.total ?? "\u2014",
        pais
      });
      let linha22;
      if (config.loc.on !== true) linha22 = t(lang, "hud.off");
      else if (!pano) linha22 = t(lang, "hud.aguardando");
      else if (estado.status === "resolvendo") linha22 = t(lang, "hud.resolvendo", { pano: truncarPanoId(pano.panoId) });
      else if (estado.status === "erro" || r !== null && !r.ok) {
        linha22 = t(lang, "hud.erro", { erro: r?.erro ?? "UPSTREAM", latencia: formatarLatencia(r?.latencia_ms ?? null) });
      } else if (estado.status === "ok" && r?.ok && r.lat !== null && r.lng !== null) {
        const partes = [
          formatarCoord(r.lat, r.lng, config.loc.decimals),
          rotuloFonte(r.fonte),
          formatarLatencia(r.latencia_ms),
          t(lang, "hud.conf", { v: (r.confianca ?? confiancaDe(r.fonte)).toFixed(2) })
        ];
        if (r.cache === "hit") partes.push(t(lang, "hud.cacheHit"));
        if (config.loc.country === true && typeof r.onde === "string" && r.onde !== "") {
          partes.push(t(lang, "hud.onde", { onde: r.onde }));
        }
        linha22 = partes.join(" \xB7 ");
      } else linha22 = t(lang, "hud.aguardando");
      linha22 += sufixoPistasHud(estado, lang);
      return { linha1: linha12, linha2: linha22 };
    }
    const linha1 = `PANO ${truncarPanoId(pano?.panoId ?? null)} \xB7 RODADA ${pano?.rodada ?? "\u2014"}/${pano?.total ?? "\u2014"} \xB7 PAIS ${pais}`;
    let linha2;
    if (config.loc.on !== true) {
      linha2 = "locator off \xB7 F3 liga \xB7 F4 HUD";
    } else if (!pano) {
      linha2 = "aguardando pano";
    } else if (estado.status === "resolvendo") {
      linha2 = `resolvendo ${truncarPanoId(pano.panoId)}\u2026`;
    } else if (estado.status === "erro" || r !== null && !r.ok) {
      linha2 = `ERRO ${r?.erro ?? "UPSTREAM"} \xB7 ${formatarLatencia(r?.latencia_ms ?? null)}`;
    } else if (estado.status === "ok" && r?.ok && r.lat !== null && r.lng !== null) {
      const partes = [
        formatarCoord(r.lat, r.lng, config.loc.decimals),
        rotuloFonte(r.fonte),
        formatarLatencia(r.latencia_ms),
        `conf ${(r.confianca ?? confiancaDe(r.fonte)).toFixed(2)}`
      ];
      if (r.cache === "hit") partes.push("cache hit");
      if (config.loc.country === true && typeof r.onde === "string" && r.onde !== "") {
        partes.push(`ONDE ${r.onde}`);
      }
      linha2 = partes.join(" \xB7 ");
    } else {
      linha2 = "aguardando pano";
    }
    linha2 += sufixoPistasHud(estado, lang);
    return { linha1, linha2 };
  }
  function sufixoPistasHud(estado, lang) {
    const partes = [];
    const p = estado.pistas;
    if (p !== null && p.candidatos.length > 0) {
      partes.push(t(lang, "hud.pistasOcrBase", { v: resumoPistas(p) }));
    }
    const ia = estado.ia;
    if (ia !== null && ia.ok && ia.candidatos.length > 0) {
      const top = ia.candidatos[0];
      if (top) {
        partes.push(t(lang, "hud.pistasIa", { pct: Math.round(top.prob * 100) }));
      }
    }
    return partes.length > 0 ? ` \xB7 ${partes.join(" \xB7 ")}` : "";
  }
  function resumoContadores(estado, lang = "pt") {
    const c = estado.contadores;
    if (lang !== "pt") {
      return t(lang, "hud.contadores", {
        eventos: c.eventos,
        panos: c.panos,
        ok: c.ok,
        erro: c.erro,
        autoPins: c.autoPins,
        errosInternos: c.errosInternos
      });
    }
    return `eventos ${c.eventos} \xB7 panos ${c.panos} \xB7 ok ${c.ok} \xB7 erro ${c.erro} \xB7 auto-pins ${c.autoPins} \xB7 erros internos ${c.errosInternos}`;
  }
  var PRESETS = [
    {
      id: "legit",
      rotulo: "Legit",
      subtitulo: "Jogo normal",
      descricao: "Perfil padr\xE3o: overlay, HUD e mini-mapa ligados; voc\xEA marca e confirma o palpite. Sem auto-pin, humanizer, autoplay ou emojis.",
      patch: {
        auto: { pin: false, submit: false, only_move: true, delay: 400, jitter: 120 },
        human: {
          on: false,
          perfil: "auto",
          offset: true,
          mouse: true,
          actions: true,
          max_daily: 30,
          range: "off",
          range_min: 3500,
          range_max: 4700,
          janela_inicio: 0,
          janela_fim: 24,
          fadiga_apos: 10,
          max_derrotas: 3,
          pausa_min: 15,
          pausa_max: 45,
          pausa_longa_min: 60,
          pausa_longa_max: 180,
          pausa_longa_apos: 5
        },
        play: { on: false, mode: "solo", requeue: true, max_hour: 10, cooldown_s: 60, max_loss: 3, legit: false, legit_mode: "vitorias", legit_cada: 3 },
        custom: { on: false, mode: "espelhar", chance: 50, cooldown_s: 20 },
        diag: { frames: false }
      }
    },
    {
      id: "auto-pin",
      rotulo: "Auto-pin",
      subtitulo: "Marca + GUESS",
      descricao: "Overlay + auto-pin: o HUD resolve o pano, marca o palpite e clica GUESS para voc\xEA (humanizer auto, sem autoplay nem emojis).",
      patch: {
        auto: { pin: true, submit: true, only_move: true, delay: 400, jitter: 120 },
        human: {
          on: true,
          perfil: "auto",
          offset: true,
          mouse: true,
          actions: true,
          max_daily: 30,
          range: "off",
          range_min: 3500,
          range_max: 4700,
          janela_inicio: 0,
          janela_fim: 24,
          fadiga_apos: 10,
          max_derrotas: 3,
          pausa_min: 15,
          pausa_max: 45,
          pausa_longa_min: 60,
          pausa_longa_max: 180,
          pausa_longa_apos: 5
        },
        play: { on: false, mode: "solo", requeue: true, max_hour: 10, cooldown_s: 60, max_loss: 3, legit: false, legit_mode: "vitorias", legit_cada: 3 },
        custom: { on: false, mode: "espelhar", chance: 50, cooldown_s: 20 },
        diag: { frames: false }
      }
    },
    {
      id: "autoplay-solo",
      rotulo: "Autoplay solo",
      subtitulo: "Fila Quickplay",
      descricao: "Auto-pin + humanizer, fila Quickplay solo (6/h, cooldown 10 s, para ap\xF3s 3 derrotas) e emojis CUSTOM.",
      patch: {
        auto: { pin: true, submit: true, only_move: true, delay: 400, jitter: 120 },
        human: {
          on: true,
          perfil: "auto",
          offset: true,
          mouse: true,
          actions: true,
          max_daily: 30,
          range: "off",
          range_min: 3500,
          range_max: 4700,
          janela_inicio: 0,
          janela_fim: 24,
          fadiga_apos: 10,
          max_derrotas: 3,
          pausa_min: 15,
          pausa_max: 45,
          pausa_longa_min: 60,
          pausa_longa_max: 180,
          pausa_longa_apos: 5
        },
        play: { on: true, mode: "solo", requeue: true, max_hour: 6, cooldown_s: 10, max_loss: 3, legit: false, legit_mode: "vitorias", legit_cada: 3 },
        custom: { on: true, mode: "espelhar", chance: 50, cooldown_s: 20 },
        diag: { frames: false }
      }
    },
    {
      id: "competitive",
      rotulo: "Competitivo",
      subtitulo: "Ranqueado (opt-in)",
      descricao: "Competitive Solo/Team: auto-pin + humanizer, fila ranqueada com requeue (3/h, cooldown 60 s, para ap\xF3s 3 derrotas). Exige assinatura e confirma\xE7\xE3o.",
      patch: {
        auto: { pin: true, submit: true, only_move: true, delay: 400, jitter: 120 },
        human: {
          on: true,
          perfil: "auto",
          offset: true,
          mouse: true,
          actions: true,
          max_daily: 30,
          range: "off",
          range_min: 3500,
          range_max: 4700,
          janela_inicio: 0,
          janela_fim: 24,
          fadiga_apos: 10,
          max_derrotas: 3,
          pausa_min: 15,
          pausa_max: 45,
          pausa_longa_min: 60,
          pausa_longa_max: 180,
          pausa_longa_apos: 5
        },
        play: { on: true, mode: "competitive", requeue: true, max_hour: 3, cooldown_s: 60, max_loss: 3, legit: false, legit_mode: "vitorias", legit_cada: 3 },
        custom: { on: false, mode: "espelhar", chance: 50, cooldown_s: 20 },
        diag: { frames: false }
      }
    }
  ];
  var ALIASES_PRESET = {
    manual: "legit",
    recomendado: "auto-pin"
  };
  function resolverIdPreset(id) {
    if (PRESETS.some((p) => p.id === id)) return id;
    return ALIASES_PRESET[id] ?? null;
  }
  function aplicarPreset(config, id) {
    const preset = PRESETS.find((p) => p.id === resolverIdPreset(id));
    if (!preset) return clonarConfig(config);
    return aplicarPatch(CONFIG_PADRAO, {
      ...preset.patch,
      cfg: {
        hotkey: config.cfg.hotkey,
        kill: config.cfg.kill,
        stealth: config.cfg.stealth,
        streamer: config.cfg.streamer,
        injecao: config.cfg.injecao !== false,
        card: config.cfg.card !== false,
        lang: config.cfg.lang ?? "pt"
      }
    });
  }
  function presetCombina(config, preset) {
    for (const [secao, valores] of Object.entries(preset.patch)) {
      if (valores === null || typeof valores !== "object" || Array.isArray(valores)) continue;
      const atual = config[secao];
      if (atual === void 0 || atual === null) return false;
      for (const [chave, esperado] of Object.entries(valores)) {
        if (atual[chave] !== esperado) return false;
      }
    }
    return true;
  }
  function detectarPreset(config) {
    for (const preset of PRESETS) {
      if (presetCombina(config, preset)) return preset.id;
    }
    return null;
  }
  var BLOCOS_PAINEL = [
    {
      id: "resolver",
      rotulo: "Resolver",
      abas: ["locator", "mapa"],
      descricao: "Resolve o pano pela rota keyless e mostra HUD e mini-mapa.",
      basicos: ["loc.on", "loc.hud", "map.marker", "map.line", "map.dist", "map.zoom", "map.style"]
    },
    {
      id: "auto",
      rotulo: "AUTO",
      abas: ["auto"],
      descricao: "Marca o palpite resolvido e, se ligado, clica GUESS.",
      basicos: ["auto.pin", "auto.submit"]
    },
    {
      id: "humanizer",
      rotulo: "Humanizer",
      abas: ["human"],
      descricao: "Timing, offset espacial, mouse e pan/zoom humanos.",
      basicos: ["human.on", "human.perfil"]
    },
    {
      id: "autoplay",
      rotulo: "Autoplay",
      abas: ["play"],
      descricao: "Fila Quickplay solo/team com requeue, cooldown e guardrails.",
      basicos: ["play.on", "play.mode"]
    },
    {
      id: "custom",
      rotulo: "CUSTOM",
      abas: ["custom"],
      descricao: "Emojis no chat da partida: espelhar o oponente, mandar GG ou aleat\xF3rio.",
      basicos: ["custom.on", "custom.mode"]
    }
  ];
  var CONTROLES_BASICOS = BLOCOS_PAINEL.flatMap((b2) => [...b2.basicos]);
  var ABAS_AVANCADAS = ["diag", "cfg"];
  function controleEhBasico(id) {
    return CONTROLES_BASICOS.includes(id);
  }
  var TOOLTIPS_CONTROLES = {
    "loc.on": "Resolve automaticamente o panoId da rodada pela rota keyless (F3 liga/desliga).",
    "loc.source": "Fonte da resolu\xE7\xE3o: keyless-rpc \xE9 a \xFAnica fonte de rede (GetMetadata sem API key); manual e cache s\xE3o indicadores locais.",
    "loc.cache": "Guarda a coordenada resolvida por panoId no cache local e reutiliza dentro do TTL.",
    "loc.ttl": "Tempo de validade do cache por panoId, em horas (1\u2013168).",
    "loc.confirm": "Confirma o pano no HUD quando h\xE1 coordenada resolvida.",
    "loc.hud": "Mostra ou esconde o HUD do pano no canto superior esquerdo (F4).",
    "loc.decimals": "Casas decimais exibidas nas coordenadas (4, 5 ou 6).",
    "loc.country": "Mostra o pa\xEDs e o r\xF3tulo ONDE (quando dispon\xEDvel) no HUD e no resumo.",
    "map.marker": "Desenha os marcadores de real e palpite no mini-mapa.",
    "map.line": "Liga real e palpite com uma linha tracejada no mini-mapa.",
    "map.dist": "Mostra a dist\xE2ncia haversine entre palpite e local real no mini-mapa.",
    "map.zoom": "Zoom do mini-mapa (1 = continente, 6 = quarteir\xE3o).",
    "map.style": "Estilo do marcador: pin, circle ou crosshair.",
    "auto.pin": "Marca o palpite no mapa com a coordenada resolvida assim que a resposta chega.",
    "auto.submit": "Enviar palpite: clica GUESS automaticamente depois de marcar o palpite (desligado = s\xF3 marca).",
    "auto.only_move": "S\xF3 age em rodadas do tipo Move; desligado permite agir em No Move e NMPZ.",
    "auto.delay": "Atraso base antes de marcar o palpite, em milissegundos (50\u20133000).",
    "auto.jitter": "Varia\xE7\xE3o aleat\xF3ria somada ao atraso, em milissegundos (0\u2013500).",
    "human.on": "Ativa o Humanizer: timing, offset espacial, mouse B\xE9zier e pan/zoom humanos.",
    "human.perfil": "Perfil do humanizer: auto escolhe pelo tipo de rodada; move/nomove/nmpz for\xE7am o modo.",
    "human.offset": "Desloca o palpite em metros (nunca 0 m) conforme o perfil, com cauda rara.",
    "human.mouse": "Move o mouse em curva B\xE9zier com overshoot e micro-pausas.",
    "human.actions": "Faz pan/zoom/drag no street view conforme o tipo de rodada.",
    "human.max_daily": "Limite de partidas por dia com o humanizer ligado (1\u2013200).",
    "human.range": "Range de score plaus\xEDvel por rodada: off (offset por perfil), alto (4300\u20134800), medio (2800\u20134300), baixo (1000\u20132800) ou custom; o alvo de score vira dist\xE2ncia no mapa.",
    "human.range_min": "Score m\xEDnimo do Range custom (0\u20135000, passo 50). Editar um slider ajusta o outro para manter min \u2264 max e troca o Range para custom.",
    "human.range_max": "Score m\xE1ximo do Range custom (0\u20135000, passo 50). Editar um slider ajusta o outro para manter min \u2264 max e troca o Range para custom.",
    "human.janela_inicio": "In\xEDcio da janela de hor\xE1rio permitida em horas UTC (0\u201324); com fim \u2264 in\xEDcio a janela fica desligada (24 h).",
    "human.janela_fim": "Fim da janela de hor\xE1rio permitida em horas UTC (0\u201324); fora dela a sess\xE3o pausa.",
    "human.fadiga_apos": "Depois de N partidas no dia, as pausas entre partidas crescem at\xE9 1,5\xD7 (0 desliga).",
    "human.max_derrotas": "A sess\xE3o para ap\xF3s N derrotas seguidas (1\u201310).",
    "human.pausa_min": "Pausa m\xEDnima entre partidas, em segundos (0\u2013600).",
    "human.pausa_max": "Pausa m\xE1xima entre partidas, em segundos (0\u2013600).",
    "human.pausa_longa_min": "Pausa longa m\xEDnima a cada N partidas, em segundos (0\u20131800).",
    "human.pausa_longa_max": "Pausa longa m\xE1xima a cada N partidas, em segundos (0\u20131800).",
    "human.pausa_longa_apos": "A cada N partidas a sess\xE3o adiciona uma pausa longa (1\u201350).",
    "play.on": "Liga o Autoplay Quickplay no Core; o host precisa ser iniciado com --autoplay (-Auto) para a fila rodar.",
    "play.mode": "Modo da fila: solo (Quickplay solo), team (Team Duels 2v2), daily (Daily Challenge gratis, uma vez por dia) ou competitive (Duels ranqueados, opt-in, 3 duelos com PLAY NEXT DUEL).",
    "play.requeue": "Ap\xF3s a tela de resultado, espera o cooldown e clica em Play again.",
    "play.max_hour": "Teto de partidas conclu\xEDdas na \xFAltima hora; ao atingir, para com limite-hora.",
    "play.cooldown_s": "Espera em segundos ap\xF3s uma nova tela de resultado antes do requeue.",
    "play.max_loss": "Para ap\xF3s N derrotas seguidas (0 desliga).",
    "play.legit": "Modo legit (s\xF3 Quickplay solo): cede 1 partida por ciclo com palpites errados (1500\u20134500 km do alvo), mantendo humanizer, mouse e GUESS normais. Sem efeito no modo team.",
    "play.legit_mode": "Como contar o ciclo do modo legit: por vit\xF3rias (cede ap\xF3s N vit\xF3rias) ou por partidas (cede a N-\xE9sima partida).",
    "play.legit_cada": "Tamanho do ciclo do modo legit: N vit\xF3rias ou N partidas at\xE9 ceder uma (1\u201320).",
    "custom.on": "Reage no chat da partida com emojis (aba CUSTOM); desligado por padr\xE3o, ligado pelo preset Autoplay solo e por -Auto.",
    "custom.mode": "Como escolher o emoji: espelhar (mesmo emoji do oponente), gg (sempre :gg:) ou aleat\xF3rio entre os slots dispon\xEDveis.",
    "custom.chance": "Probabilidade de reagir a cada mensagem do oponente, em porcentagem (0\u2013100).",
    "custom.cooldown_s": "Espera m\xEDnima entre rea\xE7\xF5es no chat, em segundos (5\u2013120).",
    "diag.frames": "Registra frames de rede recebidos no diagn\xF3stico (uso t\xE9cnico).",
    "diag.export": "Baixa o hist\xF3rico em JSONL (ou copia para a \xE1rea de transfer\xEAncia).",
    "diag.sel": "Lista bot\xF5es, canvas e data-testid da p\xE1gina no diagn\xF3stico.",
    "diag.version": "Mostra as 4 vers\xF5es medidas do app e o sha256 do app.asar.",
    "cfg.hotkey": "Atalho que abre e fecha o painel (padr\xE3o RShift).",
    "cfg.kill": "Atalho do kill switch: remove o overlay e para o Core (padr\xE3o F9).",
    "cfg.stealth": "N\xE3o escreve logs do Core no console quando ligado.",
    "cfg.streamer": "Modo streamer: esconde HUD e painel e limpa a tela para transmiss\xE3o (host usa --streamer).",
    "cfg.injecao": "Inje\xE7\xE3o profunda: hooks de main world (WS/fetch/XHR/maps), Fetch.enable e envio WS do host; desligada mant\xE9m overlay, auto-pin e resolu\xE7\xE3o keyless sem hooks (host usa --no-injecao).",
    "cfg.card": "Card do pa\xEDs no HUD: mostra tier, continente, placas, dire\xE7\xE3o, bollards e dica de ouro do pa\xEDs resolvido; oculto no modo streamer.",
    "cfg.reset": "Volta todas as prefer\xEAncias aos padr\xF5es e salva no localStorage."
  };
  function dicaControle(id) {
    return TOOLTIPS_CONTROLES[id] ?? "";
  }
  function textoDicaHud(config) {
    const hotkey = rotuloTecla(config?.cfg.hotkey ?? "RSHIFT");
    const kill = rotuloTecla(config?.cfg.kill ?? "F9");
    const lang = config?.cfg.lang ?? "pt";
    if (lang !== "pt") return t(lang, "hud.dica", { hotkey, kill });
    return `${hotkey} painel \xB7 F7 pausa \xB7 ${kill} desliga`;
  }
  function dicaPendente(storage) {
    if (!storage) return true;
    try {
      return storage.getItem(CHAVE_DICA) !== "1";
    } catch {
      return true;
    }
  }
  function marcarDicaVista(storage) {
    if (!storage) return false;
    try {
      storage.setItem(CHAVE_DICA, "1");
      return true;
    } catch {
      return false;
    }
  }
  function onboardingPendente(storage) {
    if (!storage) return true;
    try {
      return storage.getItem(CHAVE_ONBOARDING) !== "1";
    } catch {
      return true;
    }
  }
  function marcarOnboardingVisto(storage) {
    if (!storage) return false;
    try {
      storage.setItem(CHAVE_ONBOARDING, "1");
      return true;
    } catch {
      return false;
    }
  }
  function inteiroOuZero(v) {
    return typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(1e6, Math.trunc(v)) : 0;
  }
  function sanitizarResumoAutoplay(entrada) {
    if (entrada === null || typeof entrada !== "object" || Array.isArray(entrada)) return null;
    const e = entrada;
    const faseBruta = typeof e.fase === "string" ? e.fase.trim() : "";
    if (faseBruta === "" || faseBruta.length > 40) return null;
    const motivoBruto = typeof e.motivoParada === "string" ? e.motivoParada.trim() : "";
    return {
      fase: faseBruta,
      pausado: e.pausado === true,
      motivoParada: motivoBruto === "" ? null : motivoBruto.slice(0, 80),
      partidas: inteiroOuZero(e.partidas),
      vitorias: inteiroOuZero(e.vitorias),
      derrotas: inteiroOuZero(e.derrotas),
      empates: inteiroOuZero(e.empates),
      sequenciaDerrotas: inteiroOuZero(e.sequenciaDerrotas),
      partidasUltimaHora: inteiroOuZero(e.partidasUltimaHora),
      cliques: inteiroOuZero(e.cliques),
      legitVitoriasCiclo: inteiroOuZero(e.legitVitoriasCiclo),
      legitPartidasCiclo: inteiroOuZero(e.legitPartidasCiclo),
      legitCedidas: inteiroOuZero(e.legitCedidas),
      legitCedendo: e.legitCedendo === true
    };
  }
  function sanitizarEventoHud(entrada) {
    if (entrada === null || typeof entrada !== "object" || Array.isArray(entrada)) return null;
    const e = entrada;
    if (typeof e.texto !== "string") return null;
    const limpo = e.texto.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
    if (limpo === "") return null;
    const tom = e.tom === "ok" || e.tom === "erro" ? e.tom : "info";
    return { texto: limpo, tom };
  }
  function estadoCabecalho(estado, config, extras = {}, lang) {
    const idioma = lang ?? config.cfg.lang ?? "pt";
    const resumo = extras.resumoAutoplay ?? null;
    const pausado = extras.pausadoAutoplay === true || resumo?.pausado === true;
    if (estado.morto) {
      return {
        texto: idioma === "pt" ? "Parado: kill switch" : t(idioma, "status.paradoKill"),
        pausado,
        parado: true,
        variante: "parado"
      };
    }
    if (resumo !== null && resumo.motivoParada !== null && (resumo.fase === "abortado" || resumo.fase === "parado")) {
      return {
        texto: idioma === "pt" ? `Parado: ${resumo.motivoParada}` : t(idioma, "status.parado", { motivo: resumo.motivoParada }),
        pausado,
        parado: true,
        variante: "parado"
      };
    }
    if (pausado) {
      return {
        texto: idioma === "pt" ? "Pausado (F7)" : t(idioma, "status.pausado"),
        pausado: true,
        parado: false,
        variante: "pausa"
      };
    }
    if (estado.status === "ok" && estado.resposta?.ok === true) {
      return {
        texto: idioma === "pt" ? "Pano resolvido" : t(idioma, "status.ok"),
        pausado: false,
        parado: false,
        variante: "ok"
      };
    }
    if (estado.status === "erro") {
      return {
        texto: idioma === "pt" ? "Erro no pano" : t(idioma, "status.erro"),
        pausado: false,
        parado: false,
        variante: "erro"
      };
    }
    if (estado.status === "resolvendo") {
      return {
        texto: idioma === "pt" ? "Resolvendo pano" : t(idioma, "status.resolvendo"),
        pausado: false,
        parado: false,
        variante: "neutro"
      };
    }
    return {
      texto: idioma === "pt" ? "Aguardando pano" : t(idioma, "status.aguardando"),
      pausado: false,
      parado: false,
      variante: "neutro"
    };
  }
  function montarDiagnostico(dados) {
    const agora = dados.agora ?? /* @__PURE__ */ new Date();
    const { estado, config } = dados;
    const resumo = dados.autoplay ?? null;
    const idioma = config.cfg.lang ?? "pt";
    if (idioma !== "pt") {
      const en = [];
      en.push(t(idioma, "diag.titulo"));
      en.push(t(idioma, "diag.gerado", { ts: agora.toISOString() }));
      en.push(t(idioma, "diag.versao", { v: VERSAO_CORE }));
      en.push(t(idioma, "diag.versoesApp", { v: resumoVersoes() }));
      en.push(t(idioma, "diag.asar", { v: resumoAsar(), id: STEAM_APPID }));
      en.push(
        t(idioma, "diag.estado", {
          status: estado.status,
          ativo: estado.ativo,
          morto: estado.morto,
          pano: estado.pano?.panoId ?? "\u2014",
          rodada: estado.pano?.rodada ?? "\u2014",
          total: estado.pano?.total ?? "\u2014",
          modo: estado.pano?.modo ?? "\u2014"
        })
      );
      en.push(t(idioma, "diag.contadores", { v: resumoContadores(estado, idioma) }));
      if (estado.ultimaAuto !== null) {
        en.push(
          t(idioma, "diag.ultimaAcao", {
            acao: estado.ultimaAuto.acao,
            motivo: estado.ultimaAuto.motivo,
            ts: estado.ultimaAuto.ts
          })
        );
      }
      en.push(t(idioma, "diag.configEfetiva"));
      en.push(JSON.stringify(config, null, 2));
      en.push(t(idioma, "diag.autoplay"));
      en.push(t(idioma, "diag.playOn", { on: config.play.on === true, pausado: dados.pausadoAutoplay === true }));
      en.push(
        resumo === null ? t(idioma, "diag.hostSemResumo") : t(idioma, "diag.hostResumo", {
          fase: resumo.fase,
          pausado: resumo.pausado,
          motivo: resumo.motivoParada ?? "\u2014",
          partidas: resumo.partidas,
          vitorias: resumo.vitorias,
          derrotas: resumo.derrotas,
          empates: resumo.empates,
          seq: resumo.sequenciaDerrotas,
          hora: resumo.partidasUltimaHora,
          cliques: resumo.cliques
        })
      );
      en.push(
        t(idioma, "diag.legit", {
          on: config.play.legit === true,
          modo: config.play.legit_mode,
          cada: config.play.legit_cada,
          vc: resumo?.legitVitoriasCiclo ?? 0,
          pc: resumo?.legitPartidasCiclo ?? 0,
          ced: resumo?.legitCedidas ?? 0,
          cedendo: resumo?.legitCedendo === true
        })
      );
      const errosEn = (dados.historico ?? []).filter((e) => typeof e.erro === "string" && e.erro !== "");
      en.push(t(idioma, "diag.ultimosErros", { n: errosEn.length }));
      if (errosEn.length === 0) en.push(t(idioma, "diag.nenhum"));
      else {
        for (const e of errosEn.slice(-5)) {
          en.push(
            t(idioma, "diag.erroLinha", {
              ts: e.ts,
              erro: e.erro ?? "\u2014",
              auto: e.auto ?? "\u2014",
              motivo: e.motivo ?? "\u2014",
              pano: e.panoId ?? "\u2014",
              rodada: e.rodada ?? "\u2014"
            })
          );
        }
      }
      return en.join("\n");
    }
    const linhas = [];
    linhas.push("GeoGuessr Menu - diagnostico");
    linhas.push(`gerado: ${agora.toISOString()}`);
    linhas.push(`versao: core ${VERSAO_CORE} (API ${VERSAO_CORE})`);
    linhas.push(`versoes do app: ${resumoVersoes()}`);
    linhas.push(`asar: ${resumoAsar()} \xB7 Steam AppID ${STEAM_APPID}`);
    linhas.push(
      `estado: status=${estado.status} ativo=${estado.ativo} morto=${estado.morto} pano=${estado.pano?.panoId ?? "\u2014"} rodada=${estado.pano?.rodada ?? "\u2014"}/${estado.pano?.total ?? "\u2014"} modo=${estado.pano?.modo ?? "\u2014"}`
    );
    linhas.push(`contadores: ${resumoContadores(estado)}`);
    if (estado.ultimaAuto !== null) {
      linhas.push(`ultima acao auto: ${estado.ultimaAuto.acao} (${estado.ultimaAuto.motivo}) em ${estado.ultimaAuto.ts}`);
    }
    linhas.push("config efetiva:");
    linhas.push(JSON.stringify(config, null, 2));
    linhas.push("autoplay:");
    linhas.push(
      `  play.on=${config.play.on === true} \xB7 pausado (F7)=${dados.pausadoAutoplay === true}`
    );
    linhas.push(
      resumo === null ? "  host: sem resumo (host nao iniciado com --autoplay ou aguardando o 1o tick)" : `  host: fase=${resumo.fase} pausado=${resumo.pausado} motivoParada=${resumo.motivoParada ?? "\u2014"} partidas=${resumo.partidas} vitorias=${resumo.vitorias} derrotas=${resumo.derrotas} empates=${resumo.empates} sequenciaDerrotas=${resumo.sequenciaDerrotas} ultimaHora=${resumo.partidasUltimaHora} cliques=${resumo.cliques}`
    );
    linhas.push(
      `  legit: on=${config.play.legit === true} modo=${config.play.legit_mode} cada=${config.play.legit_cada} vitoriasCiclo=${resumo?.legitVitoriasCiclo ?? 0} partidasCiclo=${resumo?.legitPartidasCiclo ?? 0} cedidas=${resumo?.legitCedidas ?? 0} cedendo=${resumo?.legitCedendo === true}`
    );
    const erros = (dados.historico ?? []).filter((e) => typeof e.erro === "string" && e.erro !== "");
    linhas.push(`ultimos erros (${erros.length} no historico):`);
    if (erros.length === 0) {
      linhas.push("  (nenhum)");
    } else {
      for (const e of erros.slice(-5)) {
        linhas.push(
          `  - ${e.ts} \xB7 erro=${e.erro} \xB7 auto=${e.auto ?? "\u2014"} \xB7 motivo=${e.motivo ?? "\u2014"} \xB7 pano=${e.panoId ?? "\u2014"} \xB7 rodada=${e.rodada ?? "\u2014"}`
        );
      }
    }
    return linhas.join("\n");
  }
  var VERSOES_APP = {
    exe: "1.4.0.0",
    pacote: "1.4.0",
    ipc: "1.1.143",
    sentry: "steam-app@1.1.143+3810171"
  };
  var ASAR = {
    sha256: "C6F689CD265F1E5C6AD9B7EB3A0426855D626776FD6363BAC579161FE1E19C4B",
    bytes: 561915
  };
  var STEAM_APPID = 3478870;
  function resumoVersoes() {
    return `EXE ${VERSOES_APP.exe} \xB7 package.json ${VERSOES_APP.pacote} \xB7 IPC app:getVersion ${VERSOES_APP.ipc} \xB7 Sentry ${VERSOES_APP.sentry}`;
  }
  function resumoAsar() {
    return `app.asar ${ASAR.sha256} \xB7 ${ASAR.bytes} bytes`;
  }
  var _estado, _assinantes;
  var StoreCore = class {
    constructor(inicial = criarEstado()) {
      __privateAdd(this, _estado);
      __privateAdd(this, _assinantes, /* @__PURE__ */ new Set());
      __privateSet(this, _estado, inicial);
    }
    get estado() {
      return __privateGet(this, _estado);
    }
    definir(novo) {
      __privateSet(this, _estado, novo);
      for (const fn of [...__privateGet(this, _assinantes)]) {
        try {
          fn(novo);
        } catch {
        }
      }
    }
    atualizar(fn) {
      this.definir(fn(__privateGet(this, _estado)));
    }
    assinar(fn) {
      __privateGet(this, _assinantes).add(fn);
      return () => {
        __privateGet(this, _assinantes).delete(fn);
      };
    }
    get assinantes() {
      return __privateGet(this, _assinantes).size;
    }
  };
  _estado = new WeakMap();
  _assinantes = new WeakMap();

  // src/core/tierlist.ts
  var TIERS_META = ["S", "A", "B", "C"];
  var b = (pt, en) => ({ pt, en });
  var PAISES_META = [
    {
      id: "br",
      nome: b("Brasil", "Brazil"),
      tier: "S",
      continente: b("Am\xE9rica do Sul", "South America"),
      placas: b("Mercosul branca com faixa azul no topo e letras azuis; antigas cinza", "Mercosul white plate with blue top band and blue letters; older grey plates"),
      direcao: "direita",
      paisagem: b("Tr\xF3picos, terra vermelha, morros cobertos de mata, placas em portugu\xEAs", "Tropics, red dirt, green hills, Portuguese signs"),
      bollards: b("Postes brancos com faixa refletiva; guias de concreto nas cidades", "White posts with reflective band; concrete guides in cities"),
      linhas: b("Centro amarelo tracejado ou cont\xEDnuo, bordas brancas", "Yellow center line dashed or solid, white edges"),
      dica: b("Placas em portugu\xEAs + Mercosul + telefone com DDD de dois d\xEDgitos", "Portuguese signs + Mercosul plates + 2-digit area codes")
    },
    {
      id: "us",
      nome: b("Estados Unidos", "United States"),
      tier: "S",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Modelos por estado, muitas com fundo claro e apelido do estado", "State-specific designs, many white with state nickname"),
      direcao: "direita",
      paisagem: b("Estradas largas, sinais amarelos em losango, ingl\xEAs com unidades imperiais", "Wide roads, yellow diamond signs, English with imperial units"),
      bollards: b("Postes de madeira ou metal, hidrantes amarelos/vermelhos", "Wooden or metal posts, yellow/red fire hydrants"),
      linhas: b("Centro amarelo, borda branca; faixas largas e acostamento", "Yellow center, white edge; wide lanes and shoulders"),
      dica: b("Sinais amarelos em losango e placas de velocidade em mph", "Yellow diamond signs and mph speed limits")
    },
    {
      id: "jp",
      nome: b("Jap\xE3o", "Japan"),
      tier: "S",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com caracteres verdes; kei cars com placa amarela", "White with green characters; kei cars have yellow plates"),
      direcao: "esquerda",
      paisagem: b("Arquitetura densa, cabos a\xE9reos, kanji/katakana, montanhas vulc\xE2nicas", "Dense buildings, overhead wires, kanji/katakana, volcanic hills"),
      bollards: b("Postes finos listrados e guardrails brancos; cones laranja", "Slim striped poles and white guardrails; orange cones"),
      linhas: b("Linhas brancas e amarelas, setas pintadas no asfalto", "White and yellow lines, arrows painted on asphalt"),
      dica: b("Placas em japon\xEAs + dire\xE7\xE3o \xE0 esquerda + cabos a\xE9reos", "Japanese signs + left-hand traffic + overhead wires")
    },
    {
      id: "fr",
      nome: b("Fran\xE7a", "France"),
      tier: "S",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul UE e 'F' nas extremidades", "White with blue EU band and 'F' on both ends"),
      direcao: "direita",
      paisagem: b("Campos de lavanda/girassol, vilas de pedra, sinais em franc\xEAs", "Lavender/sunflower fields, stone villages, French signs"),
      bollards: b("Postes brancos com topo preto ou cinza; balizas de metal", "White posts with black or grey top; metal bollards"),
      linhas: b("Brancas no centro e na borda; centroides amarelos raros", "White center and edge lines; yellow center lines rare"),
      dica: b("Faixa UE com 'F', 'Sortie' e 'C\xE9dez le passage'", "EU band with 'F', 'Sortie' and 'C\xE9dez le passage'")
    },
    {
      id: "de",
      nome: b("Alemanha", "Germany"),
      tier: "S",
      continente: b("Europa", "Europe"),
      placas: b("Branca com faixa azul UE e 'D'; letras em relevo", "White with blue EU band and 'D'; embossed letters"),
      direcao: "direita",
      paisagem: b("Estradas impec\xE1veis, floresta negra, cidades com telhados vermelhos", "Flawless roads, Black Forest, red-roofed towns"),
      bollards: b("Postes brancos com faixa preta e refletor; 'Leitpfosten'", "White posts with black band and reflector; 'Leitpfosten'"),
      linhas: b("Centro branco tracejado, borda branca; faixas claras", "White dashed center, white edge; bright markings"),
      dica: b("Faixa UE 'D' + placas de sa\xEDda em alem\xE3o + 'Autobahn'", "EU band 'D' + German exit signs + 'Autobahn'")
    },
    {
      id: "it",
      nome: b("It\xE1lia", "Italy"),
      tier: "S",
      continente: b("Europa", "Europe"),
      placas: b("Branca com faixa azul UE e 'I'", "White with blue EU band and 'I'"),
      direcao: "direita",
      paisagem: b("Ciprestes, vilas em morro, ru\xEDnas, sinais em italiano", "Cypress trees, hill towns, ruins, Italian signs"),
      bollards: b("Postes brancos com faixa preta; guardrails de metal em curvas", "White posts with black band; metal guardrails on bends"),
      linhas: b("Brancas; amarelas em zonas de obra", "White; yellow in roadworks"),
      dica: b("Placas 'Uscita', 'Ristorante' e faixa UE 'I'", "'Uscita' signs, 'Ristorante' and EU band 'I'")
    },
    {
      id: "es",
      nome: b("Espanha", "Spain"),
      tier: "S",
      continente: b("Europa", "Europe"),
      placas: b("Branca com faixa azul UE e 'E', 4 d\xEDgitos + 3 letras", "White with blue EU band and 'E', 4 digits + 3 letters"),
      direcao: "direita",
      paisagem: b("Plan\xEDcies \xE1ridas, olivais, Sierra Nevada, sinais em espanhol", "Dry plains, olive groves, Sierra Nevada, Spanish signs"),
      bollards: b("Postes brancos com faixa preta; balizas de concreto", "White posts with black band; concrete bollards"),
      linhas: b("Brancas; centroide branco e bordas brancas", "White; white center and white edges"),
      dica: b("Placas brancas com 'E', 'Gasolinera' e rotat\xF3rias", "White 'E' plates, 'Gasolinera' and roundabouts")
    },
    {
      id: "gb",
      nome: b("Reino Unido", "United Kingdom"),
      tier: "S",
      continente: b("Europa", "Europe"),
      placas: b("Traseira amarela, dianteira branca, formato longo", "Yellow rear, white front, long format"),
      direcao: "esquerda",
      paisagem: b("Muros de pedra seca, ovelhas, casas de tijolo, placas em milhas", "Dry stone walls, sheep, brick houses, mph signs"),
      bollards: b("Postes brancos com faixa vermelha refletiva; 'Give Way'", "White posts with red reflective band; 'Give Way'"),
      linhas: b("Brancas e amarelas no centro; 'double yellow' nas bordas", "White and yellow center; double yellow edge lines"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + placa amarela atr\xE1s + mph", "Left-hand traffic + yellow rear plate + mph")
    },
    {
      id: "au",
      nome: b("Austr\xE1lia", "Australia"),
      tier: "S",
      continente: b("Oceania", "Oceania"),
      placas: b("Modelos por estado, fundo claro; algumas com 'AUSTRALIA' no topo", "State designs, light background; some say 'AUSTRALIA'"),
      direcao: "esquerda",
      paisagem: b("Outback vermelho, eucaliptos, canguurus, placas em ingl\xEAs/km", "Red outback, eucalyptus, kangaroo signs, English/km"),
      bollards: b("Guias brancos altos com refletor vermelho/branco", "Tall white guide posts with red/white reflectors"),
      linhas: b("Centro branco, borda amarela em rodovias; faixas largas", "White center, yellow edge on highways; wide lanes"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + placas de canguru e km", "Left-hand traffic + kangaroo signs and km")
    },
    {
      id: "ca",
      nome: b("Canad\xE1", "Canada"),
      tier: "S",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Brancas com letras azuis/vermelhas por prov\xEDncia; Quebec com lema", "White with blue/red letters per province; Quebec with motto"),
      direcao: "direita",
      paisagem: b("Florestas de con\xEDferas, lagos, sinais bil\xEDngues (franc\xEAs/ingl\xEAs)", "Conifer forest, lakes, bilingual French/English signs"),
      bollards: b("Postes altos com faixas pretas/laranja; hidrantes", "Tall posts with black/orange bands; hydrants"),
      linhas: b("Centro amarelo, borda branca; em Quebec centro branco", "Yellow center, white edge; Quebec uses white center"),
      dica: b("Sinais em franc\xEAs e ingl\xEAs + placa branca com flor/folha", "French and English signs + white plate with province symbol")
    },
    {
      id: "nl",
      nome: b("Pa\xEDses Baixos", "Netherlands"),
      tier: "S",
      continente: b("Europa", "Europe"),
      placas: b("Amarela com letras pretas e faixa azul UE 'NL'", "Yellow with black letters and EU blue band 'NL'"),
      direcao: "direita",
      paisagem: b("Ciclovias vermelhas, canais, casas estreitas, relevo plano", "Red bike lanes, canals, narrow houses, flat terrain"),
      bollards: b("Postes brancos/vermelhos e balizas de separa\xE7\xE3o de ciclovia", "White/red posts and bike-lane divider bollards"),
      linhas: b("Ciclovias vermelhas; centro branco e bordas verdes \xE0s vezes", "Red cycle lanes; white center, sometimes green edge"),
      dica: b("Ciclovia vermelha + placa amarela + casas estreitas", "Red bike lane + yellow plate + narrow houses")
    },
    {
      id: "se",
      nome: b("Su\xE9cia", "Sweden"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Branca com faixa azul UE e 'S'", "White with blue EU band and 'S'"),
      direcao: "direita",
      paisagem: b("Floresta de b\xE9tulas, lagos, casas vermelhas, placas em sueco", "Birch forest, lakes, red wooden houses, Swedish signs"),
      bollards: b("Postes brancos com faixa preta e refletor amarelo/laranja", "White posts with black band and yellow/orange reflector"),
      linhas: b("Brancas; centroide branco com borda branca", "White; white center and white edges"),
      dica: b("Faixa UE 'S' + casas vermelhas + floresta e lagos", "EU band 'S' + red houses + forest and lakes")
    },
    {
      id: "no",
      nome: b("Noruega", "Norway"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Branca com faixa azul UE 'N'", "White with blue EU band 'N'"),
      direcao: "direita",
      paisagem: b("Fjordes, montanhas rochosas, t\xFAneis, vilas de madeira", "Fjords, rocky mountains, tunnels, wooden villages"),
      bollards: b("Postes brancos/pretos; guardrails em praticamente tudo", "White/black posts; guardrails almost everywhere"),
      linhas: b("Centro branco ou amarelo; bordas brancas", "White or yellow center; white edges"),
      dica: b("Paisagem de fjorde + t\xFAneis + faixa 'N'", "Fjord landscape + tunnels + 'N' band")
    },
    {
      id: "fi",
      nome: b("Finl\xE2ndia", "Finland"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Branca com faixa azul UE e 'FIN'", "White with blue EU band and 'FIN'"),
      direcao: "direita",
      paisagem: b("Floresta boreal, milhares de lagos, placas em finland\xEAs", "Boreal forest, countless lakes, Finnish signs"),
      bollards: b("Postes brancos com faixa preta e refletor", "White posts with black band and reflector"),
      linhas: b("Centro branco e bordas brancas; centroide pontilhado", "White center and white edges; dotted center"),
      dica: b("Faixa 'FIN' + lagos + cidade limpa e baixa", "'FIN' band + lakes + low, tidy towns")
    },
    {
      id: "ch",
      nome: b("Su\xED\xE7a", "Switzerland"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Branca com cruz su\xED\xE7a e 'CH'", "White with Swiss cross and 'CH'"),
      direcao: "direita",
      paisagem: b("Alpes, lagos, t\xFAneis, sinais em alem\xE3o/franc\xEAs/italiano", "Alps, lakes, tunnels, German/French/Italian signs"),
      bollards: b("Postes brancos com faixa preta/vermelha; bem cuidados", "White posts with black/red band; well kept"),
      linhas: b("Brancas; listras de estacionamento azuis", "White; blue parking bays"),
      dica: b("Cruz su\xED\xE7a + Alpes + idiomas trocando em poucos km", "Swiss cross + Alps + languages changing within km")
    },
    {
      id: "at",
      nome: b("\xC1ustria", "Austria"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Branca com faixa azul UE 'A'", "White with blue EU band 'A'"),
      direcao: "direita",
      paisagem: b("Alpes, vales verdes, casas com flores, sinais em alem\xE3o", "Alps, green valleys, flowered houses, German signs"),
      bollards: b("Postes brancos com faixa preta e refletor laranja", "White posts with black band and orange reflector"),
      linhas: b("Brancas; bordas brancas", "White; white edges"),
      dica: b("Faixa 'A' + Alpes + sinais alem\xE3es com 'Ausfahrt'", "'A' band + Alps + German 'Ausfahrt' signs")
    },
    {
      id: "pl",
      nome: b("Pol\xF4nia", "Poland"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Branca com faixa azul UE 'PL'", "White with blue EU band 'PL'"),
      direcao: "direita",
      paisagem: b("Plan\xEDcies, igrejas de madeira, florestas de pinheiro, sinais em polon\xEAs", "Plains, wooden churches, pine forest, Polish signs"),
      bollards: b("Postes brancos com faixa preta/vermelha", "White posts with black/red band"),
      linhas: b("Brancas; centroide branco", "White; white center"),
      dica: b("Faixa 'PL' + letras polonesas (\u0142, \u0105, \u0119) + plan\xEDcie", "'PL' band + Polish letters (\u0142, \u0105, \u0119) + flat land")
    },
    {
      id: "pt",
      nome: b("Portugal", "Portugal"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Branca com faixa azul UE 'P' (ou azul/branca antiga)", "White with blue EU band 'P' (or older blue/white)"),
      direcao: "direita",
      paisagem: b("Azulejos, cal\xE7ada portuguesa, sobreiros, litoral atl\xE2ntico", "Azulejo tiles, Portuguese pavement, cork oaks, Atlantic coast"),
      bollards: b("Postes brancos com faixa preta e refletor", "White posts with black band and reflector"),
      linhas: b("Brancas; centroide branco e bordas brancas", "White; white center and white edges"),
      dica: b("Cal\xE7ada com padr\xE3o + azulejos + faixa 'P'", "Patterned pavement + tiles + 'P' band")
    },
    {
      id: "ar",
      nome: b("Argentina", "Argentina"),
      tier: "A",
      continente: b("Am\xE9rica do Sul", "South America"),
      placas: b("Mercosul branca com faixa azul e 'RA'", "Mercosul white with blue band and 'RA'"),
      direcao: "direita",
      paisagem: b("Pampas, estradas retas, Andes ao oeste, sinais em espanhol", "Pampas, straight roads, Andes to the west, Spanish signs"),
      bollards: b("Postes brancos/pretos; balizas rurais", "White/black posts; rural markers"),
      linhas: b("Brancas; centroide branco tracejado", "White; dashed white center"),
      dica: b("Placa 'RA' + pampas + espanhol argentino ('colectivo')", "'RA' plate + pampas + Argentine Spanish ('colectivo')")
    },
    {
      id: "cl",
      nome: b("Chile", "Chile"),
      tier: "A",
      continente: b("Am\xE9rica do Sul", "South America"),
      placas: b("Brancas com letras pretas, formato curto", "White with black letters, short format"),
      direcao: "direita",
      paisagem: b("Deserto de Atacama ao norte, Andes, vinhedos no centro", "Atacama desert north, Andes, vineyards in the center"),
      bollards: b("Postes brancos com refletor e faixa preta", "White posts with reflector and black band"),
      linhas: b("Brancas; centroide branco", "White; white center"),
      dica: b("Andes e deserto juntos + placas brancas curtas", "Andes and desert together + short white plates")
    },
    {
      id: "mx",
      nome: b("M\xE9xico", "Mexico"),
      tier: "A",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Modelos estaduais variados, brancas/coloridas", "Varied state designs, white/colourful"),
      direcao: "direita",
      paisagem: b("Cactos, topes (quebra-molas), sinais em espanhol, relevo seco", "Cacti, speed bumps (topes), Spanish signs, dry terrain"),
      bollards: b("Postes de concreto e tambores laranja/brancos", "Concrete posts and orange/white barrels"),
      linhas: b("Centro amarelo ou branco; borda branca/amarela", "Yellow or white center; white/yellow edge"),
      dica: b("'Tope' e 'No hay paso' + placas amarelas de topo", "'Tope' and 'No hay paso' + yellow speed-bump signs")
    },
    {
      id: "za",
      nome: b("\xC1frica do Sul", "South Africa"),
      tier: "A",
      continente: b("\xC1frica", "Africa"),
      placas: b("Brancas com letras pretas; formatos provinciais", "White with black letters; provincial layouts"),
      direcao: "esquerda",
      paisagem: b("Savana, montanhas da Cidade do Cabo, sinais em ingl\xEAs/afric\xE2ner", "Savanna, Cape mountains, English/Afrikaans signs"),
      bollards: b("Postes brancos com faixa preta e refletor; guardrails", "White posts with black band and reflector; guardrails"),
      linhas: b("Centro amarelo, borda branca; linhas amarelas em rodovias", "Yellow center, white edge; yellow lines on highways"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + 'Robot' para sem\xE1foro + savana", "Left-hand traffic + 'Robot' for traffic light + savanna")
    },
    {
      id: "nz",
      nome: b("Nova Zel\xE2ndia", "New Zealand"),
      tier: "A",
      continente: b("Oceania", "Oceania"),
      placas: b("Brancas com letras pretas; alguns modelos com faixa azul", "White with black letters; some with blue band"),
      direcao: "esquerda",
      paisagem: b("Montanhas verdes, ovelhas, fiordes, sinais em ingl\xEAs/maori", "Green mountains, sheep, fjords, English/Maori signs"),
      bollards: b("Guias brancos com refletor vermelho", "White guide posts with red reflector"),
      linhas: b("Centro branco, borda branca; uso de amarelo raro", "White center, white edge; yellow rare"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + ingl\xEAs com 'Kia ora' e placas maori", "Left-hand traffic + 'Kia ora' and Maori place names")
    },
    {
      id: "ie",
      nome: b("Irlanda", "Ireland"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul UE 'IRL' e letras verdes/pretas", "White with blue EU band 'IRL' and green/black letters"),
      direcao: "esquerda",
      paisagem: b("Muros de pedra, campos verdes, placas em ingl\xEAs e irland\xEAs", "Stone walls, green fields, English and Irish signs"),
      bollards: b("Postes brancos com faixa preta e refletor amarelo", "White posts with black band and yellow reflector"),
      linhas: b("Centro branco, borda amarela; 'N' nas estradas nacionais", "White center, yellow edge; 'N' on national roads"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + placas em irland\xEAs + muros de pedra", "Left-hand traffic + Irish signs + stone walls")
    },
    {
      id: "ru",
      nome: b("R\xFAssia", "Russia"),
      tier: "A",
      continente: b("Europa/\xC1sia", "Europe/Asia"),
      placas: b("Branca com letras pretas e 'RUS'", "White with black letters and 'RUS'"),
      direcao: "direita",
      paisagem: b("Floresta de b\xE9tulas, pr\xE9dios sovi\xE9ticos, cir\xEDlico", "Birch forest, Soviet blocks, Cyrillic script"),
      bollards: b("Postes pretos/brancos listrados e guardrails", "Black/white striped posts and guardrails"),
      linhas: b("Brancas; centroide branco", "White; white center"),
      dica: b("Cir\xEDlico + 'RUS' + arquitetura sovi\xE9tica", "Cyrillic + 'RUS' + Soviet architecture")
    },
    {
      id: "tr",
      nome: b("Turquia", "Turkey"),
      tier: "A",
      continente: b("Europa/\xC1sia", "Europe/Asia"),
      placas: b("Branca com faixa azul 'TR'", "White with blue 'TR' band"),
      direcao: "direita",
      paisagem: b("Mesquitas, relevo \xE1rido, sinais em turco, placas azuis de rodovia", "Mosques, dry terrain, Turkish signs, blue highway signs"),
      bollards: b("Postes brancos/vermelhos; guardrails", "White/red posts; guardrails"),
      linhas: b("Brancas; centroide branco", "White; white center"),
      dica: b("T\xFCrk\xE7e (\xE7, \u015F, \u011F) + mesquitas + faixa 'TR'", "T\xFCrk\xE7e letters (\xE7, \u015F, \u011F) + mosques + 'TR' band")
    },
    {
      id: "gr",
      nome: b("Gr\xE9cia", "Greece"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul UE e 'GR', letras gregas", "White with blue EU band and 'GR', Greek letters"),
      direcao: "direita",
      paisagem: b("Costa rochosa, oliveiras, telhados brancos/azuis, alfabeto grego", "Rocky coast, olive trees, white/blue roofs, Greek alphabet"),
      bollards: b("Postes brancos com faixa preta; balizas de cimento", "White posts with black band; concrete bollards"),
      linhas: b("Brancas; centroide branco", "White; white center"),
      dica: b("Alfabeto grego + mar Egeu + faixa 'GR'", "Greek alphabet + Aegean sea + 'GR' band")
    },
    {
      id: "cz",
      nome: b("Ch\xE9quia", "Czechia"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Branca com faixa azul UE 'CZ'", "White with blue EU band 'CZ'"),
      direcao: "direita",
      paisagem: b("Colinas, castelos, vilas com telhados vermelhos, sinais em tcheco", "Hills, castles, red-roof villages, Czech signs"),
      bollards: b("Postes brancos com faixa preta e refletor laranja", "White posts with black band and orange reflector"),
      linhas: b("Brancas; centroide branco", "White; white center"),
      dica: b("Faixa 'CZ' + letras \u010D/\u0159/\u011B + castelos", "'CZ' band + \u010D/\u0159/\u011B letters + castles")
    },
    {
      id: "dk",
      nome: b("Dinamarca", "Denmark"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Amarelas com letras pretas e faixa azul UE 'DK'", "Yellow with black letters and EU blue band 'DK'"),
      direcao: "direita",
      paisagem: b("Relevo plano, ciclovias, casas coloridas, litoral b\xE1ltico", "Flat terrain, bike lanes, colourful houses, Baltic coast"),
      bollards: b("Postes brancos com faixa preta/vermelha", "White posts with black/red band"),
      linhas: b("Brancas; ciclovias destacadas", "White; marked cycle lanes"),
      dica: b("Placa amarela 'DK' + plano + ciclovias", "Yellow 'DK' plate + flat + cycle lanes")
    },
    {
      id: "be",
      nome: b("B\xE9lgica", "Belgium"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Branca com faixa azul UE 'B'", "White with blue EU band 'B'"),
      direcao: "direita",
      paisagem: b("Sinais em franc\xEAs/neerland\xEAs, pedras nas cal\xE7adas, pr\xE9dios de tijolo", "French/Dutch signs, cobbled streets, brick buildings"),
      bollards: b("Postes de metal e blocos de concreto; faixas de ciclovia", "Metal posts and concrete blocks; bike lanes"),
      linhas: b("Brancas; centros brancos; ciclovias", "White; white centers; cycle lanes"),
      dica: b("Placa 'B' + sinais em duas l\xEDnguas + tijolos", "'B' plate + two-language signs + bricks")
    },
    {
      id: "id",
      nome: b("Indon\xE9sia", "Indonesia"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Pretas com letras brancas (tamb\xE9m verdes)", "Black with white letters (also green)"),
      direcao: "esquerda",
      paisagem: b("Palmeiras, arrozais, tr\xE2nsito denso de motos, sinais em indon\xE9sio", "Palms, rice fields, dense motorbike traffic, Indonesian signs"),
      bollards: b("Postes baixos e tambores; guardrails verdes", "Low posts and barrels; green guardrails"),
      linhas: b("Brancas ou amarelas; centro tracejado", "White or yellow; dashed center"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + placa preta + 'Jl.' em endere\xE7os", "Left-hand traffic + black plate + 'Jl.' on addresses")
    },
    {
      id: "th",
      nome: b("Tail\xE2ndia", "Thailand"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras tailandesas (algumas amarelas)", "White with Thai script (some yellow)"),
      direcao: "esquerda",
      paisagem: b("Templos dourados, palmeiras, placas em tailand\xEAs", "Golden temples, palms, Thai signs"),
      bollards: b("Postes listrados preto/branco com refletor", "Black/white striped posts with reflector"),
      linhas: b("Brancas; centro branco", "White; white center"),
      dica: b("Escrita tailandesa + templos + dire\xE7\xE3o \xE0 esquerda", "Thai script + temples + left-hand traffic")
    },
    {
      id: "in",
      nome: b("\xCDndia", "India"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas (ve\xEDculos comerciais amarelas)", "White with black letters (commercial vehicles yellow)"),
      direcao: "esquerda",
      paisagem: b("Tr\xE2nsito denso, vacas na rua, letras devan\xE1gari/t\xE2meis", "Dense traffic, cows on the road, Devanagari/Tamil script"),
      bollards: b("Postes pretos/brancos listrados e blocos de concreto", "Black/white striped posts and concrete blocks"),
      linhas: b("Brancas; centroide branco; r\xE1dio nas placas", "White; white center; radio on plates"),
      dica: b("Letreiro em v\xE1rias l\xEDnguas + buzinas + dire\xE7\xE3o \xE0 esquerda", "Multi-script signs + honking + left-hand traffic")
    },
    {
      id: "is",
      nome: b("Isl\xE2ndia", "Iceland"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul 'IS' e letras pretas", "White with blue 'IS' band and black letters"),
      direcao: "direita",
      paisagem: b("Vulc\xF5es, geleiras, campos de lava, casas isoladas", "Volcanoes, glaciers, lava fields, isolated houses"),
      bollards: b("Postes brancos com faixa preta/amarela", "White posts with black/yellow band"),
      linhas: b("Brancas e amarelas; bordas amarelas em estradas rurais", "White and yellow; yellow edges on rural roads"),
      dica: b("Paisagem vulc\xE2nica sem \xE1rvores + faixa 'IS'", "Treeless volcanic landscape + 'IS' band")
    },
    {
      id: "co",
      nome: b("Col\xF4mbia", "Colombia"),
      tier: "B",
      continente: b("Am\xE9rica do Sul", "South America"),
      placas: b("Amarelas com letras pretas e 'COL'", "Yellow with black letters and 'COL'"),
      direcao: "direita",
      paisagem: b("Caf\xE9, montanhas verdes, palmeiras, sinais em espanhol", "Coffee farms, green mountains, palms, Spanish signs"),
      bollards: b("Postes brancos/pretos; balizas rurais", "White/black posts; rural markers"),
      linhas: b("Brancas e amarelas; centroide amarelo", "White and yellow; yellow center"),
      dica: b("Placa amarela 'COL' + relevo de caf\xE9 + espanhol", "Yellow 'COL' plate + coffee hills + Spanish")
    },
    {
      id: "pe",
      nome: b("Peru", "Peru"),
      tier: "B",
      continente: b("Am\xE9rica do Sul", "South America"),
      placas: b("Brancas com letras pretas; modelos variados", "White with black letters; varied layouts"),
      direcao: "direita",
      paisagem: b("Costa des\xE9rtica, Andes, ru\xEDnas incas, sinais em espanhol", "Desert coast, Andes, Inca ruins, Spanish signs"),
      bollards: b("Postes brancos/pretos e muros de concreto", "White/black posts and concrete walls"),
      linhas: b("Brancas e amarelas", "White and yellow"),
      dica: b("Costa seca ao lado dos Andes + sotaque peruano nas placas", "Dry coast beside the Andes + Peruvian sign names")
    },
    {
      id: "ph",
      nome: b("Filipinas", "Philippines"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas/verdes com letras pretas", "White/green with black letters"),
      direcao: "direita",
      paisagem: b("Palmeiras, jeepneys, arquitetura tropical, ingl\xEAs/filipino", "Palms, jeepneys, tropical buildings, English/Filipino"),
      bollards: b("Postes de concreto e tambores laranja", "Concrete posts and orange barrels"),
      linhas: b("Brancas/amarelas; faixas largas", "White/yellow; wide lanes"),
      dica: b("Jeepneys + ingl\xEAs com 'Barangay' + placas brancas", "Jeepneys + 'Barangay' signs + white plates")
    },
    {
      id: "hr",
      nome: b("Cro\xE1cia", "Croatia"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Branca com faixa azul UE 'HR'", "White with blue EU band 'HR'"),
      direcao: "direita",
      paisagem: b("Costa adri\xE1tica, ilhas, telhados alaranjados", "Adriatic coast, islands, orange roofs"),
      bollards: b("Postes brancos com faixa preta", "White posts with black band"),
      linhas: b("Brancas; centroide branco", "White; white center"),
      dica: b("Litoral adri\xE1tico + letras \u010D/\u0107/\u017E + faixa 'HR'", "Adriatic coast + \u010D/\u0107/\u017E letters + 'HR' band")
    },
    {
      id: "ee",
      nome: b("Est\xF4nia", "Estonia"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Branca com faixa azul UE 'EST'", "White with blue EU band 'EST'"),
      direcao: "direita",
      paisagem: b("Floresta, castelos medievais, Mar B\xE1ltico, sinais em est\xF3nio", "Forest, medieval castles, Baltic Sea, Estonian signs"),
      bollards: b("Postes brancos com faixa preta e refletor", "White posts with black band and reflector"),
      linhas: b("Brancas; centroide branco", "White; white center"),
      dica: b("Paisagem b\xE1ltica plana + letras \xF5/\xE4/\xF6 + faixa 'EST'", "Flat Baltic landscape + \xF5/\xE4/\xF6 letters + 'EST' band")
    },
    {
      id: "ae",
      nome: b("Emirados \xC1rabes Unidos", "United Arab Emirates"),
      tier: "C",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas; formatos por emirado", "White with black letters; per-emirate layouts"),
      direcao: "direita",
      paisagem: b("Deserto, arranha-c\xE9us, estradas largas, sinais em \xE1rabe/ingl\xEAs", "Desert, skyscrapers, wide roads, Arabic/English signs"),
      bollards: b("Postes de metal e barreiras de concreto", "Metal posts and concrete barriers"),
      linhas: b("Brancas e amarelas; faixas largas", "White and yellow; wide lanes"),
      dica: b("Areia + torres + \xE1rabe/ingl\xEAs lado a lado", "Sand + towers + Arabic/English side by side")
    },
    {
      id: "ke",
      nome: b("Qu\xE9nia", "Kenya"),
      tier: "C",
      continente: b("\xC1frica", "Africa"),
      placas: b("Brancas com letras pretas (novas) e antigas amarelas", "White with black letters (new) and older yellow"),
      direcao: "esquerda",
      paisagem: b("Savana, ac\xE1cias, poeira vermelha, ingl\xEAs e sua\xEDli", "Savanna, acacia trees, red dust, English and Swahili"),
      bollards: b("Postes brancos/pretos e pedras nas margens", "White/black posts and roadside stones"),
      linhas: b("Brancas; centroide branco/amarelo", "White; white/yellow center"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + ac\xE1cias + 'Matatu' nas vans", "Left-hand traffic + acacias + 'Matatu' minibuses")
    },
    {
      id: "mn",
      nome: b("Mong\xF3lia", "Mongolia"),
      tier: "C",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e cir\xEDlico", "White with black letters and Cyrillic"),
      direcao: "direita",
      paisagem: b("Estepe aberta, ger (yurts), montanhas secas, cir\xEDlico", "Open steppe, gers (yurts), dry mountains, Cyrillic"),
      bollards: b("Postes raros; cercas de madeira", "Rare posts; wooden fences"),
      linhas: b("Brancas; estradas rurais sem pintura", "White; rural roads unpainted"),
      dica: b("Estepe sem \xE1rvores + ger + cir\xEDlico", "Treeless steppe + gers + Cyrillic")
    },
    {
      id: "uy",
      nome: b("Uruguai", "Uruguay"),
      tier: "A",
      continente: b("Am\xE9rica do Sul", "South America"),
      placas: b("Brancas com faixa azul e 'UY' no topo; letras azuis e n\xFAmeros pretos", "White with blue top band and 'UY'; blue letters and black digits"),
      direcao: "direita",
      paisagem: b("Pampas planos, praias, palmeiras, sinais em espanhol, arquitetura baixa", "Flat pampas, beaches, palm trees, Spanish signs, low-rise towns"),
      bollards: b("Postes brancos com faixa preta/refletiva; cercas de arame", "White posts with black/reflective band; wire fences"),
      linhas: b("Brancas no centro e na borda; amarelas raramente", "White center and edge lines; yellow rare"),
      dica: b("Placa 'UY' + pampas + sinais em espanhol com 'Ruta'", "'UY' plate + pampas + Spanish 'Ruta' signs")
    },
    {
      id: "py",
      nome: b("Paraguai", "Paraguay"),
      tier: "B",
      continente: b("Am\xE9rica do Sul", "South America"),
      placas: b("Mercosul branca com faixa azul; letras e n\xFAmeros pretos", "White Mercosul plate with blue band; black letters and digits"),
      direcao: "direita",
      paisagem: b("Campos vermelhos, chaco seco, palmeiras, bil\xEDngue espanhol/guarani", "Red soil fields, dry Chaco, palms, Spanish/Guarani bilingual signs"),
      bollards: b("Postes de concreto brancos e cercas rurais", "White concrete posts and rural fences"),
      linhas: b("Brancas; centro amarelo raro", "White; yellow center rare"),
      dica: b("Mercosul + guarani em placas + terra vermelha", "Mercosul + Guarani on signs + red dirt")
    },
    {
      id: "bo",
      nome: b("Bol\xEDvia", "Bolivia"),
      tier: "B",
      continente: b("Am\xE9rica do Sul", "South America"),
      placas: b("Brancas com letras pretas e faixa superior; formato antigo com letras grandes", "White with black letters and top band; older layout with large letters"),
      direcao: "direita",
      paisagem: b("Altiplano e salares, montanhas \xE1ridas, mercados, espanhol/aymara/qu\xEDchua", "Altiplano and salt flats, arid mountains, markets, Spanish/Aymara/Quechua"),
      bollards: b("Postes raros; muros de tijolo e cercas simples", "Rare posts; brick walls and simple fences"),
      linhas: b("Brancas e amarelas, frequentemente apagadas", "White and yellow, often faded"),
      dica: b("Altitude \xE1rida + cholitas + placas andinas", "Arid highlands + cholitas + Andean plates")
    },
    {
      id: "ec",
      nome: b("Equador", "Ecuador"),
      tier: "A",
      continente: b("Am\xE9rica do Sul", "South America"),
      placas: b("Brancas com letras pretas e faixa azul 'EC'; formato de 3 letras + 4 n\xFAmeros", "White with black letters and blue 'EC' band; 3 letters + 4 digits"),
      direcao: "direita",
      paisagem: b("Andes e vulc\xF5es, bananeiras, selva amaz\xF4nica, sinais em espanhol com 'Ecuador'", "Andes and volcanoes, banana plants, Amazon, Spanish signs with 'Ecuador'"),
      bollards: b("Postes brancos com faixa preta e cercas de madeira", "White posts with black band and wooden fences"),
      linhas: b("Brancas no centro/borda; amarelas em zonas urbanas", "White center/edge; yellow in urban areas"),
      dica: b("Placa com 'EC' + Andes + 'Quito' ou 'Guayaquil' em outdoors", "'EC' plate + Andes + 'Quito' or 'Guayaquil' signs")
    },
    {
      id: "ve",
      nome: b("Venezuela", "Venezuela"),
      tier: "B",
      continente: b("Am\xE9rica do Sul", "South America"),
      placas: b("Brancas com letras pretas e faixa amarela; formato antigo com 'V' e n\xFAmeros", "White with black letters and yellow band; older 'V' + digits layout"),
      direcao: "direita",
      paisagem: b("Praias caribenhas, cordilheira dos Andes, favelas em morros, sinais em espanhol", "Caribbean beaches, Andes, hillside barrios, Spanish signs"),
      bollards: b("Postes brancos/amarelos e cercas de concreto", "White/yellow posts and concrete fences"),
      linhas: b("Brancas; centro amarelo comum", "White; yellow center common"),
      dica: b("Placas em espanhol + 'Venezuela' + relevo andino/caribenho", "Spanish signs + 'Venezuela' + Andean/Caribbean relief")
    },
    {
      id: "gy",
      nome: b("Guiana", "Guyana"),
      tier: "C",
      continente: b("Am\xE9rica do Sul", "South America"),
      placas: b("Brancas com letras pretas; formato antigo com fundo amarelo", "White with black letters; older yellow backgrounds"),
      direcao: "esquerda",
      paisagem: b("Selva tropical, rios largos, casas de madeira, ingl\xEAs e crioulo", "Rainforest, wide rivers, wooden houses, English and Creole signs"),
      bollards: b("Postes raros; valas e cercas de madeira", "Rare posts; canals and wooden fences"),
      linhas: b("Brancas; estradas rurais vermelhas sem pintura", "White; red rural roads unpainted"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + selva + ingl\xEAs no norte da Am\xE9rica do Sul", "Left-hand traffic + rainforest + English in northern South America")
    },
    {
      id: "sr",
      nome: b("Suriname", "Suriname"),
      tier: "C",
      continente: b("Am\xE9rica do Sul", "South America"),
      placas: b("Brancas com letras pretas e faixa azul; holand\xEAs e 'SR' ocasional", "White with black letters and blue band; Dutch and occasional 'SR'"),
      direcao: "esquerda",
      paisagem: b("Selva, rios, casas de madeira coloridas, neerland\xEAs e sranan tongo", "Jungle, rivers, colourful wooden houses, Dutch and Sranan Tongo"),
      bollards: b("Postes raros; valas e pontes de madeira", "Rare posts; canals and wooden bridges"),
      linhas: b("Brancas; asfalto desgastado em estradas rurais", "White; worn asphalt on rural roads"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + letras holandesas + bandeira em pr\xE9dios p\xFAblicos", "Left-hand traffic + Dutch lettering + flags on public buildings")
    },
    {
      id: "gt",
      nome: b("Guatemala", "Guatemala"),
      tier: "B",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Brancas com letras pretas e faixa azul; formato de 3 letras + 3 n\xFAmeros", "White with black letters and blue band; 3 letters + 3 digits"),
      direcao: "direita",
      paisagem: b("Montanhas vulc\xE2nicas, mercados de tecido colorido, ru\xEDnas maias, espanhol", "Volcanic mountains, colourful textile markets, Maya ruins, Spanish signs"),
      bollards: b("Postes de concreto e muretas pintadas", "Concrete posts and painted kerbs"),
      linhas: b("Brancas; centro amarelo em vias principais", "White; yellow center on main roads"),
      dica: b("Placa com faixa azul + ind\xEDgena com traje t\xEDpico + vulc\xE3o", "Blue-band plate + traditional dress + volcano")
    },
    {
      id: "cr",
      nome: b("Costa Rica", "Costa Rica"),
      tier: "A",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Brancas com letras pretas e faixa azul; formato de 3 letras + 3 n\xFAmeros", "White with black letters and blue band; 3 letters + 3 digits"),
      direcao: "direita",
      paisagem: b("Selva \xFAmida, praias, vulc\xF5es, fauna, placas de 'Pura Vida' e espanhol", "Rainforest, beaches, volcanoes, wildlife, 'Pura Vida' and Spanish signs"),
      bollards: b("Postes brancos/pretos e cercas de madeira", "White/black posts and wooden fences"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow center on highways"),
      dica: b("Placa 'CR' + bandeira azul/branca/vermelha + 'Pura Vida'", "'CR' plate + blue/white/red flag + 'Pura Vida'")
    },
    {
      id: "pa",
      nome: b("Panam\xE1", "Panama"),
      tier: "A",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Brancas com letras pretas e faixa azul; formato de 3 letras + 4 n\xFAmeros", "White with black letters and blue band; 3 letters + 4 digits"),
      direcao: "direita",
      paisagem: b("Canal, arranha-c\xE9us, selva tropical, praias caribenhas, espanhol/ingl\xEAs", "Canal, skyscrapers, rainforest, Caribbean beaches, Spanish/English signs"),
      bollards: b("Postes brancos com faixa preta e muretas de concreto", "White posts with black band and concrete kerbs"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow center on highways"),
      dica: b("Placa 'PA' + Canal do Panam\xE1 + t\xE1xis amarelos", "'PA' plate + Panama Canal + yellow taxis")
    },
    {
      id: "cu",
      nome: b("Cuba", "Cuba"),
      tier: "B",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Brancas com letras pretas e faixa azul; formato antigo com letras grandes", "White with black letters and blue band; older large-letter layout"),
      direcao: "direita",
      paisagem: b("Carros cl\xE1ssicos dos anos 50, pr\xE9dios coloniais, palmeiras, mar do Caribe", "1950s classic cars, colonial buildings, palms, Caribbean Sea"),
      bollards: b("Postes raros; muros baixos e cal\xE7adas gastas", "Rare posts; low walls and worn pavements"),
      linhas: b("Brancas e amarelas, frequentemente apagadas", "White and yellow, often faded"),
      dica: b("Carros antigos americanos + pr\xE9dios coloniais + espanhol", "Old American cars + colonial buildings + Spanish")
    },
    {
      id: "do",
      nome: b("Rep\xFAblica Dominicana", "Dominican Republic"),
      tier: "B",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Brancas com letras pretas e faixa azul; formato de letras + n\xFAmeros", "White with black letters and blue band; letters + digits"),
      direcao: "direita",
      paisagem: b("Praias de resort, palmeiras, zona colonial, motocicletas, espanhol", "Resort beaches, palms, colonial zone, motorbikes, Spanish signs"),
      bollards: b("Postes de concreto e muretas pintadas", "Concrete posts and painted kerbs"),
      linhas: b("Brancas; centro amarelo comum", "White; yellow center common"),
      dica: b("Placa 'DO' + praias caribenhas + resorts e espanhol", "'DO' plate + Caribbean beaches + resorts and Spanish")
    },
    {
      id: "pr",
      nome: b("Porto Rico", "Puerto Rico"),
      tier: "B",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Brancas com letras pretas; placas americanas adaptadas e bandeira porto-riquenha", "White with black letters; adapted US-style plates and Puerto Rican flag"),
      direcao: "direita",
      paisagem: b("Estradas americanas, sinais em espanhol/ingl\xEAs, montanhas verdes, praias", "US-style roads, Spanish/English signs, green mountains, beaches"),
      bollards: b("Postes de metal e hidrantes amarelos/vermelhos", "Metal posts and yellow/red hydrants"),
      linhas: b("Brancas e amarelas no padr\xE3o americano", "White and yellow in US pattern"),
      dica: b("Sinais em ingl\xEAs e espanhol juntos + placas dos EUA + bandeira local", "English and Spanish signs together + US-style roads + local flag")
    },
    {
      id: "jm",
      nome: b("Jamaica", "Jamaica"),
      tier: "B",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Brancas com letras pretas e faixa azul; formato de 3 letras + 3 n\xFAmeros", "White with black letters and blue band; 3 letters + 3 digits"),
      direcao: "esquerda",
      paisagem: b("Montanhas verdes, praias, casas de madeira coloridas, ingl\xEAs com pato\xE1", "Green mountains, beaches, colourful wooden houses, English/Creole"),
      bollards: b("Postes raros; muros de concreto e cercas de arame", "Rare posts; concrete walls and wire fences"),
      linhas: b("Brancas; centro amarelo nas vias principais", "White; yellow center on main roads"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + placas em ingl\xEAs + bandeira verde/amarela/preta", "Left-hand traffic + English signs + green/gold/black flag")
    },
    {
      id: "ht",
      nome: b("Haiti", "Haiti"),
      tier: "C",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Brancas com letras pretas e faixa azul; formato franc\xEAs/crioulo", "White with black letters and blue band; French/Creole style"),
      direcao: "direita",
      paisagem: b("Montanhas \xE1ridas, casas de concreto inacabadas, crioulo haitiano e franc\xEAs", "Arid mountains, unfinished concrete houses, Haitian Creole and French"),
      bollards: b("Postes raros; muros e valas abertas", "Rare posts; walls and open drains"),
      linhas: b("Brancas e amarelas, pouco vis\xEDveis", "White and yellow, barely visible"),
      dica: b("Placas em franc\xEAs/crioulo + relevo seco + motot\xE1xis", "French/Creole signs + dry relief + moto-taxis")
    },
    {
      id: "hn",
      nome: b("Honduras", "Honduras"),
      tier: "C",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Brancas com letras pretas e faixa azul; formato de 3 letras + 4 n\xFAmeros", "White with black letters and blue band; 3 letters + 4 digits"),
      direcao: "direita",
      paisagem: b("Montanhas verdes, vales secos, palmeiras, espanhol e placas de comunidade", "Green mountains, dry valleys, palms, Spanish and community signs"),
      bollards: b("Postes de concreto e cercas de arame farpado", "Concrete posts and barbed-wire fences"),
      linhas: b("Brancas; centro amarelo nas principais", "White; yellow center on main roads"),
      dica: b("Placa 'HN' + relevo montanhoso + espanhol com 'Honduras' em letreiros", "'HN' plate + mountainous relief + Spanish signs naming Honduras")
    },
    {
      id: "ni",
      nome: b("Nicar\xE1gua", "Nicaragua"),
      tier: "C",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Brancas com letras pretas e faixa azul; formato de 3 letras + 4 n\xFAmeros", "White with black letters and blue band; 3 letters + 4 digits"),
      direcao: "direita",
      paisagem: b("Vulc\xF5es, lagos, campos de caf\xE9, cal\xE7adas de paralelep\xEDpedo, espanhol", "Volcanoes, lakes, coffee fields, cobblestones, Spanish signs"),
      bollards: b("Postes de concreto e muretas coloridas", "Concrete posts and painted kerbs"),
      linhas: b("Brancas; centro amarelo nas vias principais", "White; yellow center on main roads"),
      dica: b("Placa 'NI' + lagos/vulc\xF5es + espanhol com nomes de departamentos", "'NI' plate + lakes/volcanoes + Spanish department names")
    },
    {
      id: "sv",
      nome: b("El Salvador", "El Salvador"),
      tier: "B",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Brancas com letras pretas e faixa azul; formato de 3 letras + 4 n\xFAmeros", "White with black letters and blue band; 3 letters + 4 digits"),
      direcao: "direita",
      paisagem: b("Vulc\xF5es e montanhas verdes, planta\xE7\xF5es de caf\xE9, espanhol, d\xF3lar americano", "Volcanoes and green mountains, coffee farms, Spanish signs, US dollar"),
      bollards: b("Postes brancos/pretos e muros de concreto", "White/black posts and concrete walls"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow center on highways"),
      dica: b("Placa 'SV' + vulc\xF5es + letreiros em espanhol e d\xF3lar", "'SV' plate + volcanoes + Spanish signs and US dollar")
    },
    {
      id: "bz",
      nome: b("Belize", "Belize"),
      tier: "C",
      continente: b("Am\xE9rica do Norte", "North America"),
      placas: b("Brancas com letras pretas e faixa azul; formato de letras + n\xFAmeros", "White with black letters and blue band; letters + digits"),
      direcao: "direita",
      paisagem: b("Selva, recifes, casas de madeira sobre palafitas, ingl\xEAs e espanhol", "Jungle, reefs, wooden houses on stilts, English and Spanish"),
      bollards: b("Postes raros; valas e pontes de madeira", "Rare posts; canals and wooden bridges"),
      linhas: b("Brancas; estradas rurais sem pintura", "White; rural roads unpainted"),
      dica: b("Ingl\xEAs caribenho + placas em espanhol + selva/mar do Caribe", "Caribbean English + Spanish signs + jungle/Caribbean Sea")
    },
    {
      id: "lu",
      nome: b("Luxemburgo", "Luxembourg"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul UE e 'L'; letras amarelas em algumas placas antigas", "White with blue EU band and 'L'; some older plates with yellow letters"),
      direcao: "direita",
      paisagem: b("Castelos, vales arborizados, vilas limpas, placas em franc\xEAs/alem\xE3o/luxemburgu\xEAs", "Castles, wooded valleys, tidy villages, French/German/Luxembourgish signs"),
      bollards: b("Postes brancos com faixa preta e refletor", "White posts with black band and reflector"),
      linhas: b("Brancas no centro e borda; amarelas em obras", "White center and edge; yellow in roadworks"),
      dica: b("Faixa UE 'L' + tr\xE2nsito \xE0 direita + placas em tr\xEAs l\xEDnguas", "EU band 'L' + right-hand traffic + trilingual signs")
    },
    {
      id: "sk",
      nome: b("Eslov\xE1quia", "Slovakia"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul UE e 'SK'; letras pretas", "White with blue EU band and 'SK'; black letters"),
      direcao: "direita",
      paisagem: b("Montanhas Tatra, castelos, vilas rurais, placas em eslovaco com acentos", "Tatra mountains, castles, rural villages, Slovak signs with accents"),
      bollards: b("Postes brancos com faixa preta e refletor", "White posts with black band and reflector"),
      linhas: b("Brancas no centro e borda; amarelas em zonas de estacionamento", "White center and edge; yellow in parking zones"),
      dica: b("Faixa UE 'SK' + letras \u013E/\u0161/\u010D + Tatra ao fundo", "EU band 'SK' + Slovak letters + Tatras backdrop")
    },
    {
      id: "hu",
      nome: b("Hungria", "Hungary"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul UE e 'H'; letras pretas", "White with blue EU band and 'H'; black letters"),
      direcao: "direita",
      paisagem: b("Plan\xEDcie Puszta, rio Dan\xFAbio, arquitetura com telhados vermelhos, h\xFAngaro", "Puszta plains, Danube, red-roof architecture, Hungarian signs"),
      bollards: b("Postes brancos com faixa preta e refletor", "White posts with black band and reflector"),
      linhas: b("Brancas no centro/borda; amarelas em \xE1reas urbanas", "White center/edge; yellow in urban areas"),
      dica: b("Faixa UE 'H' + letras \u0151/\u0171 + placas 'Budapest' ou 'Balaton'", "EU band 'H' + \u0151/\u0171 letters + 'Budapest' or 'Balaton' signs")
    },
    {
      id: "ro",
      nome: b("Rom\xEAnia", "Romania"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul UE e 'RO'; letras pretas", "White with blue EU band and 'RO'; black letters"),
      direcao: "direita",
      paisagem: b("C\xE1rpatos, aldeias com feno, igrejas ortodoxas, letras \u0219/\u021B", "Carpathians, haystack villages, Orthodox churches, \u0219/\u021B letters"),
      bollards: b("Postes brancos com faixa preta e cercas rurais", "White posts with black band and rural fences"),
      linhas: b("Brancas; amarelas em cidades", "White; yellow in cities"),
      dica: b("Faixa UE 'RO' + letras \u0219/\u021B + carro\xE7as e feno", "EU band 'RO' + \u0219/\u021B letters + horse carts and haystacks")
    },
    {
      id: "bg",
      nome: b("Bulg\xE1ria", "Bulgaria"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul UE e 'BG'; letras pretas", "White with blue EU band and 'BG'; black letters"),
      direcao: "direita",
      paisagem: b("Montanhas Balc\xE3s, mosteiros, arquitetura sovi\xE9tica, cir\xEDlico", "Balkan mountains, monasteries, Soviet-era blocks, Cyrillic signs"),
      bollards: b("Postes brancos/pretos e muretas de concreto", "White/black posts and concrete kerbs"),
      linhas: b("Brancas; amarelas em vias urbanas", "White; yellow in urban roads"),
      dica: b("Faixa UE 'BG' + cir\xEDlico + paisagem balc\xE2nica", "EU band 'BG' + Cyrillic + Balkan landscape")
    },
    {
      id: "si",
      nome: b("Eslov\xEAnia", "Slovenia"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul UE e 'SLO'; letras pretas", "White with blue EU band and 'SLO'; black letters"),
      direcao: "direita",
      paisagem: b("Alpes Julianos, lagos, igrejas em colina, florestas verdes, esloveno", "Julian Alps, lakes, hilltop churches, green forests, Slovene signs"),
      bollards: b("Postes brancos com faixa preta e delineadores", "White posts with black band and delineators"),
      linhas: b("Brancas no centro e borda; amarelas raras", "White center and edge; yellow rare"),
      dica: b("Faixa UE 'SLO' + letras \u010D/\u0161/\u017E + igrejas em colina", "EU band 'SLO' + \u010D/\u0161/\u017E letters + hilltop churches")
    },
    {
      id: "rs",
      nome: b("S\xE9rvia", "Serbia"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul 'SRB' (fora da UE) e letras pretas", "White with blue 'SRB' band (non-EU) and black letters"),
      direcao: "direita",
      paisagem: b("Vales, colinas, arquitetura socialista, cir\xEDlico e latino", "Valleys, hills, socialist-era blocks, Cyrillic and Latin"),
      bollards: b("Postes brancos/pretos e guardrails", "White/black posts and guardrails"),
      linhas: b("Brancas; amarelas em vias urbanas", "White; yellow in urban roads"),
      dica: b("Faixa 'SRB' sem estrelas UE + cir\xEDlico/latino misturados", "'SRB' band without EU stars + mixed Cyrillic/Latin")
    },
    {
      id: "ba",
      nome: b("B\xF3snia e Herzegovina", "Bosnia and Herzegovina"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul e 'BIH'; letras pretas", "White with blue band and 'BIH'; black letters"),
      direcao: "direita",
      paisagem: b("Montanhas verdes, mesquitas e igrejas pr\xF3ximas, reconstru\xE7\xE3o, latino/cir\xEDlico", "Green mountains, mosques and churches side by side, rebuilt towns, Latin/Cyrillic"),
      bollards: b("Postes brancos/pretos e guardrails de metal", "White/black posts and metal guardrails"),
      linhas: b("Brancas no centro/borda; amarelas em cidades", "White center/edge; yellow in cities"),
      dica: b("Faixa 'BIH' + mesquitas e igrejas juntas + relevo c\xE1rstico", "'BIH' band + mosques and churches together + karst relief")
    },
    {
      id: "me",
      nome: b("Montenegro", "Montenegro"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul e 'MNE'; letras pretas", "White with blue band and 'MNE'; black letters"),
      direcao: "direita",
      paisagem: b("Montanhas \xEDngremes, fiorde de Kotor, casas de telhado vermelho, cir\xEDlico/latino", "Steep mountains, Bay of Kotor, red-roof houses, Cyrillic/Latin"),
      bollards: b("Postes brancos/pretos e muros de pedra", "White/black posts and stone walls"),
      linhas: b("Brancas; amarelas em centros urbanos", "White; yellow in town centres"),
      dica: b("Faixa 'MNE' + montanhas junto ao mar + top\xF4nimos em latino e cir\xEDlico", "'MNE' band + mountains by the sea + Latin and Cyrillic names")
    },
    {
      id: "mk",
      nome: b("Maced\xF4nia do Norte", "North Macedonia"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul e 'NMK'; letras pretas", "White with blue band and 'NMK'; black letters"),
      direcao: "direita",
      paisagem: b("Montanhas \xE1ridas, lagos Ohrid/Prespa, mesquitas e igrejas ortodoxas, cir\xEDlico", "Arid mountains, Lake Ohrid/Prespa, mosques and Orthodox churches, Cyrillic"),
      bollards: b("Postes brancos/pretos e muretas de concreto", "White/black posts and concrete kerbs"),
      linhas: b("Brancas; centro amarelo em cidades", "White; yellow centre in cities"),
      dica: b("Faixa 'NMK' + cir\xEDlico + mesquitas/igrejas e lagos", "'NMK' band + Cyrillic + mosques/churches and lakes")
    },
    {
      id: "al",
      nome: b("Alb\xE2nia", "Albania"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul e 'AL'; letras pretas", "White with blue band and 'AL'; black letters"),
      direcao: "direita",
      paisagem: b("Montanhas, costa adri\xE1tica, mesquitas, bunkers de concreto, alban\xEAs", "Mountains, Adriatic coast, mosques, concrete bunkers, Albanian signs"),
      bollards: b("Postes brancos/pretos e muros de pedra", "White/black posts and stone walls"),
      linhas: b("Brancas; amarelas em \xE1reas urbanas", "White; yellow in urban areas"),
      dica: b("Faixa 'AL' + bunkers de concreto + letras \xEB/\xE7", "'AL' band + concrete bunkers + \xEB/\xE7 letters")
    },
    {
      id: "ua",
      nome: b("Ucr\xE2nia", "Ukraine"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul e amarela 'UA'; letras pretas", "White with blue and yellow 'UA' band; black letters"),
      direcao: "direita",
      paisagem: b("Plan\xEDcies de trigo, igrejas de c\xFApula dourada, blocos sovi\xE9ticos, cir\xEDlico", "Wheat plains, golden-domed churches, Soviet blocks, Cyrillic signs"),
      bollards: b("Postes brancos/pretos e muretas pintadas", "White/black posts and painted kerbs"),
      linhas: b("Brancas no centro/borda; amarelas em cidades", "White center/edge; yellow in cities"),
      dica: b("Faixa azul/amarela 'UA' + letras \u0456/\u0457/\u0454 + cir\xEDlico", "Blue/yellow 'UA' band + \u0456/\u0457/\u0454 letters + Cyrillic")
    },
    {
      id: "by",
      nome: b("Bielorr\xFAssia", "Belarus"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul e 'BY'; letras pretas", "White with blue band and 'BY'; black letters"),
      direcao: "direita",
      paisagem: b("Florestas planas, fazendas coletivas, arquitetura sovi\xE9tica, cir\xEDlico/bielorrusso", "Flat forests, collective farms, Soviet architecture, Cyrillic/Belarusian"),
      bollards: b("Postes brancos/pretos e cercas de concreto", "White/black posts and concrete fences"),
      linhas: b("Brancas; amarelas em vias principais", "White; yellow on main roads"),
      dica: b("Faixa 'BY' sem estrelas UE + letras \u045E/\u0456 + estradas largas e vazias", "'BY' band without EU stars + \u045E/\u0456 letters + wide empty roads")
    },
    {
      id: "md",
      nome: b("Mold\xE1via", "Moldova"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul e 'MD'; letras pretas", "White with blue band and 'MD'; black letters"),
      direcao: "direita",
      paisagem: b("Colinas de vinhedos, vilas rurais, igrejas ortodoxas, romeno/cir\xEDlico", "Vineyard hills, rural villages, Orthodox churches, Romanian/Cyrillic"),
      bollards: b("Postes brancos/pretos e cercas de madeira", "White/black posts and wooden fences"),
      linhas: b("Brancas; amarelas em cidades", "White; yellow in cities"),
      dica: b("Faixa 'MD' + vinhedos + placas em romeno com 'Chi\u0219in\u0103u'", "'MD' band + vineyards + Romanian signs with 'Chi\u0219in\u0103u'")
    },
    {
      id: "lt",
      nome: b("Litu\xE2nia", "Lithuania"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul UE e 'LT'; letras pretas", "White with blue EU band and 'LT'; black letters"),
      direcao: "direita",
      paisagem: b("Plan\xEDcies, florestas de b\xE9tulas, igrejas de madeira, letras \u0105/\u0117/\u0173", "Plains, birch forests, wooden churches, \u0105/\u0117/\u0173 letters"),
      bollards: b("Postes brancos com faixa preta e refletor", "White posts with black band and reflector"),
      linhas: b("Brancas no centro/borda; amarelas em cidades", "White center/edge; yellow in cities"),
      dica: b("Faixa UE 'LT' + letras \u0105/\u0117/\u0173 + plan\xEDcie b\xE1ltica", "EU band 'LT' + \u0105/\u0117/\u0173 letters + Baltic plain")
    },
    {
      id: "lv",
      nome: b("Let\xF4nia", "Latvia"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com faixa azul UE e 'LV'; letras pretas", "White with blue EU band and 'LV'; black letters"),
      direcao: "direita",
      paisagem: b("Florestas de pinheiros, Riga art nouveau, letras \u0101/\u0113/\u012B/\u016B", "Pine forests, Riga art nouveau, \u0101/\u0113/\u012B/\u016B letters"),
      bollards: b("Postes brancos com faixa preta e refletor", "White posts with black band and reflector"),
      linhas: b("Brancas; amarelas em \xE1reas urbanas", "White; yellow in urban areas"),
      dica: b("Faixa UE 'LV' + letras \u0101/\u0113/\u012B/\u016B + arquitetura art nouveau", "EU band 'LV' + \u0101/\u0113/\u012B/\u016B letters + art nouveau buildings")
    },
    {
      id: "ge",
      nome: b("Ge\xF3rgia", "Georgia"),
      tier: "B",
      continente: b("Europa/\xC1sia", "Europe/Asia"),
      placas: b("Brancas com letras pretas, faixa com bandeira e 'GE'; 2 letras + 3 n\xFAmeros", "White with black letters, flag band and 'GE'; 2 letters + 3 digits"),
      direcao: "direita",
      paisagem: b("C\xE1ucaso, igrejas ortodoxas, vinhedos, alfabeto georgiano arredondado", "Caucasus, Orthodox churches, vineyards, rounded Georgian script"),
      bollards: b("Postes raros; guardrails de metal e muros de pedra", "Rare posts; metal guardrails and stone walls"),
      linhas: b("Brancas; centro amarelo em vias principais", "White; yellow centre on main roads"),
      dica: b("Alfabeto georgiano + C\xE1ucaso + faixa com bandeira nacional", "Georgian script + Caucasus + national flag band")
    },
    {
      id: "am",
      nome: b("Arm\xEAnia", "Armenia"),
      tier: "B",
      continente: b("Europa/\xC1sia", "Europe/Asia"),
      placas: b("Brancas com letras pretas e 'AM'; 2 letras + 3 n\xFAmeros", "White with black letters and 'AM'; 2 letters + 3 digits"),
      direcao: "direita",
      paisagem: b("Montanhas vulc\xE2nicas, mosteiros de pedra, alfabeto arm\xEAnio, paisagem \xE1rida", "Volcanic mountains, stone monasteries, Armenian script, arid landscape"),
      bollards: b("Postes raros; guardrails e muros de pedra", "Rare posts; guardrails and stone walls"),
      linhas: b("Brancas; centro amarelo em vias principais", "White; yellow centre on main roads"),
      dica: b("Alfabeto arm\xEAnio + mosteiros de pedra + Monte Ararat ao fundo", "Armenian script + stone monasteries + Mount Ararat backdrop")
    },
    {
      id: "az",
      nome: b("Azerbaij\xE3o", "Azerbaijan"),
      tier: "B",
      continente: b("Europa/\xC1sia", "Europe/Asia"),
      placas: b("Brancas com letras pretas e 'AZ'; 2 letras + 3 n\xFAmeros", "White with black letters and 'AZ'; 2 letters + 3 digits"),
      direcao: "direita",
      paisagem: b("Mar C\xE1spio, arquitetura modernista em Baku, estepes semi\xE1ridas, alfabeto latino", "Caspian Sea, modern Baku architecture, semi-arid steppes, Latin script"),
      bollards: b("Postes brancos/pretos e guardrails", "White/black posts and guardrails"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow centre on highways"),
      dica: b("Baku moderno \xE0 beira do C\xE1spio + estepes + letras \u0259/\u011F/\u015F", "Modern Baku on the Caspian + steppes + \u0259/\u011F/\u015F letters")
    },
    {
      id: "kz",
      nome: b("Cazaquist\xE3o", "Kazakhstan"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e 'KZ'; formato de 3 letras + n\xFAmeros", "White with black letters and 'KZ'; 3 letters + digits"),
      direcao: "direita",
      paisagem: b("Estepes imensas, montanhas nevadas, arquitetura sovi\xE9tica e futurista, cir\xEDlico/latino", "Vast steppes, snowy mountains, Soviet and futuristic architecture, Cyrillic/Latin"),
      bollards: b("Postes raros; guardrails e placas de neve", "Rare posts; guardrails and snow poles"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow centre on highways"),
      dica: b("Estepes vazias + letras \u049B/\u04A3/\u04AF + cidades com blocos sovi\xE9ticos", "Empty steppes + \u049B/\u04A3/\u04AF letters + Soviet-style cities")
    },
    {
      id: "uz",
      nome: b("Uzbequist\xE3o", "Uzbekistan"),
      tier: "C",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e 'UZ'; formato de 3 letras + n\xFAmeros", "White with black letters and 'UZ'; letters + digits"),
      direcao: "direita",
      paisagem: b("Cidades de seda (Samarcanda), mesquitas com azulejos, deserto, cir\xEDlico/latino", "Silk Road cities (Samarkand), tiled mosques, desert, Cyrillic/Latin"),
      bollards: b("Postes raros; muros e cercas met\xE1licas", "Rare posts; walls and metal fences"),
      linhas: b("Brancas; centro amarelo em vias principais", "White; yellow centre on main roads"),
      dica: b("Azulejos turquesa + letras o\u02BB/g\u02BB + arquitetura da Rota da Seda", "Turquoise tiles + o\u02BB/g\u02BB letters + Silk Road architecture")
    },
    {
      id: "kr",
      nome: b("Coreia do Sul", "South Korea"),
      tier: "A",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas; verdes para ve\xEDculos el\xE9tricos, com hangul", "White with black letters; green for EVs, with hangul"),
      direcao: "direita",
      paisagem: b("Montanhas verdes, arranha-c\xE9us densos, sinais em hangul, templos budistas", "Green mountains, dense high-rises, hangul signs, Buddhist temples"),
      bollards: b("Postes brancos com faixa refletiva e guardrails amarelos", "White posts with reflective band and yellow guardrails"),
      linhas: b("Brancas e amarelas; centro azul em rodovias expressas", "White and yellow; blue centre on expressways"),
      dica: b("Hangul + dire\xE7\xE3o \xE0 direita + centro azul de rodovia", "Hangul + right-hand traffic + blue expressway centre line")
    },
    {
      id: "cn",
      nome: b("China", "China"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Azuis para carros comuns e verdes para novos energ\xE9ticos; letras brancas e caracteres chineses", "Blue for regular cars and green for NEVs; white letters and Chinese characters"),
      direcao: "direita",
      paisagem: b("Megacidades com pr\xE9dios altos, campos de arroz, estradas largas, caracteres simplificados", "High-rise megacities, rice terraces, wide roads, simplified characters"),
      bollards: b("Postes brancos/azuis e guardrails met\xE1licos", "White/blue posts and metal guardrails"),
      linhas: b("Brancas; amarelas em rodovias", "White; yellow on highways"),
      dica: b("Placas azuis/verdes + caracteres simplificados + estradas largas", "Blue/green plates + simplified characters + wide roads")
    },
    {
      id: "tw",
      nome: b("Taiwan", "Taiwan"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e n\xFAmeros; letras grandes", "White with black letters and digits; large characters"),
      direcao: "direita",
      paisagem: b("Montanhas verdes, scooters, pr\xE9dios com grades, caracteres tradicionais", "Green mountains, scooters, barred-window buildings, traditional characters"),
      bollards: b("Postes brancos com faixa preta e scooters nas cal\xE7adas", "White posts with black band and scooters on pavements"),
      linhas: b("Brancas; centro amarelo em vias principais", "White; yellow centre on main roads"),
      dica: b("Caracteres tradicionais + scooters + montanhas tropicais", "Traditional Chinese + scooters + tropical mountains")
    },
    {
      id: "hk",
      nome: b("Hong Kong", "Hong Kong"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas; traseira amarela, formato de 2 letras + 4 n\xFAmeros", "White with black letters; yellow rear plates, 2 letters + 4 digits"),
      direcao: "esquerda",
      paisagem: b("Arranha-c\xE9us densos, montanhas, barcos no porto, chin\xEAs tradicional + ingl\xEAs", "Dense skyscrapers, mountains, harbour boats, traditional Chinese + English"),
      bollards: b("Postes met\xE1licos e grades de prote\xE7\xE3o", "Metal posts and safety railings"),
      linhas: b("Brancas; amarelas em algumas ruas e pontes", "White; yellow on some streets and bridges"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + placas traseiras amarelas + ingl\xEAs/chin\xEAs", "Left-hand traffic + yellow rear plates + English/Chinese")
    },
    {
      id: "vn",
      nome: b("Vietn\xE3", "Vietnam"),
      tier: "A",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas para carros, amarelas para motos; letras pretas e n\xFAmeros", "White for cars, yellow for motorbikes; black letters and digits"),
      direcao: "direita",
      paisagem: b("Motos em massa, campos de arroz, casas estreitas, letras latinas com acentos", "Masses of motorbikes, rice fields, narrow houses, accented Latin letters"),
      bollards: b("Postes brancos/vermelhos e muretas de concreto", "White/red posts and concrete kerbs"),
      linhas: b("Brancas; faixas amarelas em vias urbanas", "White; yellow markings in cities"),
      dica: b("Motos + letras vietnamitas (\u0111/\u01A1/\u01B0) + dire\xE7\xE3o \xE0 direita", "Motorbikes + Vietnamese letters (\u0111/\u01A1/\u01B0) + right-hand traffic")
    },
    {
      id: "la",
      nome: b("Laos", "Laos"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e n\xFAmeros; letras laocianas em ve\xEDculos oficiais", "White with black letters and digits; Lao script on official vehicles"),
      direcao: "direita",
      paisagem: b("Montanhas verdes, rios, templos dourados, casas de madeira, letras laocianas", "Green mountains, rivers, golden temples, wooden houses, Lao script"),
      bollards: b("Postes raros; muros e cercas simples", "Rare posts; walls and simple fences"),
      linhas: b("Brancas; centro amarelo raramente vis\xEDvel", "White; yellow centre rarely visible"),
      dica: b("Templos dourados + letras laocianas + estradas rurais lentas", "Golden temples + Lao script + slow rural roads")
    },
    {
      id: "kh",
      nome: b("Camboja", "Cambodia"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas; azuis para ve\xEDculos especiais; letras khmer", "White with black letters; blue for special vehicles; Khmer script"),
      direcao: "direita",
      paisagem: b("Templos de Angkor, campos alagados, casas sobre palafitas, letras khmer", "Angkor temples, flooded fields, stilt houses, Khmer script"),
      bollards: b("Postes raros; muros e cercas de madeira", "Rare posts; walls and wooden fences"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow centre on highways"),
      dica: b("Letras khmer + templos de Angkor + paisagem rural alagada", "Khmer script + Angkor temples + flooded rural landscape")
    },
    {
      id: "mm",
      nome: b("Mianmar", "Myanmar"),
      tier: "C",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas; placas vermelhas para uso especial", "White with black letters; red plates for special use"),
      direcao: "direita",
      paisagem: b("Pagodes douradas, campos de arroz, rios, letras birmanesas circulares", "Golden pagodas, rice fields, rivers, circular Burmese script"),
      bollards: b("Postes raros; muros e cercas de bambu", "Rare posts; walls and bamboo fences"),
      linhas: b("Brancas; estradas rurais frequentemente sem pintura", "White; rural roads often unpainted"),
      dica: b("Letras birmanesas arredondadas + pagodes douradas + dire\xE7\xE3o \xE0 direita", "Round Burmese script + golden pagodas + right-hand traffic")
    },
    {
      id: "my",
      nome: b("Mal\xE1sia", "Malaysia"),
      tier: "A",
      continente: b("\xC1sia", "Asia"),
      placas: b("Pretas com letras brancas; formato de 1-3 letras + n\xFAmeros", "Black with white letters; 1-3 letters + digits"),
      direcao: "esquerda",
      paisagem: b("Palmeiras de dend\xEA, floresta tropical, mesquitas e arranha-c\xE9us, malaio/ingl\xEAs", "Oil palm plantations, rainforest, mosques and skyscrapers, Malay/English"),
      bollards: b("Postes brancos/pretos e guardrails verdes", "White/black posts and green guardrails"),
      linhas: b("Brancas no centro/borda; amarelas em vias urbanas", "White centre/edge; yellow in urban areas"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + placas pretas + letras 'Jalan' e 'Kuala Lumpur'", "Left-hand traffic + black plates + 'Jalan' and 'Kuala Lumpur' signs")
    },
    {
      id: "sg",
      nome: b("Singapura", "Singapore"),
      tier: "A",
      continente: b("\xC1sia", "Asia"),
      placas: b("Pretas com letras brancas; formatos especiais para t\xE1xis e ve\xEDculos comerciais", "Black with white letters; special layouts for taxis and goods vehicles"),
      direcao: "esquerda",
      paisagem: b("Metr\xF3pole limpa e densa, arranha-c\xE9us, \xE1rvores tropicais, ingl\xEAs/malaio/chin\xEAs/t\xE2mil", "Clean dense metropolis, skyscrapers, tropical trees, English/Malay/Chinese/Tamil"),
      bollards: b("Postes met\xE1licos e grades, hidrantes e placas de tr\xE2nsito bil\xEDngues", "Metal posts and railings, hydrants and bilingual road signs"),
      linhas: b("Brancas; faixas amarelas em pontos de \xF4nibus e zonas de carga", "White; yellow markings at bus stops and loading zones"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + placas pretas + ingl\xEAs/malaio/chin\xEAs/t\xE2mil juntos", "Left-hand traffic + black plates + English/Malay/Chinese/Tamil together")
    },
    {
      id: "pk",
      nome: b("Paquist\xE3o", "Pakistan"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e faixa superior; formato de 2-3 letras + n\xFAmeros", "White with black letters and top band; 2-3 letters + digits"),
      direcao: "esquerda",
      paisagem: b("Montanhas \xE1ridas, vales verdes, mesquitas, caminh\xF5es decorados, urdu/ingl\xEAs", "Arid mountains, green valleys, mosques, decorated trucks, Urdu/English"),
      bollards: b("Postes raros; muros de tijolo e guardrails", "Rare posts; brick walls and guardrails"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow centre on highways"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + caminh\xF5es pintados + letras urdu", "Left-hand traffic + painted trucks + Urdu script")
    },
    {
      id: "bd",
      nome: b("Bangladesh", "Bangladesh"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas; letras em bengali e ingl\xEAs", "White with black letters; Bengali and English lettering"),
      direcao: "esquerda",
      paisagem: b("Delta de rios, campos de arroz, riquix\xE1s verdes, letras bengali, muita gente", "River delta, rice fields, green rickshaws, Bengali script, crowded roads"),
      bollards: b("Postes raros; muros e cercas simples", "Rare posts; walls and simple fences"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow centre on highways"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + letras bengali + riquix\xE1s verdes", "Left-hand traffic + Bengali script + green rickshaws")
    },
    {
      id: "lk",
      nome: b("Sri Lanka", "Sri Lanka"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas; letras em sinhala/t\xE2mil e ingl\xEAs", "White with black letters; Sinhala/Tamil and English lettering"),
      direcao: "esquerda",
      paisagem: b("Palmeiras, planta\xE7\xF5es de ch\xE1, templos budistas, letras sinhala arredondadas", "Palm trees, tea plantations, Buddhist temples, rounded Sinhala script"),
      bollards: b("Postes brancos/pretos e muros coloridos", "White/black posts and colourful walls"),
      linhas: b("Brancas; centro amarelo em vias principais", "White; yellow centre on main roads"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + letras sinhala + 'Sri Lanka' e ch\xE1", "Left-hand traffic + Sinhala script + 'Sri Lanka' and tea")
    },
    {
      id: "np",
      nome: b("Nepal", "Nepal"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas; placas vermelhas para ve\xEDculos oficiais; letras devan\xE1gari", "White with black letters; red plates for official vehicles; Devanagari script"),
      direcao: "esquerda",
      paisagem: b("Himalaia, colinas verdes, templos, estupas, letras devan\xE1gari e bandeiras coloridas", "Himalayas, green hills, temples, stupas, Devanagari script and prayer flags"),
      bollards: b("Postes raros; muros de pedra e guardrails", "Rare posts; stone walls and guardrails"),
      linhas: b("Brancas; estradas de montanha sinuosas", "White; winding mountain roads"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + letras devan\xE1gari + montanhas do Himalaia", "Left-hand traffic + Devanagari script + Himalayan mountains")
    },
    {
      id: "eg",
      nome: b("Egito", "Egypt"),
      tier: "A",
      continente: b("\xC1frica", "Africa"),
      placas: b("Brancas com letras pretas e n\xFAmeros; letras em \xE1rabe e ingl\xEAs", "White with black letters and digits; Arabic and English lettering"),
      direcao: "direita",
      paisagem: b("Deserto, palmeiras, pr\xE9dios de tijolo, mesquitas, letras \xE1rabes, rio Nilo", "Desert, palms, brick buildings, mosques, Arabic script, Nile River"),
      bollards: b("Postes raros; muros e cal\xE7adas irregulares", "Rare posts; walls and uneven pavements"),
      linhas: b("Brancas e amarelas; pouco vis\xEDveis em estradas rurais", "White and yellow; faint on rural roads"),
      dica: b("\xC1rabe + placas brancas + deserto e palmeiras / Rio Nilo", "Arabic + white plates + desert and palms / Nile River")
    },
    {
      id: "ma",
      nome: b("Marrocos", "Morocco"),
      tier: "A",
      continente: b("\xC1frica", "Africa"),
      placas: b("Brancas com letras pretas e n\xFAmeros; algumas com faixa azul e 'MA'", "White with black letters and digits; some with blue band and 'MA'"),
      direcao: "direita",
      paisagem: b("Montanhas Atlas, medinas, palmeiras, casas de barro, \xE1rabe/franc\xEAs/berbere", "Atlas mountains, medinas, palms, mud-brick villages, Arabic/French/Berber"),
      bollards: b("Postes raros; muros e cal\xE7adas de pedra", "Rare posts; walls and stone pavements"),
      linhas: b("Brancas no centro/borda; amarelas em cidades", "White centre/edge; yellow in cities"),
      dica: b("Medina com muralhas + Atlas + \xE1rabe e franc\xEAs nas placas", "Walled medina + Atlas + Arabic and French on signs")
    },
    {
      id: "dz",
      nome: b("Arg\xE9lia", "Algeria"),
      tier: "B",
      continente: b("\xC1frica", "Africa"),
      placas: b("Brancas com letras pretas e n\xFAmeros; faixa com 'DZ' e \xE1rabe", "White with black letters and digits; band with 'DZ' and Arabic"),
      direcao: "direita",
      paisagem: b("Deserto do Saara, o\xE1sis, montanhas costeiras, \xE1rabe e franc\xEAs", "Sahara desert, oases, coastal mountains, Arabic and French"),
      bollards: b("Postes raros; muros e guardrails", "Rare posts; walls and guardrails"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow centre on highways"),
      dica: b("Letras \xE1rabe/franc\xEAs + Saara + faixa 'DZ'", "Arabic/French signs + Sahara + 'DZ' band")
    },
    {
      id: "tn",
      nome: b("Tun\xEDsia", "Tunisia"),
      tier: "A",
      continente: b("\xC1frica", "Africa"),
      placas: b("Brancas com letras pretas e n\xFAmeros; faixa com 'TN' e \xE1rabe", "White with black letters and digits; 'TN' band and Arabic"),
      direcao: "direita",
      paisagem: b("Mediterr\xE2neo, casas brancas e azuis, oliveiras, palmeiras, \xE1rabe/franc\xEAs", "Mediterranean, white-and-blue houses, olive trees, palms, Arabic/French"),
      bollards: b("Postes raros; muros caiados e cal\xE7adas", "Rare posts; whitewashed walls and pavements"),
      linhas: b("Brancas no centro/borda; amarelas em cidades", "White centre/edge; yellow in cities"),
      dica: b("Casas brancas/azuis + placas em \xE1rabe e franc\xEAs + 'TN'", "White/blue houses + Arabic and French signs + 'TN'")
    },
    {
      id: "ng",
      nome: b("Nig\xE9ria", "Nigeria"),
      tier: "B",
      continente: b("\xC1frica", "Africa"),
      placas: b("Brancas com letras pretas e n\xFAmeros; formatos estaduais e letras verdes", "White with black letters and digits; state layouts and green lettering"),
      direcao: "direita",
      paisagem: b("Cidades movimentadas, mercado, palmeiras, ingl\xEAs nigeriano, clima tropical", "Bustling cities, markets, palms, Nigerian English, tropical climate"),
      bollards: b("Postes raros; muros e valas", "Rare posts; walls and open drains"),
      linhas: b("Brancas; centro amarelo em vias principais", "White; yellow centre on main roads"),
      dica: b("Ingl\xEAs com express\xF5es locais + placas brancas + tr\xE2nsito \xE0 direita", "English with local expressions + white plates + right-hand traffic")
    },
    {
      id: "gh",
      nome: b("Gana", "Ghana"),
      tier: "B",
      continente: b("\xC1frica", "Africa"),
      placas: b("Brancas com letras pretas e n\xFAmeros; letras grandes e bandeira", "White with black letters and digits; large characters and flag"),
      direcao: "direita",
      paisagem: b("Costa do Golfo da Guin\xE9, palmeiras, casas coloridas, ingl\xEAs e twi", "Gulf of Guinea coast, palms, colourful houses, English and Twi"),
      bollards: b("Postes raros; muros e valas", "Rare posts; walls and open drains"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow centre on highways"),
      dica: b("Ingl\xEAs + costa tropical + placas brancas com bandeira de Gana", "English + tropical coast + white plates with Ghana flag")
    },
    {
      id: "sn",
      nome: b("Senegal", "Senegal"),
      tier: "B",
      continente: b("\xC1frica", "Africa"),
      placas: b("Brancas com letras pretas e n\xFAmeros; faixa com 'SN'", "White with black letters and digits; 'SN' band"),
      direcao: "direita",
      paisagem: b("Sahel semi\xE1rido, baob\xE1s, casas de barro, \xE1rabe/franc\xEAs/wolof", "Semi-arid Sahel, baobabs, mud-brick houses, Arabic/French/Wolof"),
      bollards: b("Postes raros; muros e cercas simples", "Rare posts; walls and simple fences"),
      linhas: b("Brancas; centro amarelo em vias principais", "White; yellow centre on main roads"),
      dica: b("Baob\xE1s + franc\xEAs/\xE1rabe + faixa 'SN'", "Baobabs + French/Arabic + 'SN' band")
    },
    {
      id: "et",
      nome: b("Eti\xF3pia", "Ethiopia"),
      tier: "B",
      continente: b("\xC1frica", "Africa"),
      placas: b("Brancas com letras pretas e n\xFAmeros; alfabeto et\xEDope e \xE1rabe/ingl\xEAs", "White with black letters and digits; Ge'ez script and Arabic/English"),
      direcao: "direita",
      paisagem: b("Terras altas, montanhas, igrejas rupestres, letras et\xEDopes, caf\xE9", "Highlands, mountains, rock-hewn churches, Ge'ez script, coffee"),
      bollards: b("Postes raros; muros e guardrails", "Rare posts; walls and guardrails"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow centre on highways"),
      dica: b("Alfabeto et\xEDope (Ge'ez) + terras altas + dire\xE7\xE3o \xE0 direita", "Ge'ez script + highlands + right-hand traffic")
    },
    {
      id: "tz",
      nome: b("Tanz\xE2nia", "Tanzania"),
      tier: "B",
      continente: b("\xC1frica", "Africa"),
      placas: b("Brancas com letras pretas na frente e amarelas atr\xE1s", "White with black letters front, yellow rear plates"),
      direcao: "esquerda",
      paisagem: b("Savana, Kilimanjaro, praias de Zanzibar, ingl\xEAs e sua\xEDli", "Savanna, Kilimanjaro, Zanzibar beaches, English and Swahili"),
      bollards: b("Postes raros; pedras e cercas simples", "Rare posts; stones and simple fences"),
      linhas: b("Brancas; centro amarelo raro", "White; yellow centre rare"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + sua\xEDli + savana/Kilimanjaro", "Left-hand traffic + Swahili + savanna/Kilimanjaro")
    },
    {
      id: "ug",
      nome: b("Uganda", "Uganda"),
      tier: "B",
      continente: b("\xC1frica", "Africa"),
      placas: b("Brancas com letras pretas e n\xFAmeros; letras grandes", "White with black letters and digits; large characters"),
      direcao: "esquerda",
      paisagem: b("Colinas verdes, bananeiras, Lago Vit\xF3ria, ingl\xEAs e luganda", "Green hills, banana plants, Lake Victoria, English and Luganda"),
      bollards: b("Postes raros; muros e valas vermelhas", "Rare posts; walls and red-earth drains"),
      linhas: b("Brancas; centro amarelo em vias principais", "White; yellow centre on main roads"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + colinas verdes + ingl\xEAs com 'Kampala'", "Left-hand traffic + green hills + English signs with 'Kampala'")
    },
    {
      id: "il",
      nome: b("Israel", "Israel"),
      tier: "A",
      continente: b("\xC1sia", "Asia"),
      placas: b("Amarelas com letras pretas e n\xFAmeros; formato de 3 d\xEDgitos + 2 letras", "Yellow with black letters and digits; 3 digits + 2 letters"),
      direcao: "direita",
      paisagem: b("Deserto de Neguev, cidades modernas, letras hebraicas e \xE1rabes, Mar Morto", "Negev desert, modern cities, Hebrew and Arabic script, Dead Sea"),
      bollards: b("Postes brancos/azuis e muretas de concreto", "White/blue posts and concrete kerbs"),
      linhas: b("Brancas no centro/borda; amarelas em vias urbanas", "White centre/edge; yellow in urban roads"),
      dica: b("Placas amarelas + hebraico/\xE1rabe + deserto e sinaliza\xE7\xE3o em tr\xEAs l\xEDnguas", "Yellow plates + Hebrew/Arabic + desert and trilingual signs")
    },
    {
      id: "jo",
      nome: b("Jord\xE2nia", "Jordan"),
      tier: "A",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e n\xFAmeros; algumas verdes para t\xE1xis", "White with black letters and digits; green plates for taxis"),
      direcao: "direita",
      paisagem: b("Deserto rochoso, Petra, montanhas \xE1ridas, \xE1rabe e ingl\xEAs", "Rocky desert, Petra, arid mountains, Arabic and English"),
      bollards: b("Postes raros; muros de pedra e guardrails", "Rare posts; stone walls and guardrails"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow centre on highways"),
      dica: b("\xC1rabe + ingl\xEAs juntos + deserto rochoso e colinas de calc\xE1rio", "Arabic + English together + rocky desert and limestone hills")
    },
    {
      id: "lb",
      nome: b("L\xEDbano", "Lebanon"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e n\xFAmeros; algumas com faixa azul", "White with black letters and digits; some with blue band"),
      direcao: "direita",
      paisagem: b("Montanhas costeiras, mar Mediterr\xE2neo, pr\xE9dios densos, \xE1rabe/franc\xEAs/ingl\xEAs", "Coastal mountains, Mediterranean Sea, dense buildings, Arabic/French/English"),
      bollards: b("Postes raros; muros e cal\xE7adas", "Rare posts; walls and pavements"),
      linhas: b("Brancas; centro amarelo em vias principais", "White; yellow centre on main roads"),
      dica: b("\xC1rabe e franc\xEAs + costa mediterr\xE2nea + relevo com cedros", "Arabic and French + Mediterranean coast + cedar-covered relief")
    },
    {
      id: "sa",
      nome: b("Ar\xE1bia Saudita", "Saudi Arabia"),
      tier: "A",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e n\xFAmeros; letras em \xE1rabe e ingl\xEAs", "White with black letters and digits; Arabic and English lettering"),
      direcao: "direita",
      paisagem: b("Deserto vasto, dunas, mesquitas, arranha-c\xE9us, letras \xE1rabes e ingl\xEAs", "Vast desert, dunes, mosques, skyscrapers, Arabic and English signs"),
      bollards: b("Postes raros; guardrails e muretas de concreto", "Rare posts; guardrails and concrete kerbs"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow centre on highways"),
      dica: b("\xC1rabe e ingl\xEAs lado a lado + deserto + placas brancas", "Arabic and English side by side + desert + white plates")
    },
    {
      id: "qa",
      nome: b("Catar", "Qatar"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e n\xFAmeros; letras em \xE1rabe e ingl\xEAs", "White with black letters and digits; Arabic and English lettering"),
      direcao: "direita",
      paisagem: b("Deserto, arranha-c\xE9us de Doha, ba\xEDa, letras \xE1rabes e ingl\xEAs", "Desert, Doha skyscrapers, bay, Arabic and English signs"),
      bollards: b("Postes met\xE1licos e muretas de concreto", "Metal posts and concrete kerbs"),
      linhas: b("Brancas e amarelas; faixas largas", "White and yellow; wide lanes"),
      dica: b("Doha com arranha-c\xE9us + \xE1rabe/ingl\xEAs + deserto", "Doha skyline + Arabic/English + desert")
    },
    {
      id: "kw",
      nome: b("Kuwait", "Kuwait"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e n\xFAmeros; letras em \xE1rabe e ingl\xEAs", "White with black letters and digits; Arabic and English lettering"),
      direcao: "direita",
      paisagem: b("Deserto plano, torres do Kuwait, mesquitas, avenidas largas", "Flat desert, Kuwait Towers, mosques, wide avenues"),
      bollards: b("Postes raros; guardrails e muretas", "Rare posts; guardrails and kerbs"),
      linhas: b("Brancas e amarelas; faixas largas", "White and yellow; wide lanes"),
      dica: b("Aridez plana + torres do Kuwait + \xE1rabe/ingl\xEAs", "Flat arid land + Kuwait Towers + Arabic/English")
    },
    {
      id: "om",
      nome: b("Om\xE3", "Oman"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e n\xFAmeros; letras em \xE1rabe e ingl\xEAs", "White with black letters and digits; Arabic and English lettering"),
      direcao: "direita",
      paisagem: b("Montanhas rochosas, desertos, costa de Muscata, mesquitas, \xE1rabe/ingl\xEAs", "Rocky mountains, deserts, Muscat coast, mosques, Arabic/English"),
      bollards: b("Postes raros; guardrails e muretas", "Rare posts; guardrails and kerbs"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow centre on highways"),
      dica: b("Montanhas rochosas + \xE1rabe/ingl\xEAs + placas brancas", "Rocky mountains + Arabic/English + white plates")
    },
    {
      id: "iq",
      nome: b("Iraque", "Iraq"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e n\xFAmeros; algumas com faixa azul", "White with black letters and digits; some with blue band"),
      direcao: "direita",
      paisagem: b("Plan\xEDcies \xE1ridas, rios Tigre/Eufrates, pr\xE9dios de concreto, \xE1rabe/curdo", "Arid plains, Tigris/Euphrates rivers, concrete buildings, Arabic/Kurdish"),
      bollards: b("Postes raros; muros e guardrails", "Rare posts; walls and guardrails"),
      linhas: b("Brancas; centro amarelo em vias principais", "White; yellow centre on main roads"),
      dica: b("\xC1rabe/curdo + rios + concreto e palmeiras dataeiras", "Arabic/Kurdish + rivers + concrete and date palms")
    },
    {
      id: "ir",
      nome: b("Ir\xE3", "Iran"),
      tier: "B",
      continente: b("\xC1sia", "Asia"),
      placas: b("Brancas com letras pretas e n\xFAmeros; letras em persa e ingl\xEAs", "White with black letters and digits; Persian and English lettering"),
      direcao: "direita",
      paisagem: b("Montanhas \xE1ridas, mesquitas com azulejos, tr\xE1fego intenso, letras persas", "Arid mountains, tiled mosques, heavy traffic, Persian script"),
      bollards: b("Postes raros; muretas e guardrails", "Rare posts; kerbs and guardrails"),
      linhas: b("Brancas; centro amarelo em rodovias", "White; yellow centre on highways"),
      dica: b("Letras persas (\u067E/\u0686/\u0698) + mesquitas azuis + relevo \xE1rido", "Persian letters (\u067E/\u0686/\u0698) + blue mosques + arid relief")
    },
    {
      id: "cy",
      nome: b("Chipre", "Cyprus"),
      tier: "B",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com letras pretas e n\xFAmeros; faixa azul com 'CY' e letras gregas/latinas", "White with black letters and digits; blue 'CY' band and Greek/Latin lettering"),
      direcao: "esquerda",
      paisagem: b("Praias mediterr\xE2neas, montanhas secas, vilas brancas, grego e ingl\xEAs", "Mediterranean beaches, dry mountains, white villages, Greek and English"),
      bollards: b("Postes brancos/pretos e muretas de concreto", "White/black posts and concrete kerbs"),
      linhas: b("Brancas; amarelas em \xE1reas urbanas", "White; yellow in urban areas"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + grego/ingl\xEAs + faixa 'CY'", "Left-hand traffic + Greek/English + 'CY' band")
    },
    {
      id: "mt",
      nome: b("Malta", "Malta"),
      tier: "A",
      continente: b("Europa", "Europe"),
      placas: b("Brancas com letras pretas e n\xFAmeros; faixa azul com 'M' e bandeira", "White with black letters and digits; blue 'M' band and flag"),
      direcao: "esquerda",
      paisagem: b("Pedra calc\xE1ria dourada, mar Mediterr\xE2neo, vilas densas, ingl\xEAs/malt\xEAs", "Golden limestone, Mediterranean Sea, dense towns, English/Maltese"),
      bollards: b("Postes brancos/pretos e muretas de pedra", "White/black posts and stone kerbs"),
      linhas: b("Brancas; amarelas em vias urbanas", "White; yellow in urban roads"),
      dica: b("Dire\xE7\xE3o \xE0 esquerda + arquitetura de pedra dourada + ingl\xEAs/malt\xEAs e faixa 'M'", "Left-hand traffic + golden stone architecture + English/Maltese and 'M' band")
    }
  ];
  function normalizarBusca(texto3) {
    return texto3.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }
  function textoMeta(campo, lang) {
    return lang === "pt" ? campo.pt : campo.en;
  }
  function nomePaisMeta(pais, lang) {
    return textoMeta(pais.nome, lang);
  }
  function buscarPaisesMeta(consulta, tier) {
    const filtroTier = tier === void 0 || tier === "todos" ? null : tier;
    const termos = normalizarBusca(consulta).split(" ").filter((p) => p !== "");
    return PAISES_META.filter((p) => {
      if (filtroTier !== null && p.tier !== filtroTier) return false;
      if (termos.length === 0) return true;
      const campos = [
        p.nome.pt,
        p.nome.en,
        p.tier,
        p.continente.pt,
        p.continente.en,
        p.placas.pt,
        p.placas.en,
        p.direcao,
        p.direcao === "esquerda" ? "left-hand left" : "right-hand right",
        p.paisagem.pt,
        p.paisagem.en,
        p.bollards.pt,
        p.bollards.en,
        p.linhas.pt,
        p.linhas.en,
        p.dica.pt,
        p.dica.en
      ];
      const base = normalizarBusca(campos.join(" "));
      return termos.every((termo) => base.includes(termo));
    });
  }
  function paisMetaPorId(id) {
    if (typeof id !== "string") return null;
    const normalizado = id.trim().toLowerCase();
    if (normalizado === "") return null;
    return PAISES_META.find((p) => p.id === normalizado) ?? null;
  }
  var MODOS_QUIZ = ["multipla", "flashcard"];
  var CAMPOS_PISTA_QUIZ = ["dica", "paisagem", "placas", "bollards", "linhas"];
  function criarEstadoQuiz() {
    return { total: 0, acertos: 0, erros: 0, sequencia: 0, melhorSequencia: 0 };
  }
  function atualizarPlacarQuiz(estado, acertou) {
    const sequencia = acertou ? estado.sequencia + 1 : 0;
    return {
      total: estado.total + 1,
      acertos: estado.acertos + (acertou ? 1 : 0),
      erros: estado.erros + (acertou ? 0 : 1),
      sequencia,
      melhorSequencia: Math.max(estado.melhorSequencia, sequencia)
    };
  }
  function fatiarRng(rng, tamanho) {
    if (tamanho <= 1) return 0;
    let r = 0;
    try {
      r = rng();
    } catch {
      r = 0;
    }
    if (!Number.isFinite(r) || r < 0) r = 0;
    if (r >= 1) r = 0.999999999;
    return Math.min(tamanho - 1, Math.floor(r * tamanho));
  }
  function sortearPaisQuiz(paises, rng = Math.random) {
    if (paises.length === 0) return null;
    return paises[fatiarRng(rng, paises.length)] ?? null;
  }
  function gerarPerguntaQuiz(pais, todos, lang, modo, rng = Math.random, campo) {
    if (modo === "flashcard") {
      return {
        paisId: pais.id,
        modo,
        campo: "nome",
        enunciado: nomePaisMeta(pais, lang),
        opcoes: [],
        indiceCorreto: -1,
        resposta: textoMeta(pais.dica, lang)
      };
    }
    const campoEscolhido = campo !== void 0 && CAMPOS_PISTA_QUIZ.includes(campo) ? campo : CAMPOS_PISTA_QUIZ[fatiarRng(rng, CAMPOS_PISTA_QUIZ.length)] ?? "dica";
    const resposta = nomePaisMeta(pais, lang);
    const outros = todos.filter((p) => p.id !== pais.id);
    const indices = outros.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = fatiarRng(rng, i + 1);
      const a = indices[i];
      const b2 = indices[j];
      indices[i] = b2;
      indices[j] = a;
    }
    const vistos = /* @__PURE__ */ new Set([resposta]);
    const distratores = [];
    for (const idx of indices) {
      const p = outros[idx];
      if (!p) continue;
      const nome = nomePaisMeta(p, lang);
      if (vistos.has(nome)) continue;
      vistos.add(nome);
      distratores.push(nome);
      if (distratores.length === 3) break;
    }
    if (distratores.length < 3) return null;
    const opcoes = [resposta, ...distratores];
    for (let i = opcoes.length - 1; i > 0; i--) {
      const j = fatiarRng(rng, i + 1);
      const a = opcoes[i];
      const b2 = opcoes[j];
      opcoes[i] = b2;
      opcoes[j] = a;
    }
    return {
      paisId: pais.id,
      modo,
      campo: campoEscolhido,
      enunciado: textoMeta(pais[campoEscolhido], lang),
      opcoes,
      indiceCorreto: opcoes.indexOf(resposta),
      resposta
    };
  }
  function verificarRespostaQuiz(pergunta, escolha) {
    if (!pergunta || pergunta.modo !== "multipla") return false;
    if (!Number.isInteger(escolha)) return false;
    if (escolha < 0 || escolha >= pergunta.opcoes.length) return false;
    return escolha === pergunta.indiceCorreto;
  }

  // src/core/ui.ts
  function gerarIdHost() {
    const c = globalThis.crypto;
    if (c && typeof c.getRandomValues === "function") {
      try {
        const bytes = new Uint8Array(8);
        c.getRandomValues(bytes);
        let out2 = "r";
        for (let i = 0; i < bytes.length; i++) out2 += (bytes[i] ?? 0).toString(16).padStart(2, "0");
        return out2;
      } catch {
      }
    }
    let out = "r";
    for (let i = 0; i < 16; i++) out += Math.floor(Math.random() * 16).toString(16);
    return out;
  }
  var ROTULOS_ABAS = {
    locator: "Localizar",
    mapa: "Mapa",
    auto: "Auto",
    human: "Humanizer",
    play: "Autoplay",
    custom: "Emojis",
    meta: "Meta",
    diag: "Diagn\xF3stico",
    cfg: "Ajustes"
  };
  var INTRO_ABAS = {
    locator: {
      titulo: "Localizar pano",
      descricao: "Resolve o pano pela rota keyless e mostra coordenada, pa\xEDs e fonte."
    },
    mapa: {
      titulo: "Mapa local",
      descricao: "Compara o local real e o palpite em Web Mercator, sem tiles externos."
    },
    auto: {
      titulo: "Auto-pin e GUESS",
      descricao: "Marca o palpite resolvido e, se ligado, clica GUESS para voc\xEA. Desligado no Legit."
    },
    human: {
      titulo: "Humanizer",
      descricao: "Humaniza timing, offset, mouse e gestos \u2014 s\xF3 age com auto-pin/GUESS ligados. Desligado no Legit."
    },
    play: {
      titulo: "Autoplay Quickplay",
      descricao: "Entra na fila solo ou team, confirma a partida e repete com guardrails. Desligado no Legit."
    },
    custom: {
      titulo: "Emojis no chat",
      descricao: "Reage a emojis do oponente durante a partida. Desligado no Legit."
    },
    meta: {
      titulo: "Meta: pa\xEDses e pistas",
      descricao: "Tier list S/A/B/C com placas, dire\xE7\xE3o, paisagem, bollards e linhas de estrada; busca local em portugu\xEAs e ingl\xEAs; quiz offline."
    },
    diag: {
      titulo: "Diagn\xF3stico",
      descricao: "Vers\xF5es, estado do Core, logs, inspe\xE7\xE3o de seletores e hist\xF3rico."
    },
    cfg: {
      titulo: "Ajustes",
      descricao: "Atalhos, kill switch, modo streamer e reset de prefer\xEAncias."
    }
  };
  var ROTULOS_OPCOES = {
    "loc.source": { "keyless-rpc": "Keyless (autom\xE1tico)", manual: "Manual", cache: "Somente cache" },
    "map.style": { pin: "Pin", circle: "C\xEDrculo", crosshair: "Mira" },
    "human.perfil": { auto: "Autom\xE1tico", move: "Move", nomove: "No Move", nmpz: "NMPZ" },
    "human.range": { off: "Desligado", alto: "Alto (4300\u20134800)", medio: "M\xE9dio (2800\u20134300)", baixo: "Baixo (1000\u20132800)", custom: "Personalizado" },
    "play.mode": { solo: "Solo", team: "Team (2v2)", daily: "Daily", competitive: "Competitive" },
    "play.legit_mode": { vitorias: "Vit\xF3rias", partidas: "Partidas" },
    "custom.mode": { espelhar: "Espelhar oponente", gg: "GG", aleatorio: "Aleat\xF3rio" }
  };
  function langDe(config) {
    return normalizarIdioma(config?.cfg?.lang) ?? "pt";
  }
  function tt(lang, chave, vars) {
    return t(lang, chave, vars);
  }
  var SVG_LOGO = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"></path></svg>`;
  var SVG_CHECK = `<svg class="gg-check" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"></path></svg>`;
  var SVG_POWER = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v9"></path><path d="M6.3 6.3a8 8 0 1 0 11.4 0"></path></svg>`;
  var CSS = `
:host { all: initial; }
.gg-wrap {
  --gg-bg: #0a1017;
  --gg-bg2: #0e1620;
  --gg-surface: rgba(16, 25, 36, .86);
  --gg-surface2: #16222f;
  --gg-line: rgba(148, 163, 184, .14);
  --gg-line-forte: rgba(148, 163, 184, .26);
  --gg-text: #e7eef6;
  --gg-text2: #a9b8ca;
  --gg-muted: #7b8da2;
  --gg-accent: #34d399;
  --gg-accent-forte: #10b981;
  --gg-accent-soft: rgba(52, 211, 153, .13);
  --gg-blue: #7cc4ff;
  --gg-amber: #fbbf24;
  --gg-red: #f87171;
  position: fixed; inset: 0; pointer-events: none; z-index: 2147483647;
  font: 12px/1.4 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--gg-text);
  -webkit-font-smoothing: antialiased;
  color-scheme: dark;
}
.gg-wrap *, .gg-wrap *::before, .gg-wrap *::after { box-sizing: border-box; }
.gg-wrap button, .gg-wrap select, .gg-wrap input { font: inherit; }
.gg-wrap svg { display: block; }

/* ---------- HUD ---------- */
.gg-hud {
  position: absolute; top: 10px; left: 10px; pointer-events: none;
  max-width: min(560px, 92vw); min-width: 0;
  padding: 8px 12px 9px;
  background: linear-gradient(180deg, rgba(13, 21, 30, .93), rgba(8, 13, 19, .93));
  border: 1px solid var(--gg-line-forte);
  border-left: 3px solid var(--gg-accent);
  border-radius: 10px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, .45), inset 0 1px 0 rgba(255, 255, 255, .04);
  animation: gg-hud-in .18s ease-out;
}
.gg-hud.off { border-left-color: var(--gg-muted); }
.gg-hud-main { display: flex; align-items: flex-start; gap: 9px; }
.gg-hud-dot {
  flex: 0 0 auto; width: 7px; height: 7px; margin-top: 5px; border-radius: 50%;
  background: var(--gg-accent); box-shadow: 0 0 9px rgba(52, 211, 153, .8);
}
.gg-hud.off .gg-hud-dot { background: var(--gg-muted); box-shadow: none; }
.gg-hud-text { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.gg-hud-l1 {
  color: #9cc8f5; font-weight: 700; font-size: 10px; letter-spacing: .07em;
  text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  max-width: min(520px, 82vw);
}
.gg-hud-l2 {
  color: var(--gg-text); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px; line-height: 1.4; word-break: break-word;
}
.gg-dica {
  margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--gg-line);
  color: var(--gg-amber); font-size: 11px; font-weight: 600; line-height: 1.4;
  display: flex; align-items: center; gap: 7px; flex-wrap: wrap;
}
.gg-dica::before {
  content: "DICA"; display: inline-block; padding: 1px 6px; border-radius: 999px;
  border: 1px solid rgba(251, 191, 36, .4); background: rgba(251, 191, 36, .12);
  color: #fcd34d; font-size: 9px; font-weight: 700; letter-spacing: .08em;
}
.gg-evento {
  margin-top: 6px; padding: 4px 8px; border-radius: 6px;
  border: 1px solid var(--gg-line); background: rgba(255, 255, 255, .04);
  color: var(--gg-text); font-size: 11px; line-height: 1.35; word-break: break-word;
}
.gg-evento[data-tom="ok"] { color: #86efac; border-color: rgba(74, 222, 128, .35); }
.gg-evento[data-tom="erro"] { color: #fca5a5; border-color: rgba(248, 113, 113, .35); }
.gg-pais-card {
  margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--gg-line);
  display: flex; flex-direction: column; gap: 4px;
}
.gg-pais-cab { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.gg-pais-nome { color: #f2f7fc; font-size: 12.5px; font-weight: 700; }
.gg-pais-cont { color: var(--gg-muted); font-size: 10px; font-weight: 600; }
.gg-pais-tier {
  font-weight: 800; font-size: 10px; padding: 1px 7px; border-radius: 999px;
  border: 1px solid #2c4258; color: #cfe0f2;
}
.gg-pais-tier[data-tier="S"] { color: #fcd34d; border-color: #7a5b14; }
.gg-pais-tier[data-tier="A"] { color: #6ee7b7; border-color: #1d6b52; }
.gg-pais-linhas { display: grid; gap: 2px; font-size: 10.5px; color: var(--gg-text2); line-height: 1.35; }
.gg-pais-linhas b { color: #cfe0f2; font-weight: 600; }
.gg-pais-dica { color: #fcd34d; }

/* ---------- Painel ---------- */
.gg-panel {
  position: absolute; top: 106px; left: 10px; width: 540px; max-width: calc(100vw - 20px);
  max-height: calc(100vh - 118px); overflow-y: auto; overflow-x: hidden; pointer-events: auto;
  background: linear-gradient(180deg, rgba(14, 22, 32, .985), rgba(8, 13, 19, .985));
  border: 1px solid var(--gg-line-forte); border-radius: 16px;
  box-shadow: 0 28px 70px rgba(0, 0, 0, .62), 0 0 0 1px rgba(255, 255, 255, .025) inset;
  animation: gg-pop .16s ease-out;
  scrollbar-width: thin; scrollbar-color: rgba(148, 163, 184, .28) transparent;
}
.gg-topo {
  position: sticky; top: 0; z-index: 5;
  background: linear-gradient(180deg, #0e1822 0%, #0c151e 100%);
  border-bottom: 1px solid var(--gg-line);
  border-radius: 16px 16px 0 0;
}
.gg-cab { display: flex; align-items: center; gap: 9px; padding: 12px 14px 9px; }
.gg-marca {
  flex: 0 0 auto; width: 30px; height: 30px; display: grid; place-items: center;
  border-radius: 9px; color: #06251c;
  background: linear-gradient(135deg, #6ee7b7, #34d399 55%, #22d3ee);
  box-shadow: 0 4px 14px rgba(52, 211, 153, .28), inset 0 1px 0 rgba(255, 255, 255, .35);
}
.gg-marca-txt { display: flex; flex-direction: column; gap: 0; min-width: 0; }
.gg-titulo { font-size: 13.5px; font-weight: 700; letter-spacing: -.01em; color: #f2f7fc; white-space: nowrap; }
.gg-subtitulo { font-size: 9.5px; color: var(--gg-muted); letter-spacing: .03em; white-space: nowrap; }
.gg-status {
  margin-left: auto; display: inline-block; max-width: 190px; overflow: hidden;
  text-overflow: ellipsis; white-space: nowrap; vertical-align: middle;
  padding: 4px 9px; border-radius: 999px; border: 1px solid var(--gg-line);
  background: rgba(148, 163, 184, .07); color: var(--gg-text2);
  font-size: 10.5px; font-weight: 600; letter-spacing: .01em;
}
.gg-status::before {
  content: ""; display: inline-block; width: 6px; height: 6px; border-radius: 50%;
  margin-right: 6px; vertical-align: 1px; background: var(--gg-muted);
}
.gg-status[data-variante="ok"] { color: #8de8bd; border-color: rgba(52, 211, 153, .35); background: rgba(52, 211, 153, .1); }
.gg-status[data-variante="ok"]::before { background: var(--gg-accent); box-shadow: 0 0 8px rgba(52, 211, 153, .9); }
.gg-status[data-variante="pausa"] { color: #fcd34d; border-color: rgba(251, 191, 36, .38); background: rgba(251, 191, 36, .1); }
.gg-status[data-variante="pausa"]::before { background: var(--gg-amber); }
.gg-status[data-variante="erro"] { color: #fca5a5; border-color: rgba(248, 113, 113, .4); background: rgba(248, 113, 113, .1); }
.gg-status[data-variante="erro"]::before { background: var(--gg-red); }
.gg-status[data-variante="parado"] { color: #cbd5e1; border-color: rgba(148, 163, 184, .32); background: rgba(148, 163, 184, .1); }
.gg-status[data-variante="parado"]::before { background: #94a3b8; }
.gg-status[data-variante="neutro"] { color: #a5c7ee; border-color: rgba(124, 196, 255, .28); background: rgba(124, 196, 255, .08); }
.gg-status[data-variante="neutro"]::before { background: var(--gg-blue); }

.gg-btn {
  flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  padding: 5px 10px; border-radius: 8px; border: 1px solid var(--gg-line-forte);
  background: rgba(148, 163, 184, .08); color: var(--gg-text); font-size: 11px; font-weight: 600;
  cursor: pointer; transition: background .15s, border-color .15s, color .15s, transform .08s;
  white-space: nowrap;
}
.gg-btn:hover { background: rgba(148, 163, 184, .16); border-color: rgba(148, 163, 184, .45); color: #fff; }
.gg-btn:active { transform: translateY(1px); }
.gg-btn.gg-pausa.ativo { color: #fcd34d; border-color: rgba(251, 191, 36, .45); background: rgba(251, 191, 36, .12); }
.gg-icone {
  flex: 0 0 auto; width: 28px; height: 28px; display: inline-grid; place-items: center;
  border-radius: 8px; border: 1px solid var(--gg-line); background: rgba(148, 163, 184, .06);
  color: var(--gg-text2); font-size: 17px; line-height: 1; cursor: pointer;
  transition: background .15s, border-color .15s, color .15s;
}
.gg-icone:hover { background: rgba(148, 163, 184, .14); border-color: var(--gg-line-forte); color: #fff; }
.gg-kill { color: #f0a3a3; border-color: rgba(248, 113, 113, .25); }
.gg-kill:hover { color: #fff; background: rgba(248, 113, 113, .2); border-color: rgba(248, 113, 113, .55); }

/* presets */
.gg-modos { padding: 2px 14px 0; }
.gg-micro {
  color: var(--gg-muted); font-size: 9.5px; font-weight: 700; letter-spacing: .09em;
  text-transform: uppercase; margin-bottom: 5px;
}
.gg-presets { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
.gg-preset {
  display: flex; flex-direction: column; align-items: stretch; gap: 2px; min-width: 0;
  padding: 7px 9px 8px; border-radius: 10px; border: 1px solid var(--gg-line);
  background: rgba(16, 25, 36, .72); color: var(--gg-text2); cursor: pointer; text-align: left;
  transition: border-color .15s, background .15s, color .15s;
}
.gg-preset:hover { border-color: var(--gg-line-forte); background: rgba(22, 34, 47, .9); color: var(--gg-text); }
.gg-preset.ativo { border-color: rgba(52, 211, 153, .55); background: var(--gg-accent-soft); color: #ecfdf5; }
.gg-preset-topo { display: flex; align-items: center; justify-content: space-between; gap: 5px; min-width: 0; }
.gg-preset-nome { font-size: 11.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gg-preset-sub { font-size: 9.5px; color: var(--gg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gg-preset.ativo .gg-preset-sub { color: #9fe8c8; }
.gg-check { flex: 0 0 auto; color: var(--gg-accent); opacity: 0; transform: scale(.8); transition: opacity .15s, transform .15s; }
.gg-preset.ativo .gg-check { opacity: 1; transform: none; }
.gg-preset-desc {
  margin: 8px 0 0; padding: 7px 9px; border-radius: 8px; border: 1px solid rgba(52, 211, 153, .16);
  background: rgba(52, 211, 153, .055); color: var(--gg-text2); font-size: 10.5px; line-height: 1.45;
}

/* abas */
.gg-abas { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding: 10px 14px 10px; }
.gg-grupo-abas { display: flex; flex-wrap: wrap; gap: 4px; }
.gg-aba {
  padding: 5px 9px; border-radius: 8px; border: 1px solid transparent; background: transparent;
  color: var(--gg-muted); font-size: 11px; font-weight: 600; cursor: pointer;
  transition: background .15s, color .15s, border-color .15s; white-space: nowrap;
}
.gg-aba:hover { color: var(--gg-text); background: rgba(148, 163, 184, .08); }
.gg-aba.ativa { color: #c9f7e4; background: var(--gg-accent-soft); border-color: rgba(52, 211, 153, .32); }
.gg-avancado {
  margin-left: auto; display: inline-flex; align-items: center; gap: 6px; padding: 4px 6px 4px 4px;
  color: var(--gg-muted); font-size: 10.5px; font-weight: 600; cursor: pointer; white-space: nowrap;
  border-radius: 8px; user-select: none;
}
.gg-avancado:hover { color: var(--gg-text2); }

/* switches */
.gg-switch { position: relative; flex: 0 0 auto; width: 36px; height: 20px; display: inline-block; }
.gg-switch input {
  position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; z-index: 1;
}
.gg-knob {
  position: absolute; inset: 0; border-radius: 999px; pointer-events: none;
  background: rgba(148, 163, 184, .2); border: 1px solid rgba(148, 163, 184, .28);
  transition: background .15s, border-color .15s;
}
.gg-knob::after {
  content: ""; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%;
  background: #cbd5e1; box-shadow: 0 1px 3px rgba(0, 0, 0, .45);
  transition: transform .15s, background .15s;
}
.gg-switch input:checked + .gg-knob { background: var(--gg-accent); border-color: var(--gg-accent); }
.gg-switch input:checked + .gg-knob::after { transform: translateX(16px); background: #052e22; }
.gg-switch input:focus-visible + .gg-knob { box-shadow: 0 0 0 3px rgba(52, 211, 153, .28); }
.gg-switch-mini { width: 28px; height: 16px; }
.gg-switch-mini .gg-knob::after { width: 10px; height: 10px; }
.gg-switch-mini input:checked + .gg-knob::after { transform: translateX(12px); }

/* corpo / se\xE7\xF5es */
.gg-corpo { padding: 13px 14px 14px; }
.gg-secao { display: flex; flex-direction: column; gap: 11px; }
.gg-intro { display: flex; flex-direction: column; gap: 2px; }
.gg-bloco-nome { margin: 0; font-size: 15px; font-weight: 700; letter-spacing: -.01em; color: #f1f6fb; }
.gg-bloco-desc { margin: 0; font-size: 11.5px; color: var(--gg-text2); line-height: 1.45; }
.gg-nota-aba { margin: 5px 0 0; font-size: 10px; color: var(--gg-muted); line-height: 1.45; }
.gg-nota-rodape {
  margin: 0; padding: 8px 10px; border-radius: 9px; border: 1px solid var(--gg-line);
  background: rgba(16, 25, 36, .6); color: var(--gg-muted); font-size: 10.5px; line-height: 1.45;
}
.gg-divisor {
  display: flex; align-items: center; gap: 8px; margin: 3px 0 6px;
  color: var(--gg-muted); font-size: 9.5px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase;
}
.gg-divisor::after { content: ""; flex: 1 1 auto; height: 1px; background: var(--gg-line); }
.gg-bloco-avancado { display: flex; flex-direction: column; }

/* controles */
.gg-controles {
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--gg-surface); border: 1px solid var(--gg-line); border-radius: 12px;
}
.gg-linha {
  display: flex; align-items: center; justify-content: space-between; gap: 14px;
  padding: 9px 11px; border-bottom: 1px solid var(--gg-line); min-height: 40px;
}
.gg-linha:last-child { border-bottom: none; }
.gg-linha-toggle { cursor: pointer; }
.gg-linha-toggle:hover, .gg-linha:not(.gg-linha-acao):hover { background: rgba(255, 255, 255, .022); }
.gg-rotulo { display: flex; flex-direction: column; gap: 2px; min-width: 0; color: var(--gg-text); font-size: 12px; font-weight: 500; line-height: 1.35; }
.gg-rotulo kbd {
  display: inline-block; margin-left: 4px; padding: 0 5px; border-radius: 4px;
  border: 1px solid rgba(124, 196, 255, .28); background: rgba(124, 196, 255, .1);
  color: #a5d4ff; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 9.5px;
  font-weight: 600; vertical-align: 1px;
}
.gg-detalhe { display: block; color: var(--gg-muted); font-size: 10px; font-weight: 400; line-height: 1.35; }
.gg-wrap select {
  appearance: none; -webkit-appearance: none; min-width: 136px; max-width: 200px;
  padding: 5px 27px 5px 9px; border-radius: 8px; border: 1px solid var(--gg-line-forte);
  background-color: #0c151f; color: var(--gg-text); font-size: 11.5px; font-weight: 500; cursor: pointer;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238da0b5' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 8px center; background-size: 11px;
  transition: border-color .15s, box-shadow .15s;
}
.gg-wrap select:hover { border-color: rgba(148, 163, 184, .45); }
.gg-wrap select:focus-visible { outline: none; border-color: var(--gg-accent); box-shadow: 0 0 0 3px rgba(52, 211, 153, .18); }
.gg-wrap select option { background: #0c151f; color: var(--gg-text); }
.gg-slider-wrap { display: inline-flex; align-items: center; gap: 8px; flex: 0 0 auto; }
.gg-wrap input[type=range] {
  -webkit-appearance: none; appearance: none; width: 148px; height: 4px; margin: 0;
  border-radius: 999px; background: rgba(148, 163, 184, .26); cursor: pointer; outline: none;
}
.gg-wrap input[type=range]::-webkit-slider-thumb {
  -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%;
  background: var(--gg-accent); border: 2px solid #0a1017;
  box-shadow: 0 0 0 1px rgba(52, 211, 153, .55); cursor: pointer;
}
.gg-wrap input[type=range]::-moz-range-thumb {
  width: 12px; height: 12px; border-radius: 50%; background: var(--gg-accent);
  border: 2px solid #0a1017; cursor: pointer;
}
.gg-wrap input[type=range]:focus-visible { box-shadow: 0 0 0 3px rgba(52, 211, 153, .22); }
.gg-wrap output {
  min-width: 52px; padding: 2px 7px; border-radius: 6px; text-align: center;
  background: rgba(52, 211, 153, .1); border: 1px solid rgba(52, 211, 153, .24);
  color: #8de8bd; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px; font-weight: 600; white-space: nowrap;
}
.gg-tecla {
  min-width: 92px; padding: 5px 11px; border-radius: 8px; border: 1px solid var(--gg-line-forte);
  background: #0c151f; color: var(--gg-text); cursor: pointer; text-align: center;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px;
  transition: border-color .15s, color .15s, background .15s;
}
.gg-tecla:hover { border-color: rgba(52, 211, 153, .5); color: #fff; }
.gg-tecla.capturando { border-color: rgba(251, 191, 36, .65); color: #fcd34d; background: rgba(251, 191, 36, .1); }
.gg-linha-acao { padding: 6px 8px; }
.gg-botao {
  width: 100%; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--gg-line-forte);
  background: rgba(22, 34, 47, .82); color: var(--gg-text); font-size: 11.5px; font-weight: 600;
  cursor: pointer; text-align: center; transition: border-color .15s, background .15s, color .15s;
}
.gg-botao:hover { border-color: rgba(52, 211, 153, .5); background: rgba(52, 211, 153, .08); color: #fff; }
.gg-botao[data-controle="cfg.reset"]:hover { border-color: rgba(248, 113, 113, .5); background: rgba(248, 113, 113, .08); color: #fecaca; }
.gg-botao-destaque { border-color: rgba(52, 211, 153, .4); background: rgba(52, 211, 153, .12); color: #c9f7e4; }
.gg-botao-destaque:hover { background: rgba(52, 211, 153, .2); border-color: rgba(52, 211, 153, .65); color: #fff; }
.gg-botao-mini { width: auto; padding: 4px 9px; font-size: 10.5px; white-space: nowrap; }
.gg-wrap button:focus-visible { outline: 2px solid var(--gg-accent); outline-offset: 2px; }
.gg-wrap .gg-switch input:focus-visible { outline: none; }

/* cart\xF5es / banners */
.gg-cartao {
  background: var(--gg-surface); border: 1px solid var(--gg-line); border-radius: 12px; padding: 11px 12px;
}
.gg-cartao-cab { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 7px; }
.gg-cartao-titulo { color: var(--gg-muted); font-size: 9.5px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; }
.gg-selo {
  display: inline-block; padding: 2px 8px; border-radius: 999px; border: 1px solid rgba(124, 196, 255, .28);
  background: rgba(124, 196, 255, .1); color: #a5d4ff; font-size: 9.5px; font-weight: 600; white-space: nowrap;
}
.gg-resumo-cab { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
.gg-resumo-cab-dir { display: flex; align-items: center; gap: 6px; }
.gg-mini {
  padding: 2px 8px; border-radius: 6px; border: 1px solid var(--gg-line-forte);
  background: rgba(148, 163, 184, .08); color: var(--gg-text2); font-size: 10px; font-weight: 600;
  cursor: pointer; transition: border-color .15s, color .15s, background .15s;
}
.gg-mini:hover:not(:disabled) { border-color: rgba(52, 211, 153, .5); color: #fff; background: rgba(52, 211, 153, .1); }
.gg-mini:disabled { opacity: .4; cursor: default; }
.gg-mini[data-estado="ok"] { color: #8de8bd; border-color: rgba(52, 211, 153, .5); }
.gg-mini[data-estado="erro"] { color: #fca5a5; border-color: rgba(248, 113, 113, .5); }
.gg-coord {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 16px;
  font-weight: 700; color: #f1f6fb; letter-spacing: .01em; padding: 1px 0 10px; word-break: break-all;
}
.gg-coord[data-estado="neutro"] { color: var(--gg-muted); font-size: 12px; font-family: inherit; padding-bottom: 4px; }
.gg-coord[data-estado="erro"] { color: #fca5a5; font-size: 12px; font-family: inherit; padding-bottom: 4px; }
.gg-grade { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px 10px; }
.gg-dado { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.gg-dado span { color: var(--gg-muted); font-size: 9px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
.gg-dado b {
  color: var(--gg-text); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px; font-weight: 600; word-break: break-word;
}
.gg-dado-largo { grid-column: span 2; }
.gg-rodape-cartao {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--gg-line);
  color: var(--gg-muted); font-size: 9.5px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase;
}
.gg-rodape-cartao code {
  color: var(--gg-text2); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px; font-weight: 500; letter-spacing: 0; text-transform: none; word-break: break-all; text-align: right;
}
.gg-pistas-lista { display: flex; flex-direction: column; gap: 5px; font-size: 11px; color: var(--gg-text2); }
.gg-pista { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.gg-pista b { color: var(--gg-text); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; }
.gg-pista small { color: var(--gg-muted); font-size: 9.5px; text-align: right; word-break: break-word; }
.gg-pistas-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 7px; }
.gg-tag {
  padding: 1px 6px; border-radius: 5px; border: 1px solid var(--gg-line);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 9.5px; color: var(--gg-text2);
}
.gg-pistas-texto {
  margin: 6px 0 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px; color: var(--gg-muted); max-height: 52px; overflow: auto; white-space: pre-wrap; word-break: break-word;
}

.gg-banner {
  display: flex; align-items: flex-start; gap: 8px; margin: 0; padding: 8px 10px;
  border-radius: 9px; border: 1px solid var(--gg-line); background: rgba(16, 25, 36, .7);
  color: var(--gg-text2); font-size: 11px; font-weight: 500; line-height: 1.45;
}
.gg-banner::before {
  content: ""; flex: 0 0 auto; width: 6px; height: 6px; margin-top: 5px; border-radius: 50%;
  background: var(--gg-muted);
}
.gg-banner[data-estado="ok"] { border-color: rgba(52, 211, 153, .26); background: rgba(52, 211, 153, .07); color: #b6f0d8; }
.gg-banner[data-estado="ok"]::before { background: var(--gg-accent); box-shadow: 0 0 7px rgba(52, 211, 153, .8); }
.gg-banner[data-estado="info"] { border-color: rgba(124, 196, 255, .26); background: rgba(124, 196, 255, .07); color: #bfdcf8; }
.gg-banner[data-estado="info"]::before { background: var(--gg-blue); }
.gg-banner[data-estado="pausa"] { border-color: rgba(251, 191, 36, .32); background: rgba(251, 191, 36, .08); color: #fde68a; }
.gg-banner[data-estado="pausa"]::before { background: var(--gg-amber); }
.gg-banner[data-estado="off"] { color: var(--gg-muted); }

.gg-estatisticas { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.gg-stat {
  display: flex; flex-direction: column; gap: 1px; min-width: 0; padding: 6px 8px;
  border-radius: 8px; border: 1px solid var(--gg-line); background: rgba(16, 25, 36, .62);
}
.gg-stat span { color: var(--gg-muted); font-size: 8.5px; font-weight: 700; letter-spacing: .07em; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gg-stat b { color: var(--gg-text); font-size: 13px; font-weight: 700; line-height: 1.25; }
.gg-stat b.gg-ok { color: #8de8bd; }
.gg-stat b.gg-bad { color: #fca5a5; }

/* mapa */
.gg-mapa { padding: 9px; display: flex; flex-direction: column; gap: 8px; }
.gg-mapa canvas {
  display: block; width: 100%; height: auto; aspect-ratio: 480 / 220; border-radius: 9px;
  border: 1px solid var(--gg-line); background: #0a121a;
}
.gg-mapa-rodape { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 0 2px; flex-wrap: wrap; }
.gg-legenda { color: var(--gg-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 9.5px; word-break: break-word; }
.gg-dist { color: #c9f7e4; font-size: 11px; font-weight: 700; white-space: nowrap; }

/* blocos de texto / diagn\xF3stico */
.gg-pre {
  margin: 0; padding: 8px 9px; border-radius: 8px; border: 1px solid var(--gg-line);
  background: #0a121a; color: #a7bdd3; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px; line-height: 1.5; white-space: pre-wrap; word-break: break-word;
  max-height: 170px; overflow: auto;
}
.gg-pre-livre { max-height: none; }
.gg-hist {
  display: flex; flex-direction: column; gap: 4px; max-height: 150px; overflow: auto;
  color: var(--gg-text2); font-size: 10px;
}
.gg-hist > div {
  padding: 5px 8px; border-radius: 6px; border: 1px solid var(--gg-line);
  background: rgba(10, 18, 26, .65); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

.gg-rodape {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 8px 14px 10px; border-top: 1px solid var(--gg-line);
  color: var(--gg-muted); font-size: 9.5px; letter-spacing: .02em;
}

.gg-panel::-webkit-scrollbar, .gg-pre::-webkit-scrollbar, .gg-hist::-webkit-scrollbar { width: 8px; height: 8px; }
.gg-panel::-webkit-scrollbar-track, .gg-pre::-webkit-scrollbar-track, .gg-hist::-webkit-scrollbar-track { background: transparent; }
.gg-panel::-webkit-scrollbar-thumb, .gg-pre::-webkit-scrollbar-thumb, .gg-hist::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, .24); border-radius: 999px;
}
.gg-panel::-webkit-scrollbar-thumb:hover, .gg-pre::-webkit-scrollbar-thumb:hover, .gg-hist::-webkit-scrollbar-thumb:hover {
  background: rgba(148, 163, 184, .4);
}

@keyframes gg-pop { from { opacity: 0; transform: translateY(-5px) scale(.995); } to { opacity: 1; transform: none; } }
@keyframes gg-hud-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }

/* onboarding (A3): wizard de primeira execucao (3 cartoes) */
.gg-onb {
  position: fixed; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center;
  padding: 16px; pointer-events: auto; background: rgba(3, 7, 12, .58);
}
.gg-onb-card {
  width: 500px; max-width: calc(100vw - 24px); max-height: calc(100vh - 32px); overflow: auto;
  padding: 16px 18px 14px; border-radius: 16px; border: 1px solid var(--gg-line-forte);
  background: linear-gradient(180deg, rgba(14, 22, 32, .99), rgba(8, 13, 19, .99));
  box-shadow: 0 28px 70px rgba(0, 0, 0, .66), 0 0 0 1px rgba(255, 255, 255, .025) inset;
}
.gg-onb-top { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.gg-onb-titulo { font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--gg-blue); }
.gg-onb-top .gg-selo { margin-left: auto; }
.gg-onb-card .gg-mini { cursor: pointer; }
.gg-onb-card-tit { margin: 0 0 8px; font-size: 17px; font-weight: 700; color: #f2f7fc; }
.gg-onb-card-txt { margin: 0 0 12px; color: var(--gg-text2); font-size: 12.5px; line-height: 1.55; white-space: pre-line; }
.gg-onb-status {
  margin: 0 0 10px; padding: 7px 9px; border-radius: 8px; border: 1px solid var(--gg-line);
  background: rgba(124, 196, 255, .07); color: #b9d6f2; font-size: 11.5px; line-height: 1.45;
}
.gg-onb-status[data-tom="ok"] { color: #8de8bd; border-color: rgba(52, 211, 153, .35); background: rgba(52, 211, 153, .09); }
.gg-onb-status[data-tom="aviso"] { color: #fcd34d; border-color: rgba(251, 191, 36, .38); background: rgba(251, 191, 36, .09); }
.gg-onb-acoes { display: flex; gap: 8px; flex-wrap: wrap; margin: 4px 0 12px; }
.gg-onb-acoes .gg-botao, .gg-onb-nav .gg-botao, .gg-onb-rodape .gg-mini { cursor: pointer; }
.gg-onb-rodape { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-top: 10px; border-top: 1px solid var(--gg-line); }
.gg-onb-nav { display: inline-flex; gap: 8px; margin-left: auto; }
.gg-idioma { display: inline-flex; align-items: center; }
.gg-idioma select { background: #0d1722; color: #e6edf5; border: 1px solid #223243; border-radius: 6px; padding: 2px 4px; font: inherit; font-size: 11px; cursor: pointer; }
.gg-meta-busca { display: flex; gap: 8px; align-items: center; margin-bottom: 10px; flex-wrap: wrap; }
.gg-meta-busca input[type=search], .gg-meta-busca select { background: #0d1722; color: #e6edf5; border: 1px solid #223243; border-radius: 8px; padding: 6px 8px; font: inherit; }
.gg-meta-busca input[type=search] { flex: 1; min-width: 180px; }
.gg-meta-contagem { font-size: 11px; color: #7b8da2; margin-left: auto; }
.gg-meta-lista { display: grid; gap: 8px; max-height: 360px; overflow: auto; padding-right: 2px; }
.gg-meta-card { background: #0d1722; border: 1px solid #1b2a3a; border-radius: 10px; padding: 10px 12px; }
.gg-meta-top { display: flex; align-items: center; gap: 8px; justify-content: space-between; }
.gg-meta-nome { font-weight: 700; color: #e6edf5; }
.gg-meta-tier { font-weight: 800; font-size: 11px; padding: 2px 8px; border-radius: 999px; border: 1px solid #2c4258; color: #cfe0f2; }
.gg-meta-tier[data-tier="S"] { color: #fcd34d; border-color: #7a5b14; }
.gg-meta-tier[data-tier="A"] { color: #6ee7b7; border-color: #1d6b52; }
.gg-meta-linhas { margin-top: 6px; display: grid; gap: 3px; font-size: 12px; color: #a9b8ca; line-height: 1.35; }
.gg-meta-linhas b { color: #cfe0f2; font-weight: 600; }
.gg-meta-dica { color: #fcd34d; }
.gg-quiz { margin-top: 12px; }
.gg-quiz-controles { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin: 8px 0; }
.gg-quiz-controles label { display: inline-flex; align-items: center; gap: 5px; color: var(--gg-muted); font-size: 10px; font-weight: 600; }
.gg-quiz-controles select { background: #0d1722; color: #e6edf5; border: 1px solid #223243; border-radius: 8px; padding: 5px 7px; font: inherit; font-size: 11px; cursor: pointer; }
.gg-quiz-placar { color: #7b8da2; font-size: 10.5px; margin: 4px 0 2px; }
.gg-quiz-enunciado { margin: 8px 0 4px; color: #e6edf5; font-size: 12px; font-weight: 600; line-height: 1.4; }
.gg-quiz-sub { margin: 0 0 6px; color: #7b8da2; font-size: 10.5px; }
.gg-quiz-opcoes { display: grid; gap: 5px; margin-top: 6px; }
.gg-quiz-opcao { text-align: left; }
.gg-quiz-opcao[data-estado="ok"] { border-color: rgba(52, 211, 153, .6); background: rgba(52, 211, 153, .12); color: #c9f7e4; }
.gg-quiz-opcao[data-estado="erro"] { border-color: rgba(248, 113, 113, .55); background: rgba(248, 113, 113, .1); color: #fca5a5; }
.gg-quiz-acoes { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.gg-quiz-resposta { margin: 6px 0; padding: 7px 9px; border-radius: 8px; border: 1px solid var(--gg-line); background: rgba(16, 25, 36, .62); color: #fcd34d; font-size: 11.5px; line-height: 1.45; }
.gg-quiz-feedback { margin: 6px 0 0; font-size: 11px; font-weight: 600; color: var(--gg-text2); }
.gg-quiz-feedback[data-tom="ok"] { color: #8de8bd; }
.gg-quiz-feedback[data-tom="erro"] { color: #fca5a5; }
@media (prefers-reduced-motion: reduce) {
  .gg-panel, .gg-hud { animation: none; }
  .gg-wrap * { transition: none !important; }
}
@media (max-width: 600px) {
  .gg-grade { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gg-dado-largo { grid-column: span 1; }
  .gg-estatisticas { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gg-presets { grid-template-columns: 1fr; }
  .gg-wrap input[type=range] { width: 110px; }
}
`;
  function escaparAtributo(texto3) {
    return texto3.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function htmlRotulo(c, lang) {
    const rotulo = rotuloControleLang(c.id, lang, c.rotulo);
    const detalheTxt = detalheControleLang(c.id, lang, c.detalhe);
    const detalhe = detalheTxt ? `<small class="gg-detalhe">${escaparAtributo(detalheTxt)}</small>` : "";
    return `<span class="gg-rotulo"><span>${escaparAtributo(rotulo)}${c.hotkey ? ` <kbd>${escaparAtributo(c.hotkey)}</kbd>` : ""}</span>${detalhe}</span>`;
  }
  function htmlOpcoes(c, lang) {
    const mapa = ROTULOS_OPCOES[c.id];
    return (c.opcoes ?? []).map((o) => {
      const pt = mapa?.[o] ?? o;
      return `<option value="${escaparAtributo(o)}">${escaparAtributo(rotuloOpcaoLang(c.id, o, lang, pt))}</option>`;
    }).join("");
  }
  function htmlControle(c, lang) {
    const rotulo = htmlRotulo(c, lang);
    const tip = dicaControleLang(c.id, lang, dicaControle(c.id));
    const title = tip !== "" ? ` title="${escaparAtributo(tip)}"` : "";
    const rotuloBtn = rotuloControleLang(c.id, lang, c.rotulo);
    switch (c.tipo) {
      case "toggle":
        return `<label class="gg-linha gg-linha-toggle" data-linha="${c.id}"${title}>${rotulo}<span class="gg-switch"><input type="checkbox" role="switch" data-controle="${c.id}"><span class="gg-knob" aria-hidden="true"></span></span></label>`;
      case "dropdown":
        return `<label class="gg-linha" data-linha="${c.id}"${title}>${rotulo}<select data-controle="${c.id}">${htmlOpcoes(c, lang)}</select></label>`;
      case "slider":
        return `<label class="gg-linha" data-linha="${c.id}"${title}>${rotulo}<span class="gg-slider-wrap"><input type="range" data-controle="${c.id}" min="${c.min}" max="${c.max}" step="${c.step}"><output data-saida="${c.id}"></output></span></label>`;
      case "keybind":
        return `<div class="gg-linha" data-linha="${c.id}"${title}>${rotulo}<button type="button" class="gg-tecla" data-controle="${c.id}">${rotuloTecla(String(c.padrao ?? ""))}</button></div>`;
      case "button":
        return `<div class="gg-linha gg-linha-acao" data-linha="${c.id}"><button type="button" class="gg-botao" data-controle="${c.id}"${title}>${escaparAtributo(rotuloBtn)}</button></div>`;
    }
  }
  function htmlControles(itens, lang) {
    if (itens.length === 0) return "";
    return `<div class="gg-controles">${itens.map((c) => htmlControle(c, lang)).join("")}</div>`;
  }
  function htmlAbas(lang) {
    const grupos = BLOCOS_PAINEL.map((b2) => {
      const rotuloBloco = lang !== "pt" && b2.id === "resolver" ? tt(lang, "ui.resolver") : b2.rotulo;
      const botoes = b2.abas.map((id) => {
        const a = ABAS.find((x) => x.id === id);
        if (!a) return "";
        const rotulo = rotuloAbaLang(a.id, lang, ROTULOS_ABAS[a.id]);
        return `<button type="button" class="gg-aba" role="tab" aria-selected="false" data-aba="${a.id}" title="${escaparAtributo(`${rotuloBloco}: ${b2.descricao}`)}">${escaparAtributo(rotulo)}</button>`;
      }).join("");
      return `<span class="gg-grupo-abas" data-grupo-abas="${b2.id}">${botoes}</span>`;
    }).join("");
    const estudo = ABAS.filter((a) => ABAS_ESTUDO.includes(a.id) && !ABAS_AVANCADAS.includes(a.id)).map((a) => {
      const titulo = introLang(a.id, lang, INTRO_ABAS[a.id]).titulo;
      return `<button type="button" class="gg-aba" role="tab" aria-selected="false" data-aba="${a.id}" title="${escaparAtributo(titulo)}">${escaparAtributo(rotuloAbaLang(a.id, lang, ROTULOS_ABAS[a.id]))}</button>`;
    }).join("");
    const avancadas = ABAS.filter((a) => ABAS_AVANCADAS.includes(a.id)).map((a) => `<button type="button" class="gg-aba" role="tab" aria-selected="false" data-aba="${a.id}" title="${escaparAtributo(tt(lang, "ui.abaAvancada"))}">${escaparAtributo(rotuloAbaLang(a.id, lang, ROTULOS_ABAS[a.id]))}</button>`).join("");
    return `${grupos}${estudo !== "" ? `<span class="gg-grupo-abas" data-grupo-estudo>${estudo}</span>` : ""}<span class="gg-grupo-abas gg-grupo-avancado" data-grupo-avancado>${avancadas}</span>`;
  }
  function htmlIntro(aba, lang) {
    const intro = introLang(aba, lang, INTRO_ABAS[aba]);
    const nota = notaLang(aba, lang, NOTAS_ABA[aba]);
    return `<header class="gg-intro"><h2 class="gg-bloco-nome">${escaparAtributo(intro.titulo)}</h2><p class="gg-bloco-desc">${escaparAtributo(intro.descricao)}</p><p class="gg-nota-aba">${escaparAtributo(nota)}</p></header>`;
  }
  function htmlMeta(lang) {
    const opcoesTier = TIERS_META.map((tier) => `<option value="${tier}">${tier}</option>`).join("");
    const opcoesModo = MODOS_QUIZ.map(
      (m) => `<option value="${m}">${escaparAtributo(tt(lang, m === "flashcard" ? "quiz.modo.flashcard" : "quiz.modo.multipla"))}</option>`
    ).join("");
    const opcoesCampo = [
      `<option value="aleatoria">${escaparAtributo(tt(lang, "quiz.campo.aleatoria"))}</option>`,
      ...CAMPOS_PISTA_QUIZ.map(
        (c) => `<option value="${c}">${escaparAtributo(tt(lang, `meta.${c}`))}</option>`
      )
    ].join("");
    return `<div class="gg-meta-busca">
  <input type="search" data-meta-busca placeholder="${escaparAtributo(tt(lang, "meta.buscaPlaceholder"))}" aria-label="${escaparAtributo(tt(lang, "meta.buscaAria"))}">
  <select data-meta-tier aria-label="${escaparAtributo(tt(lang, "meta.filtroTier"))}"><option value="todos">${escaparAtributo(tt(lang, "meta.todos"))}</option>${opcoesTier}</select>
  <span class="gg-meta-contagem" data-meta-contagem></span>
</div>
<div class="gg-meta-lista" data-meta-lista></div>
<div class="gg-cartao gg-quiz" data-quiz>
  <div class="gg-cartao-cab">
    <span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "quiz.titulo"))}</span>
    <span class="gg-selo" data-quiz-selo></span>
  </div>
  <p class="gg-nota-rodape">${escaparAtributo(tt(lang, "quiz.descricao"))}</p>
  <div class="gg-quiz-controles">
    <label>${escaparAtributo(tt(lang, "quiz.modo"))} <select data-quiz-modo>${opcoesModo}</select></label>
    <label>${escaparAtributo(tt(lang, "quiz.campo"))} <select data-quiz-campo>${opcoesCampo}</select></label>
    <button type="button" class="gg-botao gg-botao-mini gg-botao-destaque" data-quiz-acao="iniciar">${escaparAtributo(tt(lang, "quiz.iniciar"))}</button>
  </div>
  <div class="gg-quiz-placar" data-quiz-placar></div>
  <div data-quiz-corpo></div>
  <p class="gg-nota-rodape">${escaparAtributo(tt(lang, "quiz.atalhos"))}</p>
</div>`;
  }
  function htmlExtrasAntes(aba, lang) {
    switch (aba) {
      case "locator":
        return `<div class="gg-cartao gg-resumo" data-resumo>
  <div class="gg-resumo-cab">
    <span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.ultimaResolucao"))}</span>
    <span class="gg-resumo-cab-dir"><span class="gg-selo" data-resumo-fonte>\u2014</span><button type="button" class="gg-mini" data-copiar-coord title="${escaparAtributo(tt(lang, "ui.copiarCoordTitle"))}" disabled>${escaparAtributo(tt(lang, "ui.copiar"))}</button></span>
  </div>
  <div class="gg-coord" data-resumo-coord data-estado="neutro">${escaparAtributo(tt(lang, "ui.aguardandoPano"))}</div>
  <div class="gg-grade">
    <div class="gg-dado"><span>${escaparAtributo(tt(lang, "ui.pais"))}</span><b data-resumo-pais>\u2014</b></div>
    <div class="gg-dado"><span>${escaparAtributo(tt(lang, "ui.onde"))}</span><b data-resumo-onde>\u2014</b></div>
    <div class="gg-dado"><span>${escaparAtributo(tt(lang, "ui.confianca"))}</span><b data-resumo-conf>\u2014</b></div>
    <div class="gg-dado"><span>${escaparAtributo(tt(lang, "ui.palpite"))}</span><b data-resumo-palpite>\u2014</b></div>
    <div class="gg-dado"><span>${escaparAtributo(tt(lang, "ui.distancia"))}</span><b data-resumo-dist>\u2014</b></div>
    <div class="gg-dado"><span>${escaparAtributo(tt(lang, "ui.latencia"))}</span><b data-resumo-latencia>\u2014</b></div>
  </div>
  <div class="gg-rodape-cartao"><span>${escaparAtributo(tt(lang, "ui.pano"))}</span><code data-resumo-pano>\u2014</code></div>
</div>
<div class="gg-cartao" data-pistas-card>
  <div class="gg-cartao-cab">
    <span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.pistasTitulo"))}</span>
    <span class="gg-selo" data-pistas-selo>\u2014</span>
  </div>
  <div class="gg-pistas-lista" data-pistas-lista><span class="gg-nota-rodape">${escaparAtributo(tt(lang, "ui.pistasVazio"))}</span></div>
  <div class="gg-pistas-tags" data-pistas-tags></div>
  <pre class="gg-pistas-texto" data-pistas-texto style="display:none"></pre>
</div>
<div class="gg-cartao" data-ia-card>
  <div class="gg-cartao-cab">
    <span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.iaTitulo"))}</span>
    <span class="gg-selo" data-ia-selo>\u2014</span>
  </div>
  <div class="gg-pistas-lista" data-ia-lista><span class="gg-nota-rodape">${escaparAtributo(tt(lang, "ui.iaVazio"))}</span></div>
  <div class="gg-rodape-cartao"><span data-ia-modelo>\u2014</span><span data-ia-tempo></span></div>
</div>`;
      case "mapa":
        return `<div class="gg-cartao gg-mapa"><canvas width="480" height="220" data-canvas></canvas><div class="gg-mapa-rodape"><span class="gg-legenda" data-legenda>${escaparAtributo(tt(lang, "ui.legenda", { real: "\u2014", palpite: "\u2014" }))}</span><strong class="gg-dist" data-dist>${escaparAtributo(tt(lang, "ui.distLine", { dist: "\u2014" }))}</strong></div></div>`;
      case "auto":
        return `<p class="gg-banner" data-auto data-estado="off">${escaparAtributo(tt(lang, "ui.autoOffBanner"))}</p>`;
      case "play":
        return `<p class="gg-banner" data-play data-estado="off">${escaparAtributo(tt(lang, "ui.autoplayOff"))}</p>
<div class="gg-estatisticas" data-play-stats style="display:none">
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statPartidas"))}</span><b data-play-partidas>0</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statVitorias"))}</span><b class="gg-ok" data-play-vitorias>0</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statDerrotas"))}</span><b class="gg-bad" data-play-derrotas>0</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statEmpates"))}</span><b data-play-empates>0</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statWinrate"))}</span><b data-play-winrate>\u2014</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statUltimaHora"))}</span><b data-play-hora>0</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statSequencia"))}</span><b data-play-sequencia>0</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statCliques"))}</span><b data-play-cliques>0</b></div>
</div>`;
      case "custom":
        return `<p class="gg-banner" data-custom data-estado="off">${escaparAtributo(tt(lang, "ui.customOff"))}</p>`;
      case "meta":
        return htmlMeta(lang);
      default:
        return "";
    }
  }
  function htmlExtrasDepois(aba, lang) {
    switch (aba) {
      case "human":
        return `<p class="gg-nota-rodape">${escaparAtributo(tt(lang, "ui.humanNota"))}</p>`;
      case "play":
        return `<div class="gg-cartao"><div class="gg-cartao-cab"><span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.partidaAtual"))}</span></div><pre class="gg-pre gg-pre-livre" data-jogo>${escaparAtributo(tt(lang, "ui.partidaAguardando"))}</pre></div>`;
      case "diag":
        return `<div class="gg-cartao"><div class="gg-cartao-cab"><span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.estadoCore"))}</span><button type="button" class="gg-botao gg-botao-destaque gg-botao-mini" data-copiar-diag title="${escaparAtributo(tt(lang, "ui.copiarDiagTitle"))}">${escaparAtributo(tt(lang, "ui.copiarDiag"))}</button></div><pre class="gg-pre" data-diag>diag: \u2014</pre></div>
<div class="gg-cartao"><div class="gg-cartao-cab"><span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.inspecao"))}</span></div><pre class="gg-pre" data-inspecao>${escaparAtributo(tt(lang, "ui.inspecaoVazia"))}</pre></div>
<div class="gg-cartao"><div class="gg-cartao-cab"><span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.historicoRecente"))}</span></div><div class="gg-hist" data-hist>${escaparAtributo(tt(lang, "ui.historicoVazio"))}</div></div>`;
      case "cfg":
        return `<p class="gg-nota-rodape" data-nota-cfg>${escaparAtributo(tt(lang, "ui.cfgNota"))}</p>`;
      default:
        return "";
    }
  }
  function htmlSecao(aba, lang) {
    const todos = CONTROLES.filter((c) => c.aba === aba);
    const basicos = todos.filter((c) => controleEhBasico(c.id));
    const avancados = todos.filter((c) => !controleEhBasico(c.id));
    const grupos = [];
    if (basicos.length > 0) grupos.push(htmlControles(basicos, lang));
    if (avancados.length > 0) {
      const divisor = basicos.length > 0 ? `<div class="gg-divisor">${escaparAtributo(tt(lang, "ui.avancado"))}</div>` : "";
      grupos.push(`<div class="gg-bloco-avancado" data-grupo-controles-avancado style="display:none">${divisor}${htmlControles(avancados, lang)}</div>`);
    }
    return `<section class="gg-secao" role="tabpanel" data-painel="${aba}" aria-hidden="true" style="display:none">${htmlIntro(aba, lang)}${htmlExtrasAntes(aba, lang)}${grupos.join("")}${htmlExtrasDepois(aba, lang)}</section>`;
  }
  function htmlHud(lang) {
    const linha1 = tt(lang, "hud.linha1", { pano: "\u2014", rodada: "\u2014", total: "\u2014", pais: "\u2014" });
    const linha2 = tt(lang, "hud.aguardando");
    return `<div class="gg-hud" data-hud style="display:none">
      <div class="gg-hud-main">
        <span class="gg-hud-dot" aria-hidden="true"></span>
        <div class="gg-hud-text">
          <div class="gg-hud-l1" data-hud-l1>${escaparAtributo(linha1)}</div>
          <div class="gg-hud-l2" data-hud-l2>${escaparAtributo(linha2)}</div>
        </div>
      </div>
      <div class="gg-pais-card" data-pais-card style="display:none"></div>
      <div class="gg-dica" data-dica style="display:none"></div>
      <div class="gg-evento" data-hud-evento data-tom="info" style="display:none"></div>
    </div>`;
  }
  function htmlPresets(lang) {
    return PRESETS.map((p) => {
      const sub = presetTextoLang(p.id, "subtitulo", lang, p.subtitulo);
      const desc = presetTextoLang(p.id, "descricao", lang, p.descricao);
      return `<button type="button" class="gg-preset" data-preset="${p.id}" aria-pressed="false" title="${escaparAtributo(`${p.rotulo}: ${desc}`)}"><span class="gg-preset-topo"><span class="gg-preset-nome">${escaparAtributo(p.rotulo)}</span>${SVG_CHECK}</span>${sub ? `<span class="gg-preset-sub">${escaparAtributo(sub)}</span>` : ""}</button>`;
    }).join("");
  }
  function htmlOnboarding(lang) {
    return `<div class="gg-onb" data-onb style="display:none" role="dialog" aria-modal="true" aria-label="${escaparAtributo(tt(lang, "onb.titulo"))}">
  <section class="gg-onb-card">
    <div class="gg-onb-top">
      <span class="gg-onb-titulo">${escaparAtributo(tt(lang, "onb.titulo"))}</span>
      <span class="gg-selo" data-onb-passo></span>
      <button type="button" class="gg-mini" data-onb-fechar aria-label="${escaparAtributo(tt(lang, "onb.fechar"))}">\xD7</button>
    </div>
    <h3 class="gg-onb-card-tit" data-onb-card-titulo></h3>
    <p class="gg-onb-card-txt" data-onb-card-texto></p>
    <p class="gg-onb-status" data-onb-steam style="display:none"></p>
    <p class="gg-onb-status" data-onb-update style="display:none"></p>
    <div class="gg-onb-acoes" data-onb-acoes style="display:none">
      <button type="button" class="gg-botao" data-onb-extensao>${escaparAtributo(tt(lang, "onb.cartao3.extensao"))}</button>
      <button type="button" class="gg-botao" data-onb-update-btn>${escaparAtributo(tt(lang, "onb.cartao3.update"))}</button>
    </div>
    <div class="gg-onb-rodape">
      <button type="button" class="gg-mini" data-onb-pular>${escaparAtributo(tt(lang, "onb.pular"))}</button>
      <span class="gg-onb-nav">
        <button type="button" class="gg-botao" data-onb-anterior>${escaparAtributo(tt(lang, "onb.anterior"))}</button>
        <button type="button" class="gg-botao gg-botao-destaque" data-onb-proximo>${escaparAtributo(tt(lang, "onb.proximo"))}</button>
      </span>
    </div>
  </section>
</div>`;
  }
  function htmlPainel(lang) {
    const abasHtml = htmlAbas(lang);
    const corpoHtml = ABAS.map((a) => htmlSecao(a.id, lang)).join("");
    const presetsHtml = htmlPresets(lang);
    const [hudHtml] = [htmlHud(lang)];
    return `${hudHtml}
    <div class="gg-panel" data-painel style="display:none" role="dialog" aria-label="GeoGuessr Menu">
      <div class="gg-topo">
        <div class="gg-cab">
          <span class="gg-marca" aria-hidden="true">${SVG_LOGO}</span>
          <span class="gg-marca-txt">
            <span class="gg-titulo" title="${escaparAtributo(tt(lang, "ui.tituloTitle"))}">GeoGuessr Menu</span>
            <span class="gg-subtitulo">${escaparAtributo(tt(lang, "ui.subtitulo"))}</span>
          </span>
          <span class="gg-status" data-status data-variante="neutro" role="status" title="${escaparAtributo(tt(lang, "ui.statusTitle"))}">${escaparAtributo(tt(lang, "status.aguardando"))}</span>
          <span class="gg-idioma"><select data-idioma title="${escaparAtributo(tt(lang, "ui.idiomaTitle"))}" aria-label="${escaparAtributo(tt(lang, "ui.idiomaAria"))}">${IDIOMAS.map((id) => `<option value="${id}"${lang === id ? " selected" : ""}>${id.toUpperCase()}</option>`).join("")}</select></span>
          <button type="button" class="gg-btn gg-pausa" data-acao="pausa" title="${escaparAtributo(tt(lang, "ui.pausaTitle"))}" style="display:none">${escaparAtributo(tt(lang, "ui.pausar"))}</button>
          <button type="button" class="gg-icone gg-kill" data-acao="kill" title="${escaparAtributo(tt(lang, "ui.killBtn", { tecla: "F9" }))}" aria-label="${escaparAtributo(tt(lang, "ui.killBtn", { tecla: "F9" }))}">${SVG_POWER}</button>
          <button type="button" class="gg-icone" data-acao="fechar" title="${escaparAtributo(tt(lang, "ui.fecharBtn", { tecla: "RShift" }))}" aria-label="${escaparAtributo(tt(lang, "ui.fecharBtn", { tecla: "RShift" }))}">\xD7</button>
        </div>
        <div class="gg-modos">
          <div class="gg-micro">${escaparAtributo(tt(lang, "ui.modo"))}</div>
          <div class="gg-presets" role="group" aria-label="${escaparAtributo(tt(lang, "ui.presetsAria"))}">${presetsHtml}</div>
          <p class="gg-preset-desc" data-preset-desc>\u2014</p>
        </div>
        <div class="gg-abas" data-abas role="tablist" aria-label="${escaparAtributo(tt(lang, "ui.abasAria"))}">${abasHtml}<label class="gg-avancado" title="${escaparAtributo(tt(lang, "ui.avancadoTitle"))}"><span class="gg-switch gg-switch-mini"><input type="checkbox" data-toggle-avancado><span class="gg-knob" aria-hidden="true"></span></span>${escaparAtributo(tt(lang, "ui.avancado"))}</label></div>
      </div>
      <div class="gg-corpo">${corpoHtml}</div>
      <div class="gg-rodape" data-hint-atalhos>${escaparAtributo(tt(lang, "ui.hint", { hotkey: "RShift", kill: "F9" }))}</div>
    </div>
    ${htmlOnboarding(lang)}`;
  }
  function criarUi(doc, acoes, configInicial) {
    const host = doc.createElement("div");
    host.id = gerarIdHost();
    host.setAttribute("data-gg-host", "1");
    host.style.cssText = "all: initial; position: fixed; top: 0; left: 0; width: 0; height: 0; z-index: 2147483647;";
    const shadow = host.attachShadow({ mode: "closed" });
    const style = doc.createElement("style");
    style.textContent = CSS;
    shadow.appendChild(style);
    const wrap = doc.createElement("div");
    wrap.className = "gg-wrap";
    let idiomaRenderizado = langDe(configInicial);
    wrap.innerHTML = htmlPainel(idiomaRenderizado);
    shadow.appendChild(wrap);
    const destino = doc.body ?? doc.documentElement;
    destino.appendChild(host);
    let anexado = true;
    let abaAtiva = "locator";
    let painelAberto = false;
    let removido = false;
    let capturando = null;
    let inspecaoTexto = "inspe\xE7\xE3o: \u2014";
    let ultimoEstado = null;
    let ultimaConfig = configInicial;
    let ultimosExtras = {};
    let modoAvancado = false;
    let dicaMostrada = false;
    let dicaTimer = null;
    let eventoHudTimer = null;
    let ultimoEventoHudSeq = 0;
    let copiarTimer = null;
    let onbCartao = 0;
    let onbConcluido = false;
    let quizModo = "multipla";
    let quizCampo = "aleatoria";
    let quizEstado = criarEstadoQuiz();
    let quizPergunta = null;
    let quizRespondida = null;
    let quizRevelado = false;
    let quizAvaliado = false;
    let quizAcertou = null;
    function q(seletor) {
      return shadow.querySelector(seletor);
    }
    function setTexto(seletor, valor) {
      const el = q(seletor);
      if (el) el.textContent = valor;
    }
    function setDisplay(seletor, visivel) {
      const el = q(seletor);
      if (el) el.style.display = visivel ? "block" : "none";
    }
    function sincronizarControles(config) {
      for (const c of CONTROLES) {
        if (c.tipo === "button") continue;
        const el = q(`[data-controle="${c.id}"]`);
        if (!el) continue;
        const focado = shadow.activeElement === el;
        const valor = lerControle(config, c.id);
        switch (c.tipo) {
          case "toggle": {
            const input = el;
            if (!focado) input.checked = valor === true;
            break;
          }
          case "dropdown": {
            const select = el;
            if (!focado) select.value = String(valor ?? "");
            break;
          }
          case "slider": {
            const input = el;
            if (!focado) input.value = String(valor ?? "");
            const out = q(`[data-saida="${c.id}"]`);
            if (out) out.textContent = `${String(valor ?? "")}${c.unidade ? ` ${c.unidade}` : ""}`;
            break;
          }
          case "keybind": {
            if (!capturando || capturando.id !== c.id) el.textContent = rotuloTecla(String(valor ?? ""));
            break;
          }
        }
      }
      const lang = langDe(config);
      const notaCfg = q("[data-nota-cfg]");
      if (notaCfg) {
        notaCfg.textContent = tt(lang, "ui.cfgNotaLonga", {
          hotkey: rotuloTecla(config.cfg.hotkey),
          kill: rotuloTecla(config.cfg.kill)
        });
      }
      const hint = q("[data-hint-atalhos]");
      if (hint) {
        hint.textContent = tt(lang, "ui.hint", {
          hotkey: rotuloTecla(config.cfg.hotkey),
          kill: rotuloTecla(config.cfg.kill)
        });
      }
      const killBtn = q('[data-acao="kill"]');
      if (killBtn) {
        const rotuloKill = tt(lang, "ui.killBtn", { tecla: rotuloTecla(config.cfg.kill) });
        killBtn.title = rotuloKill;
        killBtn.setAttribute("aria-label", rotuloKill);
      }
      const fecharBtn = q('[data-acao="fechar"]');
      if (fecharBtn) {
        const rotuloFechar = tt(lang, "ui.fecharBtn", { tecla: rotuloTecla(config.cfg.hotkey) });
        fecharBtn.title = rotuloFechar;
        fecharBtn.setAttribute("aria-label", rotuloFechar);
      }
    }
    function renderizarMeta(config) {
      const lista = q("[data-meta-lista]");
      if (!lista) return;
      const lang = langDe(config);
      const buscaEl = q("[data-meta-busca]");
      const tierEl = q("[data-meta-tier]");
      const busca = buscaEl?.value ?? "";
      const tierBruto = tierEl?.value ?? "todos";
      const tier = TIERS_META.includes(tierBruto) ? tierBruto : "todos";
      const itens = buscarPaisesMeta(busca, tier);
      setTexto("[data-meta-contagem]", tt(lang, "meta.contagem", { n: itens.length, total: PAISES_META.length }));
      if (itens.length === 0) {
        lista.innerHTML = `<p class="gg-nota-rodape">${escaparAtributo(tt(lang, "meta.vazio"))}</p>`;
        return;
      }
      const linha = (rotulo, valor) => `<div><b>${escaparAtributo(rotulo)}:</b> ${escaparAtributo(valor)}</div>`;
      lista.innerHTML = itens.map((p) => {
        const direcao = tt(lang, p.direcao === "esquerda" ? "meta.esquerda" : "meta.direita");
        return `<article class="gg-meta-card" data-pais="${escaparAtributo(p.id)}">
  <div class="gg-meta-top"><span class="gg-meta-nome">${escaparAtributo(nomePaisMeta(p, lang))}</span><span class="gg-meta-tier" data-tier="${p.tier}">${p.tier}</span></div>
  <div class="gg-meta-linhas">
    ${linha(tt(lang, "meta.continente"), textoMeta(p.continente, lang))}
    ${linha(tt(lang, "meta.direcao"), direcao)}
    ${linha(tt(lang, "meta.placas"), textoMeta(p.placas, lang))}
    ${linha(tt(lang, "meta.paisagem"), textoMeta(p.paisagem, lang))}
    ${linha(tt(lang, "meta.bollards"), textoMeta(p.bollards, lang))}
    ${linha(tt(lang, "meta.linhas"), textoMeta(p.linhas, lang))}
    <div class="gg-meta-dica"><b>${escaparAtributo(tt(lang, "meta.dica"))}:</b> ${escaparAtributo(textoMeta(p.dica, lang))}</div>
  </div>
</article>`;
      }).join("");
    }
    function renderizarCardPais(estado, config, lang) {
      const card = q("[data-pais-card]");
      if (!card) return;
      const r = estado.resposta;
      const pais = r && r.ok && r.pais ? paisMetaPorId(r.pais) : null;
      const visivel = estado.ativo && !estado.morto && config.loc.hud && config.cfg.card !== false && pais !== null;
      if (!visivel || !pais) {
        card.style.display = "none";
        card.innerHTML = "";
        return;
      }
      const direcao = tt(lang, pais.direcao === "esquerda" ? "meta.esquerda" : "meta.direita");
      const linha = (rotulo, valor) => `<div><b>${escaparAtributo(rotulo)}:</b> ${escaparAtributo(valor)}</div>`;
      card.innerHTML = `<div class="gg-pais-cab"><span class="gg-pais-nome">${escaparAtributo(nomePaisMeta(pais, lang))}</span><span class="gg-pais-tier" data-tier="${pais.tier}">${pais.tier}</span><span class="gg-pais-cont">${escaparAtributo(textoMeta(pais.continente, lang))}</span></div>
<div class="gg-pais-linhas">
  ${linha(tt(lang, "meta.placas"), textoMeta(pais.placas, lang))}
  ${linha(tt(lang, "meta.direcao"), direcao)}
  ${linha(tt(lang, "meta.bollards"), textoMeta(pais.bollards, lang))}
  <div class="gg-pais-dica"><b>${escaparAtributo(tt(lang, "meta.dica"))}:</b> ${escaparAtributo(textoMeta(pais.dica, lang))}</div>
</div>`;
      card.style.display = "flex";
    }
    function lerSelecaoQuiz() {
      const modoEl = q("[data-quiz-modo]");
      if (modoEl && MODOS_QUIZ.includes(modoEl.value)) quizModo = modoEl.value;
      const campoEl = q("[data-quiz-campo]");
      if (campoEl) {
        const v = campoEl.value;
        if (v === "aleatoria") quizCampo = "aleatoria";
        else if (CAMPOS_PISTA_QUIZ.includes(v)) quizCampo = v;
      }
    }
    function renderizarQuiz(config) {
      const corpo = q("[data-quiz-corpo]");
      if (!corpo) return;
      const lang = langDe(config);
      const modoEl = q("[data-quiz-modo]");
      if (modoEl) modoEl.value = quizModo;
      const campoEl = q("[data-quiz-campo]");
      if (campoEl) campoEl.value = quizCampo;
      const modoAtivo = quizPergunta?.modo ?? quizModo;
      setTexto("[data-quiz-selo]", tt(lang, modoAtivo === "flashcard" ? "quiz.modo.flashcard" : "quiz.modo.multipla"));
      setTexto(
        "[data-quiz-placar]",
        tt(lang, "quiz.placar", {
          acertos: quizEstado.acertos,
          total: quizEstado.total,
          sequencia: quizEstado.sequencia,
          melhor: quizEstado.melhorSequencia
        })
      );
      const pergunta = quizPergunta;
      if (!pergunta) {
        corpo.innerHTML = `<p class="gg-nota-rodape" data-quiz-vazio>${escaparAtributo(tt(lang, "quiz.vazio"))}</p>`;
        return;
      }
      if (pergunta.modo === "flashcard") {
        const partes2 = [
          `<p class="gg-quiz-sub">${escaparAtributo(tt(lang, "quiz.perguntaFlash"))}</p>`,
          `<div class="gg-quiz-enunciado">${escaparAtributo(pergunta.enunciado)}</div>`
        ];
        if (!quizRevelado) {
          partes2.push(
            `<div class="gg-quiz-acoes"><button type="button" class="gg-botao gg-botao-mini gg-botao-destaque" data-quiz-acao="revelar">${escaparAtributo(tt(lang, "quiz.revelar"))}</button></div>`
          );
        } else {
          partes2.push(`<div class="gg-quiz-resposta">${escaparAtributo(pergunta.resposta)}</div>`);
          if (!quizAvaliado) {
            partes2.push(
              `<div class="gg-quiz-acoes"><button type="button" class="gg-botao gg-botao-mini" data-quiz-acao="acertei">${escaparAtributo(tt(lang, "quiz.acertei"))}</button><button type="button" class="gg-botao gg-botao-mini" data-quiz-acao="errei">${escaparAtributo(tt(lang, "quiz.errei"))}</button></div>`
            );
          } else {
            const ok = quizAcertou === true;
            partes2.push(
              `<p class="gg-quiz-feedback" data-quiz-feedback data-tom="${ok ? "ok" : "erro"}">${escaparAtributo(tt(lang, ok ? "quiz.correto" : "quiz.errei"))}</p>`
            );
            partes2.push(
              `<div class="gg-quiz-acoes"><button type="button" class="gg-botao gg-botao-mini gg-botao-destaque" data-quiz-acao="proxima">${escaparAtributo(tt(lang, "quiz.proxima"))}</button></div>`
            );
          }
        }
        corpo.innerHTML = partes2.join("");
        return;
      }
      const partes = [
        `<p class="gg-quiz-sub">${escaparAtributo(tt(lang, "quiz.pergunta"))}</p>`,
        `<div class="gg-quiz-enunciado">${escaparAtributo(pergunta.enunciado)}</div>`
      ];
      const opcoes = [];
      for (let i = 0; i < pergunta.opcoes.length; i++) {
        const texto3 = pergunta.opcoes[i] ?? "";
        let estado = "";
        if (quizRespondida !== null) {
          if (i === pergunta.indiceCorreto) estado = "ok";
          else if (i === quizRespondida) estado = "erro";
        }
        opcoes.push(
          `<button type="button" class="gg-botao gg-quiz-opcao" data-quiz-opcao="${i}"${estado ? ` data-estado="${estado}"` : ""}>${i + 1}. ${escaparAtributo(texto3)}</button>`
        );
      }
      partes.push(`<div class="gg-quiz-opcoes">${opcoes.join("")}</div>`);
      if (quizRespondida !== null) {
        const ok = quizAcertou === true;
        partes.push(
          `<p class="gg-quiz-feedback" data-quiz-feedback data-tom="${ok ? "ok" : "erro"}">${escaparAtributo(ok ? tt(lang, "quiz.correto") : tt(lang, "quiz.incorreto", { resposta: pergunta.resposta }))}</p>`
        );
        partes.push(
          `<div class="gg-quiz-acoes"><button type="button" class="gg-botao gg-botao-mini gg-botao-destaque" data-quiz-acao="proxima">${escaparAtributo(tt(lang, "quiz.proxima"))}</button></div>`
        );
      }
      corpo.innerHTML = partes.join("");
    }
    function iniciarDesafioQuiz(config) {
      lerSelecaoQuiz();
      const lang = langDe(config);
      const anterior = quizPergunta?.paisId ?? null;
      let pais = sortearPaisQuiz(PAISES_META);
      if (pais && anterior !== null && pais.id === anterior && PAISES_META.length > 1) {
        pais = sortearPaisQuiz(PAISES_META.filter((p) => p.id !== anterior)) ?? pais;
      }
      quizRespondida = null;
      quizRevelado = false;
      quizAvaliado = false;
      quizAcertou = null;
      if (!pais) {
        quizPergunta = null;
      } else {
        const campo = quizCampo === "aleatoria" ? void 0 : quizCampo;
        quizPergunta = gerarPerguntaQuiz(pais, PAISES_META, lang, quizModo, Math.random, campo);
      }
      renderizarQuiz(config);
    }
    function responderQuiz(indice, config) {
      const pergunta = quizPergunta;
      if (!pergunta || pergunta.modo !== "multipla" || quizRespondida !== null) return;
      if (!Number.isInteger(indice) || indice < 0 || indice >= pergunta.opcoes.length) return;
      const ok = verificarRespostaQuiz(pergunta, indice);
      quizEstado = atualizarPlacarQuiz(quizEstado, ok);
      quizRespondida = indice;
      quizAcertou = ok;
      renderizarQuiz(config);
    }
    function avaliarFlashcardQuiz(acertou, config) {
      const pergunta = quizPergunta;
      if (!pergunta || pergunta.modo !== "flashcard" || !quizRevelado || quizAvaliado) return;
      quizEstado = atualizarPlacarQuiz(quizEstado, acertou);
      quizAvaliado = true;
      quizAcertou = acertou;
      renderizarQuiz(config);
    }
    function traduzirQuizAtual(lang) {
      const pergunta = quizPergunta;
      if (!pergunta) return;
      const pais = paisMetaPorId(pergunta.paisId);
      if (!pais) return;
      const campo = pergunta.campo === "nome" ? void 0 : pergunta.campo;
      quizPergunta = gerarPerguntaQuiz(pais, PAISES_META, lang, pergunta.modo, Math.random, campo);
      quizRespondida = null;
      quizRevelado = false;
      quizAvaliado = false;
      quizAcertou = null;
    }
    function trocarIdiomaRender(lang) {
      if (capturando) cancelarCaptura();
      const estadoAnterior = ultimoEstado;
      const configAnterior = ultimaConfig;
      const extrasAnteriores = ultimosExtras;
      const painelEstavaAberto = painelAberto;
      traduzirQuizAtual(lang);
      wrap.innerHTML = htmlPainel(lang);
      idiomaRenderizado = lang;
      setDisplay("[data-painel]", painelEstavaAberto);
      aplicarModoAvancado();
      abrirAba(abaAtiva);
      sincronizarControles(configAnterior);
      const sel = q("[data-idioma]");
      if (sel) sel.value = lang;
      renderizarMeta(configAnterior);
      renderizarQuiz(configAnterior);
      if (estadoAnterior) {
        atualizarResumo(estadoAnterior, configAnterior, extrasAnteriores);
        renderizarCardPais(estadoAnterior, configAnterior, lang);
      }
      atualizarOnboarding(configAnterior, extrasAnteriores);
    }
    function desenharMapa(canvas, estado, config) {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#0a121a";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#15212d";
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
        ctx.stroke();
      }
      ctx.font = "600 11px ui-sans-serif, system-ui, sans-serif";
      const r = estado.resposta;
      const real = r && r.ok && r.lat !== null && r.lng !== null ? { lat: r.lat, lng: r.lng } : null;
      const palpite = estado.palpite ? { lat: estado.palpite.lat, lng: estado.palpite.lng } : null;
      let centro = null;
      if (real && palpite) {
        const dLng = normalizarLng(palpite.lng - real.lng);
        centro = { lat: (real.lat + palpite.lat) / 2, lng: normalizarLng(real.lng + dLng / 2) };
      } else {
        centro = real ?? palpite;
      }
      if (!centro) {
        ctx.fillStyle = "#7b8da2";
        ctx.textAlign = "center";
        ctx.fillText(tt(langDe(config), "ui.semCoordenada"), w / 2, h / 2);
        return;
      }
      const opcoes = {
        centroLat: centro.lat,
        centroLng: centro.lng,
        zoom: config.map.zoom,
        largura: w,
        altura: h
      };
      const limitar2 = (p) => ({
        x: Math.min(w - 12, Math.max(12, p.x)),
        y: Math.min(h - 12, Math.max(12, p.y))
      });
      const pr = real ? limitar2(projetarMercator(real.lat, real.lng, opcoes)) : null;
      const pp = palpite ? limitar2(projetarMercator(palpite.lat, palpite.lng, opcoes)) : null;
      if (pr && pp && config.map.line) {
        ctx.save();
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(pr.x, pr.y);
        ctx.lineTo(pp.x, pp.y);
        ctx.stroke();
        ctx.restore();
      }
      const marcador = (p, estilo, cor) => {
        ctx.save();
        ctx.strokeStyle = cor;
        ctx.fillStyle = cor;
        ctx.lineWidth = 1.8;
        if (estilo === "circle") {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 0.22;
          ctx.fill();
        } else if (estilo === "pin") {
          ctx.beginPath();
          ctx.arc(p.x, p.y - 7, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(p.x - 4, p.y - 3.5);
          ctx.lineTo(p.x, p.y + 4.5);
          ctx.lineTo(p.x + 4, p.y - 3.5);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(p.x - 8, p.y);
          ctx.lineTo(p.x + 8, p.y);
          ctx.moveTo(p.x, p.y - 8);
          ctx.lineTo(p.x, p.y + 8);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      };
      const rotulo = (p, nome, cor, dy) => {
        ctx.fillStyle = cor;
        ctx.textAlign = "left";
        ctx.fillText(nome, p.x + 11, Math.min(h - 4, Math.max(10, p.y + dy)));
      };
      if (config.map.marker) {
        const lang = langDe(config);
        if (pr) marcador(pr, config.map.style, "#34d399");
        if (pp) marcador(pp, config.map.style, "#fbbf24");
        if (pr) rotulo(pr, tt(lang, "ui.real"), "#6ee7b7", -8);
        if (pp) rotulo(pp, tt(lang, "ui.palpiteLower"), "#fcd34d", 16);
      }
      if (real && palpite && pr && pp && config.map.dist) {
        ctx.fillStyle = "#a9b8ca";
        ctx.textAlign = "left";
        ctx.fillText(formatarDistancia(haversineM(real, palpite)), 10, h - 10);
      }
    }
    function atualizarMapa(estado, config) {
      const canvas = q("[data-canvas]");
      if (!canvas) return;
      desenharMapa(canvas, estado, config);
      const r = estado.resposta;
      const realTxt = r && r.ok && r.lat !== null && r.lng !== null ? formatarCoord(r.lat, r.lng, config.loc.decimals) : "\u2014";
      const palpiteTxt = estado.palpite ? formatarCoord(estado.palpite.lat, estado.palpite.lng, config.loc.decimals) : "\u2014";
      const lang = langDe(config);
      setTexto("[data-legenda]", tt(lang, "ui.legenda", { real: realTxt, palpite: palpiteTxt }));
      setTexto("[data-dist]", tt(lang, "ui.distLine", { dist: formatarDistancia(distanciaPalpiteM(estado)) }));
    }
    function atualizarDiag(estado, config, extras) {
      const lang = langDe(config);
      const r = estado.resposta;
      const auto = estado.ultimaAuto;
      const respostaTxt = r ? r.ok ? tt(lang, "diagui.respostaOk", {
        coord: formatarCoord(r.lat ?? Number.NaN, r.lng ?? Number.NaN, config.loc.decimals),
        fonte: rotuloFonte(r.fonte),
        latencia: formatarLatencia(r.latencia_ms),
        conf: (r.confianca ?? 0).toFixed(2)
      }) : tt(lang, "diagui.respostaErro", { erro: r.erro ?? "\u2014" }) : "\u2014";
      const linhas = [
        resumoVersoes(),
        resumoAsar(),
        `Steam AppID ${STEAM_APPID}`,
        resumoContadores(estado, lang),
        tt(lang, "diagui.status", { status: estado.status, ativo: estado.ativo, morto: estado.morto }),
        tt(lang, "diagui.pano", {
          pano: estado.pano?.panoId ?? "\u2014",
          rodada: estado.pano?.rodada ?? "\u2014",
          total: estado.pano?.total ?? "\u2014",
          modo: estado.pano?.modo ?? "\u2014"
        }),
        tt(lang, "diagui.resposta", { v: respostaTxt }),
        tt(lang, "diagui.pistas", {
          v: estado.pistas ? `${estado.pistas.fonte} \xB7 ${resumoPistas(estado.pistas) || "\u2014"}${estado.pistas.confianca_ocr !== null ? ` \xB7 ocr ${estado.pistas.confianca_ocr}%` : ""}` : "\u2014"
        }),
        tt(lang, "diagui.ia", {
          v: estado.ia ? estado.ia.ok && estado.ia.candidatos[0] ? `${estado.ia.modelo} \xB7 ${Math.round(estado.ia.candidatos[0].prob * 100)}% \xB7 ${estado.ia.duracao_ms ?? "\u2014"} ms` : `erro ${estado.ia.erro ?? "\u2014"}` : "\u2014"
        }),
        tt(lang, "diagui.auto", { v: auto ? `${auto.acao}: ${auto.motivo}` : "\u2014" }),
        tt(lang, "diagui.frames", { frames: extras.frames ?? 0, estado: config.diag.frames ? "on" : "off" }),
        tt(lang, "diagui.versoes", { exe: VERSOES_APP.exe, pacote: VERSOES_APP.pacote, ipc: VERSOES_APP.ipc })
      ];
      setTexto("[data-diag]", linhas.join("\n"));
      setTexto("[data-inspecao]", inspecaoTexto);
      const hist = q("[data-hist]");
      if (!hist) return;
      hist.textContent = "";
      const itens = (extras.historico ?? []).slice(-8).reverse();
      if (itens.length === 0) {
        hist.textContent = tt(lang, "ui.historicoVazio");
        return;
      }
      for (const e of itens) {
        const linha = doc.createElement("div");
        const partes = [
          e.ts.slice(11, 19),
          truncarPanoId(e.panoId),
          e.auto ?? "",
          e.erro ? `erro:${e.erro}` : "",
          e.distancia_m !== null ? `d=${formatarDistancia(e.distancia_m)}` : ""
        ];
        linha.textContent = partes.filter((p) => p !== "").join(" ");
        hist.appendChild(linha);
      }
    }
    function atualizarPistas(estado, config) {
      const lang = langDe(config);
      const p = estado.pistas;
      const selo = q("[data-pistas-selo]");
      const lista = q("[data-pistas-lista]");
      const tags = q("[data-pistas-tags]");
      const textoEl = q("[data-pistas-texto]");
      if (selo) {
        selo.textContent = p ? `${p.fonte}${p.confianca_ocr !== null ? ` \xB7 ${Math.round(p.confianca_ocr)}%` : ""}${p.duracao_ms !== null ? ` \xB7 ${p.duracao_ms} ms` : ""}` : "\u2014";
      }
      if (lista) {
        lista.textContent = "";
        if (!p) {
          const vazio = doc.createElement("span");
          vazio.className = "gg-nota-rodape";
          vazio.textContent = tt(lang, "ui.pistasVazio");
          lista.appendChild(vazio);
        } else if (p.candidatos.length === 0) {
          const vazio = doc.createElement("span");
          vazio.className = "gg-nota-rodape";
          vazio.textContent = tt(lang, "ui.pistasSemPistas");
          lista.appendChild(vazio);
        } else {
          for (const c of p.candidatos.slice(0, 3)) {
            const linha = doc.createElement("div");
            linha.className = "gg-pista";
            const nome = doc.createElement("b");
            nome.textContent = `${c.pais} ${c.nome} \xB7 ${Math.round(c.confianca * 100)}%`;
            linha.appendChild(nome);
            const motivos = doc.createElement("small");
            motivos.textContent = c.motivos.slice(0, 3).join(" \xB7 ");
            linha.appendChild(motivos);
            lista.appendChild(linha);
          }
        }
      }
      if (tags) {
        tags.textContent = "";
        if (p) {
          const itens = [];
          if (p.idiomas.length > 0) {
            itens.push(`${tt(lang, "ui.pistasIdiomas")}: ${p.idiomas.slice(0, 3).map((i) => `${i.idioma} ${i.pontos}`).join(", ")}`);
          }
          if (p.placas.length > 0) itens.push(`${tt(lang, "ui.pistasPlacas")}: ${p.placas.slice(0, 3).join(", ")}`);
          if (p.tlds.length > 0) itens.push(`${tt(lang, "ui.pistasTlds")}: ${p.tlds.slice(0, 3).map((t2) => `.${t2}`).join(" ")}`);
          if (p.telefones.length > 0) itens.push(`${tt(lang, "ui.pistasTelefones")}: ${p.telefones.slice(0, 3).join(" ")}`);
          for (const item of itens) {
            const tag = doc.createElement("span");
            tag.className = "gg-tag";
            tag.textContent = item;
            tags.appendChild(tag);
          }
        }
      }
      if (textoEl) {
        if (p && p.texto !== "") {
          textoEl.style.display = "";
          textoEl.textContent = p.texto.slice(0, 400);
          textoEl.title = tt(lang, "ui.pistasTexto");
        } else {
          textoEl.style.display = "none";
          textoEl.textContent = "";
        }
      }
      const ia = estado.ia;
      const iaSelo = q("[data-ia-selo]");
      const iaLista = q("[data-ia-lista]");
      if (iaSelo) {
        iaSelo.textContent = ia ? ia.ok ? "GeoCLIP" : "off" : "\u2014";
      }
      if (iaLista) {
        iaLista.textContent = "";
        if (!ia) {
          const vazio = doc.createElement("span");
          vazio.className = "gg-nota-rodape";
          vazio.textContent = tt(lang, "ui.iaVazio");
          iaLista.appendChild(vazio);
        } else if (!ia.ok) {
          const erro = doc.createElement("span");
          erro.className = "gg-nota-rodape";
          erro.textContent = tt(lang, "ui.iaErro", { erro: ia.erro ?? "\u2014" });
          iaLista.appendChild(erro);
        } else {
          for (const c of ia.candidatos.slice(0, 3)) {
            const linha = doc.createElement("div");
            linha.className = "gg-pista";
            const coord = doc.createElement("b");
            const base = tt(lang, "ui.iaCandidato", {
              lat: c.lat.toFixed(3),
              lng: c.lng.toFixed(3),
              pct: Math.round(c.prob * 100)
            });
            coord.textContent = c.pais ? `${c.pais} \xB7 ${base}` : base;
            linha.appendChild(coord);
            iaLista.appendChild(linha);
          }
        }
      }
      setTexto("[data-ia-modelo]", ia ? tt(lang, "ui.iaModelo", { v: ia.modelo }) : "\u2014");
      setTexto("[data-ia-tempo]", ia?.duracao_ms !== null && ia?.duracao_ms !== void 0 ? tt(lang, "ui.iaTempo", { ms: ia.duracao_ms }) : "");
    }
    function atualizarResumo(estado, config, extras = {}) {
      const lang = langDe(config);
      const r = estado.resposta;
      const temCoord = r !== null && r !== void 0 && r.ok === true && r.lat !== null && r.lng !== null;
      const coordEl = q("[data-resumo-coord]");
      if (coordEl) {
        if (temCoord && r && r.lat !== null && r.lng !== null) {
          coordEl.textContent = formatarCoord(r.lat, r.lng, config.loc.decimals);
          coordEl.dataset.estado = "ok";
        } else if (r && !r.ok) {
          coordEl.textContent = `${tt(lang, "ui.falhaResolver")}${r.erro ? `: ${r.erro}` : ""}`;
          coordEl.dataset.estado = "erro";
        } else {
          coordEl.textContent = tt(lang, "ui.aguardandoPano");
          coordEl.dataset.estado = "neutro";
        }
      }
      setTexto("[data-resumo-fonte]", r?.fonte ? rotuloFonte(r.fonte) : "\u2014");
      setTexto("[data-resumo-pais]", config.loc.country ? r?.pais ?? "\u2014" : tt(lang, "ui.oculto"));
      setTexto("[data-resumo-onde]", config.loc.on === true && config.loc.country ? r?.onde ?? "\u2014" : "\u2014");
      setTexto("[data-resumo-latencia]", formatarLatencia(r?.latencia_ms ?? null));
      setTexto("[data-resumo-conf]", r?.confianca !== null && r?.confianca !== void 0 ? r.confianca.toFixed(2) : "\u2014");
      setTexto("[data-resumo-palpite]", estado.palpite ? formatarCoord(estado.palpite.lat, estado.palpite.lng, config.loc.decimals) : "\u2014");
      setTexto("[data-resumo-dist]", formatarDistancia(distanciaPalpiteM(estado)));
      const panoTxt = estado.pano ? tt(lang, "ui.panoRodada", {
        pano: estado.pano.panoId,
        rodada: estado.pano.rodada ?? "\u2014",
        total: estado.pano.total ?? "\u2014"
      }) : "\u2014";
      setTexto("[data-resumo-pano]", panoTxt);
      const copiarBtn = q("[data-copiar-coord]");
      if (copiarBtn) {
        copiarBtn.disabled = !temCoord;
        copiarBtn.title = temCoord ? tt(lang, "ui.copiarCoordTitle") : tt(lang, "ui.semCoordTitle");
      }
      const autoEl = q("[data-auto]");
      if (autoEl) {
        const a = estado.ultimaAuto;
        autoEl.textContent = a ? tt(lang, "ui.ultimaAcao", { acao: a.acao, motivo: a.motivo }) : tt(lang, "ui.autoResumo", {
          pin: config.auto.pin ? tt(lang, "ui.on") : tt(lang, "ui.off"),
          guess: config.auto.submit ? tt(lang, "ui.on") : tt(lang, "ui.off"),
          move: config.auto.only_move ? tt(lang, "ui.sim") : tt(lang, "ui.nao")
        });
        autoEl.dataset.estado = a ? "info" : config.auto.pin ? "ok" : "off";
      }
      const host2 = extras.resumoAutoplay ?? null;
      const playEl = q("[data-play]");
      if (playEl) {
        const partes = [];
        if (config.play.on) {
          const modoTexto = config.play.mode === "team" ? tt(lang, "ui.modoTeam") : config.play.mode === "daily" ? tt(lang, "ui.modoDaily") : config.play.mode === "competitive" ? tt(lang, "ui.modoCompetitive") : tt(lang, "ui.modoSolo");
          partes.push(tt(lang, "ui.autoplayOn", { modo: modoTexto }));
          partes.push(tt(lang, "ui.requeue", { v: config.play.requeue ? tt(lang, "ui.sim") : tt(lang, "ui.nao") }));
          partes.push(tt(lang, "ui.maxHora", { n: config.play.max_hour }));
          partes.push(tt(lang, "ui.cooldown", { n: config.play.cooldown_s }));
          partes.push(
            config.play.max_loss > 0 ? tt(lang, "ui.paraDerrotas", { n: config.play.max_loss }) : tt(lang, "ui.semParadaDerrotas")
          );
          if (config.play.legit) {
            const unidade = config.play.legit_mode === "partidas" ? tt(lang, "ui.partidas") : tt(lang, "ui.vitorias");
            const sufixo = config.play.mode === "team" ? tt(lang, "ui.ignoradoTeam") : config.play.mode === "daily" ? tt(lang, "ui.ignoradoDaily") : config.play.mode === "competitive" ? tt(lang, "ui.ignoradoCompetitive") : "";
            partes.push(tt(lang, "ui.legitResumo", { n: config.play.legit_cada, unidade, sufixo }));
            if (host2) {
              partes.push(
                tt(lang, "ui.ciclo", {
                  atual: config.play.legit_mode === "partidas" ? host2.legitPartidasCiclo : host2.legitVitoriasCiclo,
                  total: config.play.legit_cada,
                  cedidas: host2.legitCedidas
                })
              );
              if (host2.legitCedendo) partes.push(tt(lang, "ui.proximaCedida"));
            }
          }
          if (extras.pausadoAutoplay || host2?.pausado) partes.push(tt(lang, "ui.pausadoF7"));
        } else {
          partes.push(tt(lang, "ui.autoplayOff"));
        }
        if (config.play.on && !host2) partes.push(tt(lang, "ui.hostNaoConectado"));
        if (host2) partes.push(tt(lang, "ui.hostFase", { fase: host2.fase, motivo: host2.motivoParada ? ` (${host2.motivoParada})` : "" }));
        playEl.textContent = partes.join(" \xB7 ");
        const hostParado = host2 !== null && host2.motivoParada !== null && (host2.fase === "abortado" || host2.fase === "parado");
        playEl.dataset.estado = extras.pausadoAutoplay || host2?.pausado || hostParado ? "pausa" : config.play.on ? host2 ? "ok" : "info" : "off";
      }
      const statsEl = q("[data-play-stats]");
      if (statsEl) {
        statsEl.style.display = host2 ? "grid" : "none";
        if (host2) {
          const decididas = host2.vitorias + host2.derrotas;
          const winrate = decididas > 0 ? `${(host2.vitorias / decididas * 100).toFixed(1).replace(".", lang === "en" ? "." : ",")}%` : "\u2014";
          setTexto("[data-play-partidas]", String(host2.partidas));
          setTexto("[data-play-vitorias]", String(host2.vitorias));
          setTexto("[data-play-derrotas]", String(host2.derrotas));
          setTexto("[data-play-empates]", String(host2.empates));
          setTexto("[data-play-winrate]", winrate);
          setTexto("[data-play-hora]", `${host2.partidasUltimaHora}/${config.play.max_hour}`);
          setTexto("[data-play-sequencia]", String(host2.sequenciaDerrotas));
          setTexto("[data-play-cliques]", String(host2.cliques));
        }
      }
      const jogoEl = q("[data-jogo]");
      if (jogoEl) {
        const j = extras.jogo;
        jogoEl.textContent = j ? tt(lang, "ui.partidaLinha", {
          modo: String(j.modo ?? "\u2014"),
          movimento: String(j.movimento ?? "\u2014"),
          rodada: String(j.rodadaAtual ?? "\u2014"),
          total: String(j.totalRodadas ?? "\u2014"),
          mult: String(j.multiplicador ?? "\u2014"),
          codigo: String(j.codigo ?? "\u2014")
        }) : tt(lang, "ui.partidaAguardando");
      }
      const customEl = q("[data-custom]");
      if (customEl) {
        customEl.textContent = config.custom.on ? tt(lang, "ui.customOn", {
          modo: config.custom.mode,
          chance: config.custom.chance,
          cooldown: config.custom.cooldown_s
        }) : tt(lang, "ui.customOff");
        customEl.dataset.estado = config.custom.on ? "ok" : "off";
      }
    }
    function atualizarCabecalhoPresets(estado, config, extras) {
      const lang = langDe(config);
      const st = estadoCabecalho(
        estado,
        config,
        {
          resumoAutoplay: extras.resumoAutoplay ?? null,
          pausadoAutoplay: extras.pausadoAutoplay === true
        },
        lang
      );
      const statusEl = q("[data-status]");
      if (statusEl) {
        statusEl.textContent = st.texto;
        statusEl.setAttribute("data-variante", st.variante);
      }
      const pausaBtn = q('[data-acao="pausa"]');
      if (pausaBtn) {
        pausaBtn.textContent = st.pausado ? tt(lang, "ui.retomar") : tt(lang, "ui.pausar");
        pausaBtn.classList.toggle("ativo", st.pausado);
        pausaBtn.title = st.pausado ? tt(lang, "ui.retomaTitle") : tt(lang, "ui.pausaTitle");
        pausaBtn.setAttribute("aria-pressed", st.pausado ? "true" : "false");
        const mostrarPausa = config.play.on === true || st.pausado || extras.pausadoAutoplay === true || extras.resumoAutoplay?.pausado === true;
        pausaBtn.style.display = mostrarPausa ? "" : "none";
      }
      const presetAtivo = detectarPreset(config);
      for (const p of PRESETS) {
        const botao = q(`[data-preset="${p.id}"]`);
        if (!botao) continue;
        botao.classList.toggle("ativo", p.id === presetAtivo);
        botao.setAttribute("aria-pressed", p.id === presetAtivo ? "true" : "false");
      }
      const preset = PRESETS.find((p) => p.id === presetAtivo);
      setTexto(
        "[data-preset-desc]",
        preset ? presetTextoLang(preset.id, "descricao", lang, preset.descricao) : tt(lang, "ui.presetCustom")
      );
    }
    function aplicarModoAvancado() {
      for (const el of shadow.querySelectorAll("[data-linha]")) {
        const id = el.getAttribute("data-linha") ?? "";
        el.style.display = modoAvancado || controleEhBasico(id) ? "" : "none";
      }
      for (const grupo of shadow.querySelectorAll("[data-grupo-controles-avancado]")) {
        grupo.style.display = modoAvancado ? "flex" : "none";
      }
      const avancadas = q("[data-grupo-avancado]");
      if (avancadas) avancadas.style.display = modoAvancado ? "flex" : "none";
      const chk = q("[data-toggle-avancado]");
      if (chk) chk.checked = modoAvancado;
    }
    function atualizarDicaHud(estado, config, extras) {
      if (dicaMostrada) return;
      const texto3 = extras.dicaHud;
      if (typeof texto3 !== "string" || texto3 === "") return;
      if (!estado.ativo || estado.morto || config.loc.hud !== true || config.cfg.streamer === true) return;
      dicaMostrada = true;
      const dicaEl = q("[data-dica]");
      if (dicaEl) {
        dicaEl.textContent = texto3;
        dicaEl.style.display = "flex";
      }
      acoes.dicaExibida();
      if (dicaTimer !== null) clearTimeout(dicaTimer);
      dicaTimer = setTimeout(() => {
        dicaTimer = null;
        const el = q("[data-dica]");
        if (el) {
          el.style.display = "none";
          el.textContent = "";
        }
      }, DICA_MS);
    }
    function atualizarEventoHud(config, extras) {
      const ev = extras.eventoHud ?? null;
      const seq = typeof extras.eventoHudSeq === "number" && Number.isFinite(extras.eventoHudSeq) ? Math.trunc(extras.eventoHudSeq) : 0;
      if (ev === null || seq <= 0 || seq === ultimoEventoHudSeq) return;
      if (config.cfg.streamer === true) return;
      ultimoEventoHudSeq = seq;
      const el = q("[data-hud-evento]");
      if (!el) return;
      el.textContent = ev.texto;
      el.dataset.tom = ev.tom;
      el.style.display = "block";
      if (eventoHudTimer !== null) clearTimeout(eventoHudTimer);
      eventoHudTimer = setTimeout(() => {
        eventoHudTimer = null;
        const atual = q("[data-hud-evento]");
        if (atual) {
          atual.style.display = "none";
          atual.textContent = "";
        }
      }, DICA_MS);
    }
    function atualizarOnboarding(config, extras) {
      const onb = q("[data-onb]");
      if (!onb) return;
      const lang = langDe(config);
      const info = extras.onboarding;
      const pendente = info?.pendente === true && !onbConcluido && config.cfg.streamer !== true;
      if (!pendente) {
        onb.style.display = "none";
        return;
      }
      onb.style.display = "flex";
      if (onbCartao < 0 || onbCartao > 2) onbCartao = 0;
      const atual = onbCartao + 1;
      const hotkey = rotuloTecla(config.cfg.hotkey);
      const kill = rotuloTecla(config.cfg.kill);
      setTexto("[data-onb-passo]", tt(lang, "onb.passo", { atual, total: 3 }));
      setTexto("[data-onb-card-titulo]", tt(lang, `onb.cartao${atual}.titulo`));
      setTexto(
        "[data-onb-card-texto]",
        tt(lang, `onb.cartao${atual}.texto`, { hotkey, kill })
      );
      const steamEl = q("[data-onb-steam]");
      if (steamEl) {
        if (atual === 2 && typeof info?.detectado === "boolean") {
          steamEl.style.display = "";
          steamEl.textContent = tt(
            lang,
            info.detectado ? "onb.cartao2.detectado" : "onb.cartao2.naoDetectado"
          );
          steamEl.dataset.tom = info.detectado ? "ok" : "aviso";
        } else {
          steamEl.style.display = "none";
        }
      }
      const updEl = q("[data-onb-update]");
      if (updEl) {
        const disp = info?.atualizacao;
        if (atual === 3 && typeof disp === "string" && disp !== "") {
          updEl.style.display = "";
          updEl.textContent = tt(lang, "onb.cartao3.updateDisponivel", { versao: disp });
          updEl.dataset.tom = "aviso";
        } else if (atual === 3 && info?.statusUpdate === "sem") {
          updEl.style.display = "";
          updEl.textContent = tt(lang, "onb.cartao3.semAtualizacao");
          updEl.dataset.tom = "ok";
        } else if (atual === 3 && info?.statusUpdate === "erro") {
          updEl.style.display = "";
          updEl.textContent = tt(lang, "onb.cartao3.updateErro");
          updEl.dataset.tom = "aviso";
        } else {
          updEl.style.display = "none";
        }
      }
      const acoesEl = q("[data-onb-acoes]");
      if (acoesEl) acoesEl.style.display = atual === 3 ? "flex" : "none";
      const ant = q("[data-onb-anterior]");
      if (ant) ant.style.display = atual > 1 ? "" : "none";
      const prox = q("[data-onb-proximo]");
      if (prox) prox.textContent = tt(lang, atual === 3 ? "onb.concluir" : "onb.proximo");
      const extBtn = q("[data-onb-extensao]");
      if (extBtn) extBtn.textContent = tt(lang, "onb.cartao3.extensao");
      const updBtn = q("[data-onb-update-btn]");
      if (updBtn) updBtn.textContent = tt(lang, "onb.cartao3.update");
    }
    function concluirOnboarding() {
      onbConcluido = true;
      const onb = q("[data-onb]");
      if (onb) onb.style.display = "none";
      acoes.onboardingConcluido?.();
    }
    function limparHudStreamer() {
      const hud = q("[data-hud]");
      if (hud) {
        hud.style.display = "none";
        hud.classList.toggle("off", false);
      }
      setTexto("[data-hud-l1]", "");
      setTexto("[data-hud-l2]", "");
      const cardEl = q("[data-pais-card]");
      if (cardEl) {
        cardEl.style.display = "none";
        cardEl.innerHTML = "";
      }
      const dicaEl = q("[data-dica]");
      if (dicaEl) {
        dicaEl.style.display = "none";
        dicaEl.textContent = "";
      }
      if (dicaTimer !== null) {
        clearTimeout(dicaTimer);
        dicaTimer = null;
      }
      const eventoEl = q("[data-hud-evento]");
      if (eventoEl) {
        eventoEl.style.display = "none";
        eventoEl.textContent = "";
      }
      if (eventoHudTimer !== null) {
        clearTimeout(eventoHudTimer);
        eventoHudTimer = null;
      }
    }
    function atualizar(estado, config, extras = {}) {
      if (removido) return;
      ultimoEstado = estado;
      ultimaConfig = config;
      ultimosExtras = extras;
      const streamer = config.cfg.streamer === true;
      if (streamer) {
        if (painelAberto) fechar();
        limparHudStreamer();
        if (anexado) {
          try {
            host.remove();
          } catch {
          }
          anexado = false;
        }
        return;
      }
      if (!anexado) {
        try {
          destino.appendChild(host);
          anexado = true;
        } catch {
        }
      }
      const lang = langDe(config);
      if (lang !== idiomaRenderizado) trocarIdiomaRender(lang);
      const linhas = montarLinhasHud(estado, config);
      const hud = q("[data-hud]");
      if (hud) {
        hud.style.display = estado.ativo && !estado.morto && config.loc.hud ? "block" : "none";
        hud.classList.toggle("off", config.loc.on !== true);
      }
      setTexto("[data-hud-l1]", linhas.linha1);
      setTexto("[data-hud-l2]", linhas.linha2);
      renderizarCardPais(estado, config, lang);
      atualizarDicaHud(estado, config, extras);
      atualizarEventoHud(config, extras);
      atualizarCabecalhoPresets(estado, config, extras);
      sincronizarControles(config);
      atualizarResumo(estado, config, extras);
      atualizarPistas(estado, config);
      atualizarDiag(estado, config, extras);
      atualizarMapa(estado, config);
      atualizarOnboarding(config, extras);
    }
    function abrirAba(id) {
      cancelarCaptura();
      const aba = ABAS.find((a) => a.id === id);
      if (!aba) return;
      if (!modoAvancado && ABAS_AVANCADAS.includes(aba.id)) return;
      abaAtiva = aba.id;
      for (const a of ABAS) {
        const botao = q(`[data-aba="${a.id}"]`);
        if (botao) {
          botao.classList.toggle("ativa", a.id === abaAtiva);
          botao.setAttribute("aria-selected", a.id === abaAtiva ? "true" : "false");
        }
        const secao = q(`[data-painel="${a.id}"]`);
        if (secao) {
          secao.style.display = a.id === abaAtiva ? "flex" : "none";
          secao.setAttribute("aria-hidden", a.id === abaAtiva ? "false" : "true");
        }
      }
      const painel = q("[data-painel]");
      if (painel) painel.scrollTop = 0;
      if (ultimoEstado) atualizarMapa(ultimoEstado, ultimaConfig);
    }
    function abrir() {
      if (removido) return;
      if (ultimaConfig.cfg.streamer === true) return;
      painelAberto = true;
      setDisplay("[data-painel]", true);
      if (ultimoEstado) {
        atualizar(ultimoEstado, ultimaConfig, ultimosExtras);
        abrirAba(abaAtiva);
      }
    }
    function fechar() {
      cancelarCaptura();
      painelAberto = false;
      setDisplay("[data-painel]", false);
    }
    function alternar() {
      cancelarCaptura();
      if (painelAberto) fechar();
      else abrir();
    }
    function cancelarCaptura() {
      if (!capturando) return;
      const botao = q(`[data-controle="${capturando.id}"]`);
      if (botao) {
        botao.textContent = capturando.anterior;
        botao.classList.remove("capturando");
      }
      capturando = null;
      sincronizarControles(ultimaConfig);
    }
    function iniciarCaptura(id) {
      if (capturando) cancelarCaptura();
      const botao = q(`[data-controle="${id}"]`);
      capturando = { id, anterior: botao?.textContent ?? "" };
      if (botao) {
        botao.textContent = tt(langDe(ultimaConfig), "ui.pressione");
        botao.classList.add("capturando");
      }
    }
    function tratarCaptura(evento) {
      if (!capturando) return;
      const tecla = teclaDoEvento(evento);
      if (tecla === null) return;
      if (tecla === ultimaConfig.cfg.kill || tecla === ultimaConfig.cfg.hotkey) return;
      evento.preventDefault();
      evento.stopImmediatePropagation();
      if (tecla === "ESCAPE") {
        cancelarCaptura();
        return;
      }
      const { id } = capturando;
      cancelarCaptura();
      acoes.capturarHotkey(id, tecla);
    }
    function soltarFocoQuiz() {
      const ativo = shadow.activeElement;
      if (ativo && typeof ativo.blur === "function") {
        try {
          ativo.blur();
        } catch {
        }
      }
    }
    function copiarCoordenada() {
      const r = ultimoEstado?.resposta;
      if (!r || !r.ok || r.lat === null || r.lng === null) return;
      const texto3 = formatarCoord(r.lat, r.lng, ultimaConfig.loc.decimals);
      const btn = q("[data-copiar-coord]");
      const lang = langDe(ultimaConfig);
      const sinal = (ok) => {
        if (removido || !btn) return;
        btn.textContent = ok ? tt(lang, "ui.copiado") : tt(lang, "ui.falhou");
        btn.dataset.estado = ok ? "ok" : "erro";
        if (copiarTimer !== null) clearTimeout(copiarTimer);
        copiarTimer = setTimeout(() => {
          copiarTimer = null;
          if (removido) return;
          btn.textContent = tt(langDe(ultimaConfig), "ui.copiar");
          delete btn.dataset.estado;
        }, 1400);
      };
      try {
        const nav = globalThis.navigator;
        const escrever = nav?.clipboard?.writeText;
        if (typeof escrever === "function") {
          void escrever.call(nav?.clipboard, texto3).then(
            () => sinal(true),
            () => sinal(false)
          );
          return;
        }
      } catch {
      }
      sinal(false);
    }
    function acionarBotao(id) {
      switch (id) {
        case "diag.export":
          acoes.exportarLog();
          break;
        case "diag.sel":
          acoes.inspecionarSeletores();
          break;
        case "diag.version":
          acoes.mostrarVersao();
          break;
        case "cfg.reset":
          cancelarCaptura();
          acoes.resetarConfig();
          break;
      }
    }
    const aoClicar = (evento) => {
      const alvo = evento.target;
      if (!alvo) return;
      if (alvo.closest("[data-onb-fechar]") || alvo.closest("[data-onb-pular]")) {
        concluirOnboarding();
        return;
      }
      if (alvo.closest("[data-onb-anterior]")) {
        if (onbCartao > 0) onbCartao--;
        atualizarOnboarding(ultimaConfig, ultimosExtras);
        return;
      }
      if (alvo.closest("[data-onb-proximo]")) {
        if (onbCartao < 2) {
          onbCartao++;
          atualizarOnboarding(ultimaConfig, ultimosExtras);
        } else {
          concluirOnboarding();
        }
        return;
      }
      if (alvo.closest("[data-onb-extensao]")) {
        acoes.onboardingAcao?.("extensao");
        return;
      }
      if (alvo.closest("[data-onb-update-btn]")) {
        acoes.onboardingAcao?.("update");
        return;
      }
      if (alvo.closest("[data-copiar-coord]")) {
        copiarCoordenada();
        return;
      }
      const quizAcao = alvo.closest("[data-quiz-acao]")?.getAttribute("data-quiz-acao");
      if (quizAcao) {
        if (quizAcao === "iniciar" || quizAcao === "proxima") iniciarDesafioQuiz(ultimaConfig);
        else if (quizAcao === "revelar") {
          if (quizPergunta?.modo === "flashcard" && !quizRevelado) {
            quizRevelado = true;
            renderizarQuiz(ultimaConfig);
          }
        } else if (quizAcao === "acertei") avaliarFlashcardQuiz(true, ultimaConfig);
        else if (quizAcao === "errei") avaliarFlashcardQuiz(false, ultimaConfig);
        soltarFocoQuiz();
        return;
      }
      const quizOpcao = alvo.closest("[data-quiz-opcao]")?.getAttribute("data-quiz-opcao");
      if (quizOpcao !== null && quizOpcao !== void 0) {
        const indice = Number(quizOpcao);
        if (Number.isInteger(indice)) responderQuiz(indice, ultimaConfig);
        soltarFocoQuiz();
        return;
      }
      const acao = alvo.closest("[data-acao]")?.getAttribute("data-acao");
      if (acao === "fechar") {
        acoes.fecharPainel();
        return;
      }
      if (acao === "kill") {
        acoes.kill();
        return;
      }
      if (acao === "pausa") {
        acoes.alternarPausa();
        return;
      }
      const preset = alvo.closest("[data-preset]")?.getAttribute("data-preset");
      if (preset) {
        acoes.aplicarPreset(preset);
        return;
      }
      if (alvo.closest("[data-copiar-diag]")) {
        acoes.copiarDiagnostico();
        return;
      }
      const aba = alvo.closest("[data-aba]")?.getAttribute("data-aba");
      if (aba) {
        abrirAba(aba);
        return;
      }
      const controle = alvo.closest("[data-controle]");
      const id = controle?.getAttribute("data-controle");
      if (!id) return;
      const spec = CONTROLES.find((c) => c.id === id);
      if (!spec) return;
      if (spec.tipo === "button") acionarBotao(id);
      else if (spec.tipo === "keybind") iniciarCaptura(id);
    };
    const aoMudar = (evento) => {
      const alvo = evento.target;
      if (alvo && alvo.hasAttribute("data-toggle-avancado")) {
        modoAvancado = alvo.checked;
        aplicarModoAvancado();
        const destino2 = !modoAvancado && ABAS_AVANCADAS.includes(abaAtiva) ? "locator" : abaAtiva;
        abrirAba(destino2);
        return;
      }
      if (alvo && alvo.hasAttribute("data-idioma")) {
        const lang = normalizarIdioma(alvo.value);
        if (lang) acoes.setConfig({ "cfg.lang": lang });
        return;
      }
      if (alvo && alvo.hasAttribute("data-meta-tier")) {
        renderizarMeta(ultimaConfig);
        return;
      }
      if (alvo && (alvo.hasAttribute("data-quiz-modo") || alvo.hasAttribute("data-quiz-campo"))) {
        lerSelecaoQuiz();
        if (quizPergunta !== null) iniciarDesafioQuiz(ultimaConfig);
        return;
      }
      const id = alvo?.getAttribute("data-controle");
      if (!id) return;
      const spec = CONTROLES.find((c) => c.id === id);
      if (!spec) return;
      if (spec.tipo === "toggle") acoes.setConfig({ [id]: alvo.checked });
      else if (spec.tipo === "dropdown") acoes.setConfig({ [id]: alvo.value });
    };
    const aoInput = (evento) => {
      const alvo = evento.target;
      if (alvo && alvo.hasAttribute("data-meta-busca")) {
        renderizarMeta(ultimaConfig);
        return;
      }
      const id = alvo?.getAttribute("data-controle");
      if (!id) return;
      const spec = CONTROLES.find((c) => c.id === id);
      if (!spec || spec.tipo !== "slider") return;
      const out = q(`[data-saida="${id}"]`);
      if (out) out.textContent = `${alvo?.value ?? ""}${spec.unidade ? ` ${spec.unidade}` : ""}`;
      acoes.setConfig({ [id]: Number(alvo?.value) });
    };
    const aoTeclar = (evento) => {
      if (capturando) {
        tratarCaptura(evento);
        return;
      }
      if (!painelAberto || abaAtiva !== "meta" || removido) return;
      const focado = shadow.activeElement;
      const tagFoco = focado?.tagName?.toUpperCase?.() ?? "";
      if (tagFoco === "INPUT" || tagFoco === "SELECT" || tagFoco === "TEXTAREA") return;
      const tecla = teclaDoEvento(evento);
      if (tecla === null) return;
      const emControle = tagFoco === "BUTTON" || tagFoco === "A";
      const pergunta = quizPergunta;
      if (!pergunta) {
        if (tecla === "ENTER" && !emControle) {
          evento.preventDefault();
          iniciarDesafioQuiz(ultimaConfig);
        }
        return;
      }
      if (pergunta.modo === "multipla") {
        if (tecla === "1" || tecla === "2" || tecla === "3" || tecla === "4") {
          evento.preventDefault();
          evento.stopPropagation();
          responderQuiz(Number(tecla) - 1, ultimaConfig);
          return;
        }
        if (tecla === "ENTER" && !emControle && quizRespondida !== null) {
          evento.preventDefault();
          iniciarDesafioQuiz(ultimaConfig);
        }
        return;
      }
      if (emControle) return;
      if (tecla === "SPACE" && !quizRevelado) {
        evento.preventDefault();
        quizRevelado = true;
        renderizarQuiz(ultimaConfig);
        return;
      }
      if (quizRevelado && !quizAvaliado && (tecla === "1" || tecla === "2")) {
        evento.preventDefault();
        avaliarFlashcardQuiz(tecla === "1", ultimaConfig);
        return;
      }
      if (tecla === "ENTER" && quizAvaliado) {
        evento.preventDefault();
        iniciarDesafioQuiz(ultimaConfig);
      }
    };
    shadow.addEventListener("click", aoClicar);
    shadow.addEventListener("change", aoMudar);
    shadow.addEventListener("input", aoInput);
    doc.addEventListener("keydown", aoTeclar, true);
    aplicarModoAvancado();
    abrirAba("locator");
    sincronizarControles(configInicial);
    renderizarMeta(configInicial);
    renderizarQuiz(configInicial);
    return {
      host,
      atualizar,
      abrir,
      fechar,
      alternar,
      abrirAba,
      estaAberto: () => painelAberto,
      estaCapturando: () => capturando !== null,
      mostrarInspecao(texto3) {
        inspecaoTexto = texto3.length > 4e3 ? `${texto3.slice(0, 4e3)}\u2026` : texto3;
        setTexto("[data-inspecao]", inspecaoTexto);
      },
      remover() {
        if (removido) return;
        removido = true;
        if (dicaTimer !== null) {
          clearTimeout(dicaTimer);
          dicaTimer = null;
        }
        if (eventoHudTimer !== null) {
          clearTimeout(eventoHudTimer);
          eventoHudTimer = null;
        }
        if (copiarTimer !== null) {
          clearTimeout(copiarTimer);
          copiarTimer = null;
        }
        try {
          doc.removeEventListener("keydown", aoTeclar, true);
        } catch {
        }
        shadow.removeEventListener("click", aoClicar);
        shadow.removeEventListener("change", aoMudar);
        shadow.removeEventListener("input", aoInput);
        if (anexado) {
          try {
            host.remove();
          } catch {
          }
          anexado = false;
        }
        limparHudStreamer();
      }
    };
  }
  function baixarTexto(doc, nome, texto3, tipo = "application/json") {
    try {
      const BlobCtor = globalThis.Blob;
      const URLCtor = globalThis.URL;
      if (!BlobCtor || !URLCtor || typeof URLCtor.createObjectURL !== "function") return false;
      const blob = new BlobCtor([texto3], { type: tipo });
      const url = URLCtor.createObjectURL(blob);
      const a = doc.createElement("a");
      a.href = url;
      a.download = nome;
      a.style.display = "none";
      (doc.body ?? doc.documentElement).appendChild(a);
      a.click();
      a.remove();
      try {
        setTimeout(() => URLCtor.revokeObjectURL(url), 1500);
      } catch {
      }
      return true;
    } catch {
      return false;
    }
  }

  // src/resolver/pano.ts
  var CANONICO = /^[A-Za-z0-9_-]{22}$/;
  var HEX_ASCII = /^(?:[0-9a-fA-F]{2}){22}$/;
  function decodificarHexAscii(hex) {
    let saida = "";
    for (let i = 0; i < hex.length; i += 2) {
      saida += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
    }
    return saida;
  }
  function normalizePanoId(input) {
    if (typeof input !== "string" || input.length === 0) return null;
    if (CANONICO.test(input)) return input;
    if (!HEX_ASCII.test(input)) return null;
    const decodificado = decodificarHexAscii(input);
    return CANONICO.test(decodificado) ? decodificado : null;
  }

  // src/core/gamestate.ts
  var OPCOES_PADRAO = {
    isTeamDuels: false,
    disableHealing: false,
    healingRounds: [],
    maxNumberOfRounds: null,
    roundTime: null,
    isRated: null,
    competitiveGameMode: null,
    roundsWithoutDamageMultiplier: null,
    roundWinMultiplierIncrement: null,
    initialHealth: null,
    mapSlug: null,
    mapName: null
  };
  function objeto(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v) ? v : null;
  }
  function numero(v) {
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  }
  function texto2(v, max = 160) {
    if (typeof v !== "string") return null;
    const t2 = v.trim();
    return t2 === "" ? null : t2.slice(0, max);
  }
  function booleano2(v) {
    return typeof v === "boolean" ? v : null;
  }
  function tentarJson(v) {
    if (typeof v !== "string") return v;
    const t2 = v.trim();
    if (t2 === "" || t2[0] !== "{" && t2[0] !== "[") return v;
    try {
      return JSON.parse(t2);
    } catch {
      return v;
    }
  }
  function epochDe(v) {
    if (typeof v === "number" && Number.isFinite(v)) return v > 1e12 ? Math.trunc(v) : null;
    if (typeof v !== "string" || v.trim() === "") return null;
    const ms = Date.parse(v);
    return Number.isFinite(ms) ? ms : null;
  }
  function acharEstadoDuelo(raiz) {
    const duel = objeto(tentarJson(raiz.duel ?? raiz.payload));
    if (duel !== null) {
      const estado2 = objeto(duel.state ?? duel.estado);
      if (estado2 !== null) return estado2;
    }
    const estado = objeto(raiz.state ?? raiz.estado);
    if (estado !== null && (Array.isArray(estado.teams) || Array.isArray(estado.times) || Array.isArray(estado.rounds))) {
      return estado;
    }
    const payload = tentarJson(raiz.payload);
    const p = objeto(payload);
    if (p !== null && p !== raiz) {
      const interno = objeto(p.duel)?.state ?? p.state;
      const est = objeto(interno);
      if (est !== null) return est;
    }
    return null;
  }
  function desembrulhar(bruto, profundidade = 0) {
    if (profundidade > 8) return null;
    const valor = tentarJson(bruto);
    if (Array.isArray(valor)) {
      for (const item of valor) {
        const r = desembrulhar(item, profundidade + 1);
        if (r !== null) return r;
      }
      return null;
    }
    const obj = objeto(valor);
    if (obj === null) return null;
    const codigo = texto2(obj.code ?? obj.codigo ?? obj.event ?? obj.evento, 80);
    const gameId = texto2(obj.gameId, 80) ?? texto2(objeto(obj.duel)?.gameId, 80) ?? texto2(objeto(objeto(obj.duel)?.state)?.gameId, 80);
    const estadoDuelo = acharEstadoDuelo(obj);
    if (estadoDuelo !== null) {
      return { codigo, gameId, raiz: obj, estadoDuelo };
    }
    const payload = tentarJson(obj.payload);
    if (payload !== obj && payload !== void 0) {
      const interno = desembrulhar(payload, profundidade + 1);
      if (interno !== null) {
        return {
          codigo: interno.codigo ?? codigo,
          gameId: interno.gameId ?? gameId,
          raiz: interno.raiz,
          estadoDuelo: interno.estadoDuelo
        };
      }
    }
    if (codigo !== null && /^(Matchmaking|Duel|Subscribed)/i.test(codigo)) {
      return { codigo, gameId, raiz: obj, estadoDuelo: null };
    }
    return null;
  }
  function parseOpcoes(estado) {
    if (estado === null) return { ...OPCOES_PADRAO, healingRounds: [] };
    const opt = objeto(estado.options) ?? {};
    const mv = objeto(opt.movementOptions) ?? objeto(estado.movementOptions) ?? {};
    const mapa = objeto(opt.map) ?? {};
    const cura = Array.isArray(opt.healingRounds) ? opt.healingRounds.map((n) => numero(n)).filter((n) => n !== null).map((n) => Math.trunc(n)) : [];
    void mv;
    return {
      isTeamDuels: booleano2(opt.isTeamDuels ?? estado.isTeamDuels) === true,
      disableHealing: booleano2(opt.disableHealing) === true,
      healingRounds: cura,
      maxNumberOfRounds: numero(opt.maxNumberOfRounds ?? estado.maxNumberOfRounds),
      roundTime: numero(opt.roundTime),
      isRated: booleano2(opt.isRated),
      competitiveGameMode: texto2(opt.competitiveGameMode, 60),
      roundsWithoutDamageMultiplier: numero(opt.roundsWithoutDamageMultiplier),
      roundWinMultiplierIncrement: numero(opt.roundWinMultiplierIncrement),
      initialHealth: numero(opt.initialHealth ?? estado.initialHealth),
      mapSlug: texto2(opt.mapSlug ?? mapa.slug, 80),
      mapName: texto2(mapa.name, 120)
    };
  }
  function parseMovimento(estado) {
    if (estado === null) return "unknown";
    const opt = objeto(estado.options) ?? {};
    const mv = objeto(opt.movementOptions) ?? objeto(estado.movementOptions);
    if (mv === null) return "unknown";
    const proibeMover = booleano2(mv.forbidMoving);
    const proibeZoom = booleano2(mv.forbidZooming);
    const proibeRot = booleano2(mv.forbidRotating);
    if (proibeMover === true && proibeZoom === true && proibeRot === true) return "nmpz";
    if (proibeMover === true) return "nomove";
    if (proibeMover === false) return "move";
    return "unknown";
  }
  function parseJogador(bruto) {
    const p = objeto(bruto);
    if (p === null) return null;
    const palpites = Array.isArray(p.guesses) ? p.guesses : [];
    let melhor = null;
    for (const g of palpites) {
      const dist = numero(objeto(g)?.distance);
      if (dist !== null && (melhor === null || dist < melhor)) melhor = dist;
    }
    return {
      playerId: texto2(p.playerId ?? p.id, 80),
      countryCode: texto2(p.countryCode, 8)?.toUpperCase() ?? null,
      isSteam: booleano2(p.isSteam) === true,
      helpRequested: booleano2(p.helpRequested) === true,
      palpites: palpites.length,
      melhorErroM: melhor
    };
  }
  function parseResultadoRodada(bruto) {
    const r = objeto(bruto);
    if (r === null) return null;
    return {
      rodada: numero(r.roundNumber ?? r.rodada),
      pontos: numero(r.score ?? r.pontos),
      vidaAntes: numero(r.healthBefore),
      vidaDepois: numero(r.healthAfter),
      dano: numero(r.damageDealt),
      multiplicador: numero(r.multiplier)
    };
  }
  function parseTimes(estado) {
    if (estado === null) return [];
    const bruto = Array.isArray(estado.teams) ? estado.teams : Array.isArray(estado.times) ? estado.times : [];
    const times = [];
    for (const item of bruto) {
      const t2 = objeto(item);
      if (t2 === null) continue;
      const players = Array.isArray(t2.players) ? t2.players.map((p) => parseJogador(p)).filter((p) => p !== null) : [];
      const rr = Array.isArray(t2.roundResults) ? t2.roundResults.map((r) => parseResultadoRodada(r)).filter((r) => r !== null) : [];
      times.push({
        id: texto2(t2.id, 80),
        name: texto2(t2.name ?? t2.nome, 40) ?? `time-${times.length + 1}`,
        health: numero(t2.health ?? t2.vida),
        currentMultiplier: numero(t2.currentMultiplier ?? t2.multiplier),
        players,
        roundResults: rr
      });
    }
    return times;
  }
  function parseRodadas(estado) {
    if (estado === null) return [];
    const bruto = Array.isArray(estado.rounds) ? estado.rounds : Array.isArray(estado.rodadas) ? estado.rodadas : [];
    const rodadas = [];
    for (const item of bruto) {
      const r = objeto(item);
      if (r === null) continue;
      const pano = objeto(r.panorama) ?? objeto(r.panoramaInfo) ?? {};
      const panoBruto = pano.panoId ?? r.panoId;
      let panoId = null;
      if (typeof panoBruto === "string" && panoBruto.trim() !== "") {
        panoId = normalizePanoId(panoBruto) ?? texto2(panoBruto, 128);
      }
      rodadas.push({
        roundNumber: numero(r.roundNumber ?? r.rodada),
        panoId,
        lat: numero(pano.lat),
        lng: numero(pano.lng),
        countryCode: texto2(pano.countryCode, 8)?.toUpperCase() ?? null,
        isHealingRound: booleano2(r.isHealingRound) === true,
        multiplier: numero(r.multiplier),
        damageMultiplier: numero(r.damageMultiplier),
        startTimeMs: epochDe(r.startTime)
      });
    }
    return rodadas;
  }
  function parseResultado(estado) {
    if (estado === null) return null;
    const r = estado.result;
    if (typeof r === "string" && r.trim() !== "") return r.trim().slice(0, 80);
    const obj = objeto(r);
    if (obj !== null) {
      const v = obj.winner ?? obj.winningTeamName ?? obj.winningTeamId ?? obj.outcome ?? obj.result;
      if (typeof v === "string" && v.trim() !== "") return v.trim().slice(0, 80);
      if (typeof v === "number" && Number.isFinite(v)) return String(v);
    }
    return null;
  }
  function classificarModo(times, opcoes, status) {
    if (times.length > 0) {
      const temDoisPorTime = times.some((t2) => t2.players.length >= 2);
      if (opcoes.isTeamDuels || temDoisPorTime) return "team-duel";
      if (times.length === 2) return "solo-duel";
      return "outro";
    }
    if (status !== null) return "outro";
    return "desconhecido";
  }
  function extrairSelecaoMatchmaking(raiz) {
    const codigo = texto2(raiz.code ?? raiz.codigo, 80) ?? "";
    const payload = objeto(tentarJson(raiz.payload)) ?? {};
    if (/^MatchmakingJoined$/i.test(codigo)) {
      return { emFila: true, modo: "matchmaking", gameId: null };
    }
    if (/^MatchmakingMatched$/i.test(codigo)) {
      return {
        emFila: false,
        modo: "matchmaking",
        gameId: texto2(payload.gameId ?? raiz.gameId, 80)
      };
    }
    return { emFila: false, modo: "desconhecido", gameId: null };
  }
  function extrairGameStateV2(bruto, agora = /* @__PURE__ */ new Date()) {
    const msg = desembrulhar(bruto);
    if (msg === null) return null;
    const codigo = msg.codigo ?? "";
    if (/^Subscribed$/i.test(codigo) && msg.estadoDuelo === null) return null;
    if (!/^(Duel|Matchmaking)/i.test(codigo) && msg.estadoDuelo === null) return null;
    const estado = msg.estadoDuelo;
    const mm = extrairSelecaoMatchmaking(msg.raiz);
    const opcoes = parseOpcoes(estado);
    const times = parseTimes(estado);
    const rodadas = parseRodadas(estado);
    const status = texto2(estado?.status, 40);
    const rodadaAtualBruta = numero(estado?.currentRoundNumber);
    const rodadaAtual = rodadaAtualBruta !== null ? Math.max(0, Math.trunc(rodadaAtualBruta)) : rodadas.length > 0 ? Math.max(...rodadas.map((r) => r.roundNumber ?? 0)) : null;
    const totalRodadas = opcoes.maxNumberOfRounds !== null && opcoes.maxNumberOfRounds > 0 ? Math.trunc(opcoes.maxNumberOfRounds) : rodadas.length > 0 ? rodadas.length : null;
    const rodada = rodadaAtual !== null && rodadaAtual > 0 ? rodadas.find((r) => r.roundNumber === rodadaAtual) ?? null : rodadas.at(-1) ?? null;
    const multiplicadoresTimes = times.map((t2) => t2.currentMultiplier).filter((n) => n !== null);
    const multiplicadorAtual = multiplicadoresTimes.length > 0 ? multiplicadoresTimes[0] ?? null : rodada?.multiplier ?? null;
    const modo = mm.emFila || /^Matchmaking/i.test(codigo) ? mm.modo : classificarModo(times, opcoes, status);
    return {
      versao: 2,
      codigo: codigo || "desconhecido",
      gameId: msg.gameId ?? mm.gameId ?? null,
      modo,
      movimento: parseMovimento(estado),
      status,
      resultado: parseResultado(estado),
      emFila: mm.emFila,
      times,
      rodadas,
      rodadaAtual,
      totalRodadas,
      rodada,
      multiplicadorAtual,
      opcoes,
      atualizadoEm: agora.toISOString(),
      epochMs: agora.getTime()
    };
  }
  function mesclarGameStateV2(anterior, novo) {
    if (anterior === null) return clonarGameStateV2(novo);
    const mesmoJogo = novo.gameId === null || anterior.gameId === null || novo.gameId === anterior.gameId;
    if (novo.codigo === "MatchmakingJoined" && anterior.codigo !== "MatchmakingJoined") {
      return { ...clonarGameStateV2(novo), gameId: null, modo: "matchmaking" };
    }
    if (!mesmoJogo) {
      return clonarGameStateV2(novo);
    }
    const temDueloNovo = novo.times.length > 0 || novo.rodadas.length > 0 || novo.status !== null;
    if (novo.codigo === "MatchmakingJoined" && !temDueloNovo) {
      return {
        ...clonarGameStateV2(anterior),
        ...clonarGameStateV2(novo),
        times: [],
        rodadas: [],
        rodada: null,
        rodadaAtual: null,
        totalRodadas: null,
        multiplicadorAtual: null,
        status: null,
        resultado: null,
        opcoes: { ...OPCOES_PADRAO, healingRounds: [] }
      };
    }
    if (!temDueloNovo) {
      return {
        ...clonarGameStateV2(anterior),
        codigo: novo.codigo,
        gameId: novo.gameId ?? anterior.gameId,
        modo: novo.modo !== "desconhecido" ? novo.modo : anterior.modo,
        emFila: novo.emFila,
        atualizadoEm: novo.atualizadoEm,
        epochMs: novo.epochMs
      };
    }
    const base = clonarGameStateV2(anterior);
    const times = novo.times.length > 0 ? novo.times : base.times;
    const rodadas = novo.rodadas.length > 0 ? novo.rodadas : base.rodadas;
    const opcoes = novo.rodadas.length > 0 || novo.times.length > 0 || novo.opcoes.competitiveGameMode !== null ? { ...novo.opcoes } : { ...base.opcoes };
    const status = novo.status ?? base.status;
    const modo = classificarModo(times, opcoes, status);
    const rodadaAtual = novo.rodadaAtual ?? base.rodadaAtual;
    const totalRodadas = novo.totalRodadas ?? base.totalRodadas;
    let rodada = novo.rodada;
    if (rodada === null && rodadaAtual !== null) {
      rodada = rodadas.find((r) => r.roundNumber === rodadaAtual) ?? null;
    }
    if (rodada === null) rodada = base.rodada;
    const multNovo = novo.times.map((t2) => t2.currentMultiplier).find((n) => n !== null);
    return {
      ...base,
      codigo: novo.codigo,
      gameId: novo.gameId ?? base.gameId,
      modo,
      movimento: novo.movimento !== "unknown" ? novo.movimento : base.movimento,
      status,
      resultado: novo.resultado ?? base.resultado,
      emFila: novo.emFila,
      times,
      rodadas,
      rodadaAtual,
      totalRodadas,
      rodada,
      multiplicadorAtual: multNovo ?? novo.multiplicadorAtual ?? base.multiplicadorAtual,
      opcoes,
      atualizadoEm: novo.atualizadoEm,
      epochMs: novo.epochMs
    };
  }
  function clonarGameStateV2(estado) {
    return {
      ...estado,
      times: estado.times.map((t2) => ({
        ...t2,
        players: t2.players.map((p) => ({ ...p })),
        roundResults: t2.roundResults.map((r) => ({ ...r }))
      })),
      rodadas: estado.rodadas.map((r) => ({ ...r })),
      rodada: estado.rodada ? { ...estado.rodada } : null,
      opcoes: { ...estado.opcoes, healingRounds: [...estado.opcoes.healingRounds] }
    };
  }
  function resumoGameStateV2(estado) {
    return {
      codigo: estado.codigo,
      gameId: estado.gameId,
      modo: estado.modo,
      movimento: estado.movimento,
      status: estado.status,
      resultado: estado.resultado,
      emFila: estado.emFila,
      rodadaAtual: estado.rodadaAtual,
      totalRodadas: estado.totalRodadas,
      multiplicador: estado.multiplicadorAtual,
      times: estado.times.map((t2) => ({
        nome: t2.name,
        vida: t2.health,
        multiplicador: t2.currentMultiplier,
        jogadores: t2.players.length
      })),
      competitivo: estado.opcoes.competitiveGameMode,
      ranqueado: estado.opcoes.isRated,
      semCura: estado.opcoes.disableHealing || estado.opcoes.healingRounds.length === 0,
      duracaoRodadaS: estado.opcoes.roundTime
    };
  }

  // src/core/tela.ts
  function textoNormalizado(v) {
    return v.replace(/\s+/g, " ").trim();
  }
  function lerTimerRodadaDom(doc) {
    const d = doc;
    if (d === null || d === void 0 || typeof d.querySelectorAll !== "function") return null;
    let lista;
    try {
      lista = d.querySelectorAll('[class*="_timer_"]');
    } catch {
      return null;
    }
    let win = null;
    try {
      win = d.defaultView ?? null;
    } catch {
      win = null;
    }
    for (let i = 0; lista !== null && i < lista.length && i < 12; i++) {
      const el = lista[i];
      if (el === void 0 || el === null) continue;
      const bruto = typeof el.innerText === "string" && el.innerText !== "" ? el.innerText : el.textContent;
      const texto3 = textoNormalizado(typeof bruto === "string" ? bruto : "").slice(0, 12);
      const restanteS = interpretarTextoTimer(texto3);
      if (restanteS === null) continue;
      try {
        if (typeof el.getBoundingClientRect === "function") {
          const r = el.getBoundingClientRect();
          if (r.width < 4 || r.height < 4) continue;
        }
      } catch {
      }
      if (win !== null && typeof win.getComputedStyle === "function") {
        try {
          const cs = win.getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
        } catch {
        }
      }
      return { texto: texto3, restanteS };
    }
    return null;
  }

  // src/core/main.ts
  var VERSAO_API = VERSAO_CORE;
  var MARCA_HOST = "[data-gg-host]";
  function iniciarCore() {
    const alvo = globalThis;
    const existente = alvo.__GG_CORE__;
    if (existente && existente.versao === VERSAO_CORE) return existente;
    if (existente && typeof existente.kill === "function") {
      try {
        existente.kill();
      } catch {
      }
    }
    const doc = alvo.document ?? null;
    try {
      const antigos = doc && typeof doc.querySelectorAll === "function" ? doc.querySelectorAll(MARCA_HOST) : null;
      if (antigos) {
        for (let i = 0; i < antigos.length; i++) {
          const el = antigos[i];
          if (el && typeof el.remove === "function") el.remove();
        }
      }
    } catch {
    }
    let storage = null;
    try {
      const s = alvo.localStorage;
      if (s && typeof s.getItem === "function" && typeof s.setItem === "function") storage = s;
    } catch {
      storage = null;
    }
    if (!storage) storage = new MemoryStorageCore();
    let config = carregarConfig(storage);
    const store = new StoreCore(criarEstado());
    const historico = new Historico();
    const filaAuto = [];
    const frames = [];
    let ui = null;
    let listener = null;
    let timer = null;
    let jogo = null;
    let pausadoPlay = false;
    let resumoAutoplayHost = null;
    let eventoHud = null;
    let eventoHudSeq = 0;
    let dicaHudPendente = dicaPendente(storage);
    let onboardingVisto = !onboardingPendente(storage);
    let onboardingDetectado = null;
    let onboardingAtualizacao = null;
    let onboardingStatusUpdate = null;
    const personalidade = criarPersonalidadeSessao();
    function logar(mensagem, ...dados) {
      if (config.cfg.stealth) return;
      try {
        const c = globalThis.console;
        c?.warn?.(`[gg-core] ${mensagem}`, ...dados);
      } catch {
      }
    }
    function render() {
      try {
        const resumoJogo = jogo ? { ...resumoGameStateV2(jogo), pausadoAutoplay: pausadoPlay } : null;
        const extras = {
          frames: frames.length,
          historico: historico.listar(),
          jogo: resumoJogo,
          pausadoAutoplay: pausadoPlay,
          resumoAutoplay: resumoAutoplayHost,
          eventoHud,
          eventoHudSeq,
          dicaHud: dicaHudPendente && store.estado.ativo && !store.estado.morto ? textoDicaHud(config) : null,
          onboarding: {
            pendente: !onboardingVisto,
            detectado: onboardingDetectado,
            atualizacao: onboardingAtualizacao,
            statusUpdate: onboardingStatusUpdate
          }
        };
        ui?.atualizar(store.estado, config, extras);
      } catch (erro) {
        logar("render falhou", erro);
      }
    }
    function definir(novo) {
      store.definir(novo);
      render();
    }
    function contarErroInterno(origem, erro) {
      logar(`${origem} falhou`, erro);
      try {
        const novo = registrarErroInterno(store.estado);
        store.definir(novo);
        render();
        return novo;
      } catch {
        return store.estado;
      }
    }
    function registrarHistorico(parcial) {
      try {
        historico.adicionar(entradaHistorico(parcial));
        render();
      } catch (erro) {
        logar("historico falhou", erro);
      }
    }
    function cancelarAuto() {
      if (timer !== null) {
        try {
          clearTimeout(timer);
        } catch {
        }
        timer = null;
      }
    }
    function dispararAutoPin(pedido, rodada, fonte) {
      const fn = globalThis.__ggAutoPin;
      let modo = "auto-pin";
      let motivo = "chamado __ggAutoPin";
      if (typeof fn === "function") {
        try {
          fn({ ...pedido });
        } catch (erro) {
          logar("__ggAutoPin lancou", erro);
        }
      } else {
        filaAuto.push({ ...pedido });
        if (filaAuto.length > 20) filaAuto.splice(0, filaAuto.length - 20);
        modo = "auto-pin-queue";
        motivo = "sem __ggAutoPin; fila local";
      }
      definir(registrarPin(store.estado));
      registrarHistorico({
        panoId: pedido.panoId,
        rodada,
        lat: pedido.lat,
        lng: pedido.lng,
        fonte,
        auto: modo,
        motivo
      });
      logar(`auto-pin ${pedido.panoId ?? "\u2014"}`, pedido);
    }
    function perfilHumanoEfetivo() {
      return resolverPerfilHumano(config.human.perfil, store.estado.pano?.modo ?? null, jogo?.movimento ?? null);
    }
    function agendarAuto(lat, lng, panoId) {
      cancelarAuto();
      const humano = config.human.on === true;
      const perfil = perfilHumanoEfetivo();
      const atual = store.estado;
      const rodada = atual.pano?.rodada ?? null;
      const fonte = atual.resposta?.fonte ?? null;
      const disparar = () => {
        try {
          const agora = store.estado;
          if (agora.morto || !agora.ativo) return;
          const decisao = podeDispararAuto(
            {
              modo: agora.pano?.modo ?? null,
              temCoordenada: agora.resposta?.ok === true,
              panoId: agora.pano?.panoId ?? null
            },
            config,
            panoId
          );
          if (decisao.acao !== "auto-pin") {
            definir(registrarAuto(agora, decisao.acao, decisao.motivo));
            registrarHistorico({ panoId, rodada, lat, lng, fonte, auto: decisao.acao, motivo: decisao.motivo });
            return;
          }
          const cederLegit = config.play.legit === true && config.play.mode === "solo" && config.play.on === true && resumoAutoplayHost?.legitCedendo === true;
          let latBase = lat;
          let lngBase = lng;
          let cedido = null;
          if (cederLegit) {
            cedido = sortearPontoCedido(lat, lng);
            latBase = cedido.lat;
            lngBase = cedido.lng;
            registrarHistorico({
              panoId,
              rodada,
              lat: latBase,
              lng: lngBase,
              fonte,
              auto: "auto-pin-legit-cede",
              motivo: `palpite cedido a ${Math.round(cedido.offsetM / 1e3)} km do alvo (modo legit)`
            });
          }
          let latFinal = latBase;
          let lngFinal = lngBase;
          let offsetM = 0;
          let scoreAlvo = null;
          if (humano && config.human.offset !== false) {
            const janela = janelaRangeHumano(
              config.human.range,
              config.human.range_min,
              config.human.range_max
            );
            const ponto = sortearPontoHumano(latBase, lngBase, perfil, void 0, {
              range: config.human.range,
              range_min: config.human.range_min,
              range_max: config.human.range_max
            });
            latFinal = ponto.lat;
            lngFinal = ponto.lng;
            offsetM = ponto.offsetM;
            scoreAlvo = ponto.pontuacaoAlvo ?? null;
            if (janela !== null && scoreAlvo !== null) {
              registrarHistorico({
                panoId,
                rodada,
                lat: latFinal,
                lng: lngFinal,
                fonte,
                auto: "auto-pin-range",
                motivo: `range ${config.human.range} \xB7 score ${Math.round(scoreAlvo)} \xB7 offset ${offsetM} m`
              });
            }
          }
          const pedido = montarPedidoAuto(latFinal, lngFinal, panoId, config);
          if (humano) {
            registrarHistorico({
              panoId,
              rodada,
              lat: latFinal,
              lng: lngFinal,
              fonte,
              auto: "auto-pin-humano",
              motivo: `perfil ${perfil} \xB7 offset ${offsetM} m${scoreAlvo !== null ? ` \xB7 score ${Math.round(scoreAlvo)}` : ""}`
            });
          }
          dispararAutoPin(pedido, rodada, fonte);
        } catch (erro) {
          contarErroInterno("auto-pin", erro);
        }
      };
      if (!humano) {
        const atraso2 = calcularAtrasoMs(config);
        timer = setTimeout(() => {
          timer = null;
          disparar();
        }, atraso2);
        registrarHistorico({
          panoId,
          rodada,
          lat,
          lng,
          fonte,
          auto: "auto-pin-agendado",
          motivo: `delay ${atraso2} ms`
        });
        return;
      }
      const atraso = sortearAtrasoHumanoMs(perfil, Math.random, personalidade.fatorReacao);
      const inicioMs = Date.now();
      let encurtado = false;
      const agendarFatia = () => {
        timer = null;
        if (store.estado.morto || !store.estado.ativo) return;
        const agoraMs = Date.now();
        const restanteEsperaMs = atraso - (agoraMs - inicioMs);
        if (restanteEsperaMs <= 0) {
          disparar();
          return;
        }
        let esperaFatiaMs = restanteEsperaMs;
        let leitura = null;
        try {
          leitura = lerTimerRodadaDom(doc);
        } catch {
          leitura = null;
        }
        if (leitura !== null) {
          const orcamento = planejarOrcamentoTempo({ restanteS: leitura.restanteS, agoraMs });
          if (orcamento.prazoMs !== null) {
            const alvoDisparoMs = orcamento.prazoMs - RESERVA_HOST_CORE_MS;
            const paraAlvoMs = alvoDisparoMs - agoraMs;
            if (paraAlvoMs <= 0) {
              if (!encurtado) {
                encurtado = true;
                registrarHistorico({
                  panoId,
                  rodada,
                  lat,
                  lng,
                  fonte,
                  auto: "auto-pin-pressa",
                  motivo: `timer ${leitura.texto} (${orcamento.nivel}) \xB7 dispara ${Math.max(0, Math.round(restanteEsperaMs))} ms antes`
                });
              }
              disparar();
              return;
            }
            if (paraAlvoMs < esperaFatiaMs) esperaFatiaMs = paraAlvoMs;
          }
        }
        const fatiaMs = Math.max(20, Math.min(250, Math.round(esperaFatiaMs)));
        timer = setTimeout(agendarFatia, fatiaMs);
      };
      agendarFatia();
      registrarHistorico({
        panoId,
        rodada,
        lat,
        lng,
        fonte,
        auto: "auto-pin-agendado",
        motivo: `humano ${perfil} \xB7 ${atraso} ms`
      });
    }
    function panoIdDe(entrada) {
      if (entrada === null || typeof entrada !== "object" || Array.isArray(entrada)) return null;
      const v = entrada.panoId;
      if (typeof v !== "string" || v.trim() === "") return null;
      return v.trim().slice(0, 256);
    }
    function notificarInjecaoHost(ativo) {
      try {
        const avisar = globalThis.__ggInjecaoHost;
        if (typeof avisar === "function") avisar(ativo);
      } catch {
      }
    }
    function definirConfig(patch) {
      if (store.estado.morto) return clonarConfig(config);
      try {
        const antes = config;
        config = aplicarPatch(config, patch);
        salvarConfig(storage, config);
        if (config.cfg.injecao !== false !== (antes.cfg.injecao !== false)) {
          notificarInjecaoHost(config.cfg.injecao !== false);
        }
        if (config.loc.on !== true || config.auto.pin !== true || config.auto.delay !== antes.auto.delay || config.auto.jitter !== antes.auto.jitter || config.auto.only_move !== antes.auto.only_move || config.human.on !== antes.human.on || config.human.perfil !== antes.human.perfil || config.human.offset !== antes.human.offset || config.human.mouse !== antes.human.mouse || config.human.actions !== antes.human.actions || config.human.range !== antes.human.range || config.human.range_min !== antes.human.range_min || config.human.range_max !== antes.human.range_max || config.play.on !== antes.play.on || config.play.mode !== antes.play.mode || config.play.legit !== antes.play.legit || config.play.legit_mode !== antes.play.legit_mode || config.play.legit_cada !== antes.play.legit_cada) {
          cancelarAuto();
        }
        render();
      } catch (erro) {
        contarErroInterno("setConfig", erro);
      }
      return clonarConfig(config);
    }
    function entregarPano(entrada) {
      try {
        const atual = store.estado;
        if (!atual.ativo || atual.morto) return clonarEstado(atual);
        const pano = sanitizarPano(entrada);
        if (!pano) {
          logar("entregarPano invalido", entrada);
          return contarErroInterno("entregarPano", "pano invalido");
        }
        cancelarAuto();
        definir(reduzirPano(atual, pano, config.loc.on === true));
        registrarHistorico({
          panoId: pano.panoId,
          rodada: pano.rodada,
          auto: "pano",
          motivo: pano.modo ?? null
        });
        return clonarEstado(store.estado);
      } catch (erro) {
        return contarErroInterno("entregarPano", erro);
      }
    }
    function entregarResposta(entrada) {
      try {
        const atual = store.estado;
        if (!atual.ativo || atual.morto) return clonarEstado(atual);
        const informado = panoIdDe(entrada);
        const panoId = informado ?? atual.pano?.panoId ?? null;
        if (config.loc.on !== true) {
          registrarHistorico({ panoId, auto: "resposta-ignorada", motivo: "loc.on desligado" });
          return clonarEstado(atual);
        }
        const veredito = respostaAceitavel(atual, informado !== null ? { panoId: informado } : {});
        if (veredito !== "aceitar") {
          registrarHistorico({ panoId, auto: `resposta-${veredito}`, motivo: veredito });
          return clonarEstado(atual);
        }
        const resposta = sanitizarResposta(entrada);
        let novo = reduzirResposta(atual, resposta);
        let decisao = null;
        if (config.loc.on === true) {
          decisao = decidirAutoPano(
            { modo: novo.pano?.modo ?? null, temCoordenada: resposta.ok },
            config
          );
          novo = registrarAuto(novo, decisao.acao, decisao.motivo);
        }
        definir(novo);
        const palpite = novo.palpite ? { lat: novo.palpite.lat, lng: novo.palpite.lng } : null;
        const distancia = resposta.ok && resposta.lat !== null && resposta.lng !== null && palpite !== null ? haversineM({ lat: resposta.lat, lng: resposta.lng }, palpite) : null;
        registrarHistorico({
          panoId,
          rodada: novo.pano?.rodada ?? null,
          lat: resposta.lat,
          lng: resposta.lng,
          fonte: resposta.fonte,
          confianca: resposta.confianca,
          latencia_ms: resposta.latencia_ms,
          erro: resposta.erro,
          palpite,
          distancia_m: distancia,
          auto: decisao ? decisao.acao : null,
          motivo: decisao ? decisao.motivo : null
        });
        if (decisao?.acao === "auto-pin" && resposta.ok && resposta.lat !== null && resposta.lng !== null) {
          agendarAuto(resposta.lat, resposta.lng, panoId);
        }
        return clonarEstado(store.estado);
      } catch (erro) {
        return contarErroInterno("entregarResposta", erro);
      }
    }
    function entregarOnde(entrada) {
      try {
        const atual = store.estado;
        if (!atual.ativo || atual.morto) return clonarEstado(atual);
        if (config.loc.on !== true) return clonarEstado(atual);
        const e = entrada !== null && typeof entrada === "object" && !Array.isArray(entrada) ? entrada : {};
        const panoId = typeof e.panoId === "string" ? e.panoId.trim() : "";
        if (panoId === "") return clonarEstado(atual);
        const panoAtual = atual.pano?.panoId ?? null;
        if (panoId !== panoAtual) {
          registrarHistorico({ panoId, rodada: atual.pano?.rodada ?? null, auto: "onde-ignorada", motivo: "stale" });
          return clonarEstado(atual);
        }
        if (atual.resposta === null || !atual.resposta.ok) {
          registrarHistorico({ panoId, rodada: atual.pano?.rodada ?? null, auto: "onde-ignorada", motivo: "sem-resposta-ok" });
          return clonarEstado(atual);
        }
        const texto3 = sanitizarOnde(e.texto);
        if (texto3 === null) {
          registrarHistorico({ panoId, rodada: atual.pano?.rodada ?? null, auto: "onde-ignorada", motivo: "texto-invalido" });
          return clonarEstado(atual);
        }
        const novo = reduzirOnde(atual, panoId, texto3);
        if (novo === null) return clonarEstado(atual);
        definir(novo);
        registrarHistorico({
          panoId,
          rodada: novo.pano?.rodada ?? null,
          lat: novo.resposta?.lat ?? null,
          lng: novo.resposta?.lng ?? null,
          fonte: novo.resposta?.fonte ?? null,
          confianca: novo.resposta?.confianca ?? null,
          latencia_ms: novo.resposta?.latencia_ms ?? null,
          auto: "onde",
          motivo: texto3
        });
        return clonarEstado(store.estado);
      } catch (erro) {
        return contarErroInterno("entregarOnde", erro);
      }
    }
    function panoAuxiliarValido(entrada) {
      const atual = store.estado.pano?.panoId ?? null;
      const informado = typeof entrada.panoId === "string" ? entrada.panoId.trim() : "";
      if (informado !== "" && atual !== null && informado !== atual) return "stale";
      return atual;
    }
    function entregarPistas(entrada) {
      try {
        const atual = store.estado;
        if (!atual.ativo || atual.morto) return clonarEstado(atual);
        const e = entrada !== null && typeof entrada === "object" && !Array.isArray(entrada) ? entrada : {};
        const pano = panoAuxiliarValido(e);
        if (pano === "stale") {
          registrarHistorico({ panoId: typeof e.panoId === "string" ? e.panoId : null, auto: "pistas-ignorada", motivo: "stale" });
          return clonarEstado(atual);
        }
        if (typeof e.texto !== "string") return clonarEstado(atual);
        const resultado = analisarPistas(e.texto);
        if (resultado.texto === "") return clonarEstado(atual);
        const confBruta = e.confianca;
        const confianca_ocr = typeof confBruta === "number" && Number.isFinite(confBruta) ? Math.max(0, Math.min(100, Math.round(confBruta * 10) / 10)) : null;
        const durBruta = e.duracao_ms;
        const duracao_ms = typeof durBruta === "number" && Number.isFinite(durBruta) && durBruta >= 0 ? Math.round(durBruta) : null;
        const pistas = {
          ...resultado,
          fonte: e.fonte === "ocr" ? "ocr" : "heuristica",
          confianca_ocr,
          duracao_ms,
          ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : (/* @__PURE__ */ new Date()).toISOString()
        };
        const novo = reduzirPistas(atual, pistas);
        definir(novo);
        registrarHistorico({
          panoId: novo.pano?.panoId ?? null,
          rodada: novo.pano?.rodada ?? null,
          auto: "pistas",
          motivo: `${pistas.fonte} \xB7 ${resumoPistas(pistas) || "sem pistas"}`
        });
        return clonarEstado(store.estado);
      } catch (erro) {
        return contarErroInterno("entregarPistas", erro);
      }
    }
    function entregarIa(entrada) {
      try {
        const atual = store.estado;
        if (!atual.ativo || atual.morto) return clonarEstado(atual);
        const e = entrada !== null && typeof entrada === "object" && !Array.isArray(entrada) ? entrada : {};
        const pano = panoAuxiliarValido(e);
        if (pano === "stale") {
          registrarHistorico({ panoId: typeof e.panoId === "string" ? e.panoId : null, auto: "ia-ignorada", motivo: "stale" });
          return clonarEstado(atual);
        }
        const ia = sanitizarIa(e);
        if (ia === null) return clonarEstado(atual);
        const novo = reduzirIa(atual, ia);
        definir(novo);
        registrarHistorico({
          panoId: novo.pano?.panoId ?? null,
          rodada: novo.pano?.rodada ?? null,
          auto: "ia",
          motivo: ia.ok ? `${ia.candidatos[0]?.lat.toFixed(3)},${ia.candidatos[0]?.lng.toFixed(3)} (${Math.round((ia.candidatos[0]?.prob ?? 0) * 100)}%)` : `erro: ${ia.erro ?? "ia-falhou"}`
        });
        return clonarEstado(store.estado);
      } catch (erro) {
        return contarErroInterno("entregarIa", erro);
      }
    }
    function entregarPalpite(entrada, lng) {
      try {
        const atual = store.estado;
        if (!atual.ativo || atual.morto) return clonarEstado(atual);
        const bruto = entrada !== null && typeof entrada === "object" && !Array.isArray(entrada) ? entrada : { lat: entrada, lng };
        const palpite = sanitizarPalpite(bruto);
        if (!palpite) {
          logar("entregarPalpite invalido", bruto);
          return clonarEstado(atual);
        }
        const novo = reduzirPalpite(atual, palpite);
        definir(novo);
        registrarHistorico({
          panoId: novo.pano?.panoId ?? null,
          rodada: novo.pano?.rodada ?? null,
          lat: novo.resposta?.lat ?? null,
          lng: novo.resposta?.lng ?? null,
          fonte: novo.resposta?.fonte ?? null,
          confianca: novo.resposta?.confianca ?? null,
          latencia_ms: novo.resposta?.latencia_ms ?? null,
          palpite: { lat: palpite.lat, lng: palpite.lng },
          distancia_m: novo.resposta?.ok && novo.resposta.lat !== null && novo.resposta.lng !== null ? haversineM(
            { lat: novo.resposta.lat, lng: novo.resposta.lng },
            { lat: palpite.lat, lng: palpite.lng }
          ) : null,
          auto: palpite.auto ? "palpite-auto" : "palpite",
          motivo: null
        });
        return clonarEstado(store.estado);
      } catch (erro) {
        return contarErroInterno("entregarPalpite", erro);
      }
    }
    function sanitizarFrame(evento) {
      const e = evento !== null && typeof evento === "object" && !Array.isArray(evento) ? evento : {};
      return {
        ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : (/* @__PURE__ */ new Date()).toISOString(),
        tipo: typeof e.tipo === "string" && e.tipo !== "" ? e.tipo.slice(0, 40) : "desconhecido",
        url: typeof e.url === "string" ? e.url.slice(0, 300) : null,
        status: typeof e.status === "number" && Number.isFinite(e.status) ? e.status : null
      };
    }
    function entregarFrame(evento) {
      try {
        const atual = store.estado;
        if (!atual.ativo || atual.morto) return clonarEstado(atual);
        if (config.diag.frames !== true) return clonarEstado(atual);
        frames.push(sanitizarFrame(evento));
        if (frames.length > 60) frames.splice(0, frames.length - 60);
        const novo = registrarFrame(atual);
        definir(novo);
        return clonarEstado(novo);
      } catch (erro) {
        return contarErroInterno("entregarFrame", erro);
      }
    }
    function exportarLog() {
      try {
        const linhas = historico.exportarJsonl();
        const texto3 = linhas === "" ? `${JSON.stringify({ ts: (/* @__PURE__ */ new Date()).toISOString(), evento: "log-vazio" })}
` : linhas;
        const baixou = doc ? baixarTexto(doc, "gg-core-log.jsonl", texto3, "application/x-ndjson") : false;
        if (baixou) {
          registrarHistorico({ auto: "log-export", motivo: `${historico.tamanho} entradas` });
          ui?.mostrarInspecao(`log exportado: ${historico.tamanho} entradas (download)`);
          return;
        }
        let escreveu = null;
        try {
          const nav = globalThis.navigator;
          const w = nav?.clipboard?.writeText;
          if (typeof w === "function") escreveu = w.call(nav?.clipboard, texto3);
        } catch {
          escreveu = null;
        }
        if (escreveu !== null && typeof escreveu.then === "function") {
          escreveu.then(
            () => {
              registrarHistorico({ auto: "log-export-clipboard", motivo: `${historico.tamanho} entradas` });
              ui?.mostrarInspecao(`log exportado: ${historico.tamanho} entradas (clipboard)`);
            },
            () => {
              ui?.mostrarInspecao("falha ao exportar log (sem download/clipboard)");
            }
          );
          return;
        }
        logar("exportar log falhou: sem download/clipboard");
        ui?.mostrarInspecao("falha ao exportar log (sem download/clipboard)");
      } catch (erro) {
        contarErroInterno("exportarLog", erro);
      }
    }
    function inspecionarSeletores() {
      try {
        if (!doc) {
          ui?.mostrarInspecao("inspecao: sem document");
          return;
        }
        const nos = doc.querySelectorAll("button,canvas,[data-testid]");
        const seletores = [];
        nos.forEach((no) => {
          if (seletores.length >= 80) return;
          const el = no;
          const tag = el.tagName.toLowerCase();
          const id = el.id !== "" ? `#${el.id}` : "";
          const testid = el.getAttribute("data-testid");
          const classe = typeof el.className === "string" && el.className.trim() !== "" ? `.${el.className.trim().split(/\s+/).slice(0, 2).join(".")}` : "";
          seletores.push(`${tag}${id}${testid !== null ? `[data-testid="${testid}"]` : ""}${classe}`);
        });
        const texto3 = `seletores: ${nos.length} (button/canvas/[data-testid])` + (seletores.length > 0 ? `
${seletores.join("\n")}` : "");
        ui?.mostrarInspecao(texto3);
        registrarHistorico({ auto: "diag-sel", motivo: `${nos.length} seletores` });
        logar(`diag.sel: ${nos.length} seletores`);
      } catch (erro) {
        contarErroInterno("inspecionarSeletores", erro);
      }
    }
    function mostrarVersao() {
      try {
        ui?.mostrarInspecao(`${resumoVersoes()}
${resumoAsar()}
Steam AppID ${STEAM_APPID}`);
        registrarHistorico({ auto: "diag-version", motivo: "4 versoes + asar" });
      } catch (erro) {
        contarErroInterno("mostrarVersao", erro);
      }
    }
    function entregarGameState(frame) {
      try {
        const atual = store.estado;
        if (!atual.ativo || atual.morto) return jogo ? resumoGameStateV2(jogo) : null;
        const novo = extrairGameStateV2(frame);
        if (novo === null) return jogo ? resumoGameStateV2(jogo) : null;
        jogo = mesclarGameStateV2(jogo, novo);
        render();
        return resumoGameStateV2(jogo);
      } catch (erro) {
        contarErroInterno("entregarGameState", erro);
        return jogo ? resumoGameStateV2(jogo) : null;
      }
    }
    function alternarPausaAutoplay() {
      pausadoPlay = !pausadoPlay;
      try {
        const motivo = pausadoPlay ? "F7: fila pausada" : "F7: fila retomada";
        definir(registrarAuto(store.estado, pausadoPlay ? "autoplay-pausado" : "autoplay-retomado", motivo));
        registrarHistorico({ auto: "autoplay-pausa", motivo });
      } catch (erro) {
        contarErroInterno("autoplay-pausa", erro);
      }
      return pausadoPlay;
    }
    function entregarOnboarding(entrada) {
      try {
        if (!entrada || typeof entrada !== "object") return;
        const e = entrada;
        if (typeof e.detectado === "boolean") onboardingDetectado = e.detectado;
        if (e.atualizacao === null || e.atualizacao === "") {
          onboardingAtualizacao = null;
        } else if (typeof e.atualizacao === "string" && e.atualizacao.trim() !== "" && e.atualizacao.length <= 40) {
          onboardingAtualizacao = e.atualizacao.trim();
        }
        if (e.statusUpdate === "sem" || e.statusUpdate === "erro" || e.statusUpdate === null) onboardingStatusUpdate = e.statusUpdate;
        render();
      } catch (erro) {
        contarErroInterno("entregarOnboarding", erro);
      }
    }
    function entregarAutoplay(entrada) {
      try {
        const atual = store.estado;
        if (!atual.ativo || atual.morto) return resumoAutoplayHost ? { ...resumoAutoplayHost } : null;
        const resumo = sanitizarResumoAutoplay(entrada);
        if (resumo === null) return resumoAutoplayHost ? { ...resumoAutoplayHost } : null;
        resumoAutoplayHost = resumo;
        render();
        return { ...resumo };
      } catch (erro) {
        contarErroInterno("entregarAutoplay", erro);
        return null;
      }
    }
    function entregarEventoHud(entrada) {
      try {
        const atual = store.estado;
        if (!atual.ativo || atual.morto) return null;
        const ev = sanitizarEventoHud(entrada);
        if (ev === null) return null;
        eventoHud = ev;
        eventoHudSeq++;
        render();
        return { ...ev };
      } catch (erro) {
        contarErroInterno("entregarEventoHud", erro);
        return null;
      }
    }
    function aplicarPresetNaConfig(id) {
      if (store.estado.morto) return;
      try {
        cancelarAuto();
        const antesInjecao = config.cfg.injecao !== false;
        config = aplicarPreset(config, id);
        salvarConfig(storage, config);
        if (config.cfg.injecao !== false !== antesInjecao) {
          notificarInjecaoHost(config.cfg.injecao !== false);
        }
        render();
      } catch (erro) {
        contarErroInterno("aplicarPreset", erro);
      }
    }
    function copiarDiagnostico() {
      try {
        const texto3 = montarDiagnostico({
          estado: store.estado,
          config,
          autoplay: resumoAutoplayHost,
          pausadoAutoplay: pausadoPlay,
          historico: historico.listar()
        });
        const falhou = () => {
          const baixou = doc ? baixarTexto(doc, "gg-diagnostico.txt", texto3, "text/plain") : false;
          ui?.mostrarInspecao(
            baixou ? "diagnostico salvo em gg-diagnostico.txt (sem clipboard)" : "falha ao copiar diagnostico (sem clipboard/download)"
          );
          if (baixou) registrarHistorico({ auto: "diag-copia", motivo: "diagnostico (download)" });
        };
        let escreveu = null;
        try {
          const nav = globalThis.navigator;
          const w = nav?.clipboard?.writeText;
          if (typeof w === "function") escreveu = w.call(nav?.clipboard, texto3);
        } catch {
          escreveu = null;
        }
        if (escreveu !== null && typeof escreveu.then === "function") {
          escreveu.then(
            () => {
              ui?.mostrarInspecao("diagnostico copiado para a area de transferencia");
              registrarHistorico({ auto: "diag-copia", motivo: "diagnostico (clipboard)" });
            },
            () => {
              falhou();
            }
          );
          return;
        }
        falhou();
      } catch (erro) {
        contarErroInterno("copiarDiagnostico", erro);
      }
    }
    function matar() {
      if (store.estado.morto) return;
      cancelarAuto();
      if (listener) {
        try {
          doc?.removeEventListener("keydown", listener, true);
        } catch {
        }
        listener = null;
      }
      try {
        ui?.remover();
      } catch {
      }
      ui = null;
      definir(aplicarKill(store.estado));
    }
    const acoes = {
      setConfig(patch) {
        definirConfig(patch);
      },
      exportarLog,
      inspecionarSeletores,
      mostrarVersao,
      resetarConfig() {
        cancelarAuto();
        const antesInjecao = config.cfg.injecao !== false;
        config = clonarConfig(CONFIG_PADRAO);
        salvarConfig(storage, config);
        if (config.cfg.injecao !== false !== antesInjecao) {
          notificarInjecaoHost(config.cfg.injecao !== false);
        }
        render();
      },
      fecharPainel() {
        ui?.fechar();
      },
      kill: matar,
      capturarHotkey(id, tecla) {
        definirConfig({ [id]: tecla });
      },
      aplicarPreset(id) {
        aplicarPresetNaConfig(id);
      },
      alternarPausa() {
        alternarPausaAutoplay();
      },
      copiarDiagnostico,
      dicaExibida() {
        dicaHudPendente = false;
        marcarDicaVista(storage);
      },
      onboardingConcluido() {
        onboardingVisto = true;
        marcarOnboardingVisto(storage);
        render();
      },
      onboardingAcao(acao) {
        try {
          if (acao === "extensao") {
            const texto3 = "extension\\dist \u2014 carregue em chrome://extensions (modo desenvolvedor) ou rode extensao.bat";
            const nav = globalThis.navigator;
            const w = nav?.clipboard?.writeText;
            if (typeof w === "function") void w.call(nav?.clipboard, texto3);
          } else if (acao === "update") {
            onboardingStatusUpdate = null;
            const pedir = globalThis.__ggOnboardingHost;
            let pediu = false;
            if (typeof pedir === "function") {
              try {
                pediu = pedir("update") === true;
              } catch {
                pediu = false;
              }
            }
            if (!pediu) onboardingStatusUpdate = "erro";
            render();
          }
        } catch (erro) {
          contarErroInterno("onboardingAcao", erro);
        }
      }
    };
    if (doc) {
      try {
        ui = criarUi(doc, acoes, config);
        ui.atualizar(store.estado, config, {
          frames: 0,
          historico: [],
          eventoHud,
          eventoHudSeq,
          dicaHud: dicaHudPendente && store.estado.ativo && !store.estado.morto ? textoDicaHud(config) : null,
          onboarding: {
            pendente: !onboardingVisto,
            detectado: onboardingDetectado,
            atualizacao: onboardingAtualizacao,
            statusUpdate: onboardingStatusUpdate
          }
        });
        listener = (evento) => {
          try {
            if (store.estado.morto) return;
            const ev = evento;
            if (ev.repeat) return;
            const tecla = teclaDoEvento(ev);
            if (tecla === null) return;
            if (tecla === config.cfg.kill) {
              ev.preventDefault();
              ev.stopPropagation();
              matar();
              return;
            }
            if (tecla === config.cfg.hotkey) {
              ev.preventDefault();
              ev.stopPropagation();
              ui?.alternar();
              return;
            }
            if (ui?.estaCapturando()) return;
            if (tecla === "F7") {
              ev.preventDefault();
              ev.stopPropagation();
              alternarPausaAutoplay();
              return;
            }
            if (tecla === "F3") {
              ev.preventDefault();
              ev.stopPropagation();
              definirConfig({ "loc.on": config.loc.on !== true });
              return;
            }
            if (tecla === "F4") {
              ev.preventDefault();
              ev.stopPropagation();
              definirConfig({ "loc.hud": config.loc.hud !== true });
            }
          } catch (erro) {
            contarErroInterno("hotkey", erro);
          }
        };
        doc.addEventListener("keydown", listener, true);
      } catch (erro) {
        logar("falha ao montar UI", erro);
        try {
          ui?.remover();
        } catch {
        }
        ui = null;
      }
    }
    const api = {
      versao: VERSAO_CORE,
      get ativo() {
        return store.estado.ativo;
      },
      get morto() {
        return store.estado.morto;
      },
      entregarPano,
      entregarResposta,
      entregarOnde,
      entregarPistas,
      entregarIa,
      entregarPalpite,
      entregarFrame,
      registrarFrame: entregarFrame,
      estado() {
        try {
          return clonarEstado(store.estado);
        } catch {
          return store.estado;
        }
      },
      config() {
        return clonarConfig(config);
      },
      setConfig(patch) {
        try {
          return definirConfig(patch);
        } catch (erro) {
          contarErroInterno("setConfig", erro);
          return clonarConfig(config);
        }
      },
      abrirAba(id) {
        try {
          ui?.abrirAba(id);
        } catch {
        }
      },
      abrir() {
        try {
          ui?.abrir();
        } catch {
        }
      },
      fechar() {
        try {
          ui?.fechar();
        } catch {
        }
      },
      toggle() {
        try {
          ui?.alternar();
        } catch {
        }
      },
      kill: matar,
      get autoPins() {
        return filaAuto.map((p) => ({ ...p }));
      },
      consumirAutoPins() {
        return filaAuto.splice(0, filaAuto.length);
      },
      controles: [...IDS_CONTROLES],
      historico() {
        return historico.listar();
      },
      entregarGameState,
      gamestate() {
        return jogo ? resumoGameStateV2(jogo) : null;
      },
      entregarAutoplay,
      entregarEventoHud,
      pausadoAutoplay() {
        return pausadoPlay;
      },
      alternarPausaAutoplay,
      entregarOnboarding
    };
    alvo.__GG_CORE__ = api;
    return api;
  }
  iniciarCore();
})();
