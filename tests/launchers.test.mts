import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const ler = (rel: string): string => readFileSync(path.resolve(process.cwd(), rel), "utf8");
const PADRAO_KEY = /AIza[0-9A-Za-z_-]{20,}/;

test("iniciar-steam.ps1: autodeteccao Steam/jogo, tray, aviso de update e helper da extensao", () => {
  const ps = ler("iniciar-steam.ps1");
  assert.ok(!PADRAO_KEY.test(ps), "launcher sem API key");
  // Fluxo E0 preservado
  assert.match(ps, /--remote-debugging-port=/);
  assert.match(ps, /--auto-pin/);
  assert.match(ps, /--human-profile/);
  assert.match(ps, /--autoplay-mode/);
  assert.match(ps, /--dry-run|DryRun/);
  // Autodeteccao de Steam e jogo
  assert.match(ps, /function Get-SteamDir/);
  assert.match(ps, /HKCU:\\Software\\Valve\\Steam/);
  assert.match(ps, /libraryfolders\.vdf/);
  assert.match(ps, /function Get-SteamLibraries/);
  assert.match(ps, /function Find-GeoGuessrExe/);
  assert.match(ps, /GeoGuessr Duels\\GeoGuessr\.exe/);
  assert.match(ps, /function Test-SteamRodando/);
  // Aviso de atualizacao (cache local + GitHub releases/latest, best-effort)
  assert.match(ps, /function Get-AvisoUpdate/);
  assert.match(ps, /data\\updates\\estado\.json/);
  assert.match(ps, /api\.github\.com\/repos\/pomoudoro\/geoguessr-ggmenu\/releases\/latest/);
  assert.match(ps, /-TimeoutSec 2/);
  assert.match(ps, /\[switch\]\$SemUpdate/);
  assert.match(ps, /\[switch\]\$SemTray/);
  assert.match(ps, /\[switch\]\$SemInjecao/);
  assert.match(ps, /--no-injecao/);
  assert.match(ps, /\[switch\]\$SemCard/);
  assert.match(ps, /--no-card/);
  // Tray: worker oculto com NotifyIcon + menu + fallback
  assert.match(ps, /\[switch\]\$TrayWorker/);
  assert.match(ps, /System\.Windows\.Forms\.NotifyIcon/);
  assert.match(ps, /Abrir painel \(HTML\)/);
  assert.match(ps, /Abrir pasta de logs/);
  assert.match(ps, /Abrir helper da extensao/);
  assert.match(ps, /Encerrar host/);
  assert.match(ps, /ShowBalloonTip/);
  assert.match(ps, /DoEvents\(\)/);
  assert.match(ps, /taskkill\.exe/);
  // Encerrar host mata o node filho e o iniciador sem /T (o jogo aberto pelo iniciador fica).
  assert.match(ps, /ParentProcessId=\$script:paiId/);
  assert.match(ps, /-ieq 'node\.exe'/);
  assert.match(ps, /@\('\/PID', "\$script:paiId", '\/F'\)/);
  assert.doesNotMatch(ps, /@\('\/PID', "\$script:paiId", '\/T', '\/F'\)/);
  assert.match(ps, /extensao\.bat/);
  assert.match(ps, /-TrayWorker/);
  assert.match(ps, /Remove-Item -Path Env:GG_TRAY_PAI/);
});

test("instalar.ps1 + extensao.bat: verificador detecta Steam/jogo, helper copia caminho e avisa update", () => {
  const ps = ler("instalar.ps1");
  const bat = ler("extensao.bat");
  assert.ok(!PADRAO_KEY.test(ps), "instalador sem API key");
  assert.ok(!PADRAO_KEY.test(bat), "extensao.bat sem API key");
  assert.match(ps, /function Get-SteamDir/);
  assert.match(ps, /function Find-GeoGuessrExe/);
  assert.match(ps, /libraryfolders\.vdf/);
  assert.match(ps, /iniciar-steam-daily\.bat/);
  assert.match(ps, /Set-Clipboard -Value \$pastaExt/);
  assert.match(ps, /data\\updates\\estado\.json/);
  assert.match(ps, /-Extensao/);
  // Paginas internas sao bloqueadas por linha de comando no Edge/Chrome; o helper abre o navegador e orienta digitar a URL.
  assert.match(ps, /digite edge:\/\/extensions na barra de enderecos/);
  assert.doesNotMatch(ps, /Start-Process \$edge 'edge:\/\/extensions'/);
  assert.doesNotMatch(ps, /Start-Process \$chrome 'chrome:\/\/extensions'/);
  assert.match(ps, /if \(-not \$SemPausa -and -not \$Verificar\) \{/);
  assert.match(bat, /instalar\.ps1" -Extensao %\*/);
});
