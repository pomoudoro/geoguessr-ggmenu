// GeoGuessr Menu - instalador autoextraivel (stub C# compilado com csc do .NET Framework 4.x).
// O payload (ZIP oficial do release) vai embutido como recurso `payload.enc`, cifrado em
// AES-256-CBC + HMAC-SHA256 (chaves via PBKDF2-HMAC-SHA256), e so e decifrado em memoria
// depois de conferido o HMAC. Os arquivos extraidos sao validados contra ARQUIVOS.sha256.
// Compativel com C# 5 (csc.exe do Framework v4.0.30319).
using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;

static class Instalador
{
    const string Versao = "1.4.0";
    const string Prefixo = "geoguessr-menu-v" + Versao + "/";
    const int Iteracoes = 100000;

    static int Main(string[] args)
    {
        try { Console.OutputEncoding = Encoding.UTF8; } catch { }
        try { Console.Title = "GeoGuessr Menu " + Versao + " - Instalador"; } catch { }

        bool silencioso = false;
        bool atalhos = true;
        bool ajuda = false;
        string destino = null;

        try
        {
            for (int i = 0; i < args.Length; i++)
            {
                string a = args[i];
                string al = a.ToLowerInvariant();
                if (al == "/silent" || al == "--silent" || al == "-silent") silencioso = true;
                else if (al == "/no-shortcuts" || al == "--no-shortcuts") atalhos = false;
                else if (al == "/shortcuts" || al == "--shortcuts") atalhos = true;
                else if (al == "/help" || al == "--help" || al == "-h" || al == "/?") ajuda = true;
                else if (al == "/dir" || al == "--dir")
                {
                    if (i + 1 >= args.Length) throw new ArgumentException("/dir exige um caminho");
                    destino = args[++i];
                }
                else if (al.StartsWith("/dir=") || al.StartsWith("--dir=") || al.StartsWith("-dir="))
                {
                    int eq = a.IndexOf('=');
                    destino = a.Substring(eq + 1);
                }
                else throw new ArgumentException("argumento desconhecido: " + a);
            }
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine("[erro] " + ex.Message);
            return 1;
        }

        if (ajuda)
        {
            Console.WriteLine("GeoGuessr Menu " + Versao + " - instalador (payload criptografado AES-256 + HMAC-SHA256)");
            Console.WriteLine("Uso: geoguessr-menu-v" + Versao + "-setup.exe [/silent] [/dir <pasta>] [/no-shortcuts]");
            Console.WriteLine("  /silent        nao faz perguntas e nao pausa no final");
            Console.WriteLine("  /dir <pasta>   pasta de destino (padrao: %LOCALAPPDATA%\\GeoGuessrMenu)");
            Console.WriteLine("  /no-shortcuts  nao cria atalhos na Area de Trabalho");
            Console.WriteLine("  /help          mostra esta ajuda");
            Console.WriteLine("");
            Console.WriteLine("O instalador NAO precisa de admin nem de Node.js instalado (node\\node.exe vai embutido).");
            Console.WriteLine("Dados e logs existentes na pasta de destino sao preservados na atualizacao.");
            return 0;
        }

        Console.WriteLine("============================================================");
        Console.WriteLine(" GeoGuessr Menu " + Versao + " - instalador (AES-256 + HMAC-SHA256)");
        Console.WriteLine("============================================================");
        Console.WriteLine();

        try
        {
            byte[] zip = DescriptografarPayload();
            Console.WriteLine("[ok] payload decifrado e autenticado (" + zip.Length + " B)");

            string padrao = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "GeoGuessrMenu");
            if (string.IsNullOrEmpty(destino))
            {
                if (silencioso)
                {
                    destino = padrao;
                }
                else
                {
                    Console.Write("Pasta de instalacao [" + padrao + "]: ");
                    string lido = Console.ReadLine();
                    if (!string.IsNullOrEmpty(lido) && lido.Trim().Length > 0) destino = lido.Trim().Trim('"');
                    else destino = padrao;
                }
            }
            destino = Path.GetFullPath(Environment.ExpandEnvironmentVariables(destino));
            if (File.Exists(destino)) throw new IOException("o destino e um arquivo: " + destino);

            bool existente = Directory.Exists(destino) && Directory.GetFileSystemEntries(destino).Length > 0;
            if (existente)
            {
                Console.WriteLine("[info] pasta existente: arquivos do pacote serao atualizados; dados/logs sao preservados.");
            }
            Directory.CreateDirectory(destino);
            Console.WriteLine("Instalando em: " + destino);

            int total = Extrair(zip, destino);
            Console.WriteLine("[ok] " + total + " arquivos extraidos");

            int conferidos = ConferirManifesto(destino);
            Console.WriteLine("[ok] integridade conferida: " + conferidos + " arquivos (ARQUIVOS.sha256)");

            int codigo = ExecutarPosInstalacao(destino, atalhos, silencioso);
            if (codigo != 0)
            {
                Console.Error.WriteLine("[erro] a verificacao/pos-instalacao retornou codigo " + codigo + ". Veja as mensagens acima.");
                Pausar(silencioso);
                return 1;
            }

            Console.WriteLine();
            Console.WriteLine("============================================================");
            Console.WriteLine(" Instalacao concluida em: " + destino);
            Console.WriteLine("============================================================");
            Console.WriteLine("Para jogar (Steam aberta e logada):");
            Console.WriteLine("  Legit (padrao):   " + Path.Combine(destino, "iniciar-steam.bat"));
            Console.WriteLine("  Auto-pin:         " + Path.Combine(destino, "iniciar-steam-autopin.bat"));
            Console.WriteLine("  Autoplay solo:    " + Path.Combine(destino, "iniciar-steam-auto.bat"));
            Console.WriteLine("  Extensao:         " + Path.Combine(destino, "extensao.bat"));
            Console.WriteLine("Atalhos na Area de Trabalho: " + (atalhos ? "criados" : "nao criados (/no-shortcuts)"));
            Console.WriteLine("Painel: RShift | F7 pausa | F9 kill switch | F3 resolver | F4 HUD");
            Console.WriteLine("Node.js portatil incluso em node\\node.exe (nao precisa instalar Node).");
            Pausar(silencioso);
            return 0;
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine();
            Console.Error.WriteLine("[erro] " + ex.Message);
            Pausar(silencioso);
            return 1;
        }
    }

    static void Pausar(bool silencioso)
    {
        if (silencioso) return;
        try
        {
            Console.WriteLine();
            Console.Write("Pressione Enter para sair...");
            Console.ReadLine();
        }
        catch { }
    }

    static string Pass()
    {
        int[] c = new int[] {
            76, 119, 24, 31, 113, 49, 68, 69, 86, 33, 17, 71, 52, 31, 60, 4,
            107, 50, 19, 103, 38, 122, 74, 42, 98, 68, 33, 23, 101, 17, 23, 55
        };
        char[] r = new char[c.Length];
        for (int i = 0; i < c.Length; i++) r[i] = (char)(c[i] ^ ((i * 37 + 11) & 0x7f));
        return new string(r);
    }

    static byte[] Pbkdf2Sha256(byte[] senha, byte[] salt, int iteracoes, int tam)
    {
        const int hLen = 32;
        int blocos = (tam + hLen - 1) / hLen;
        byte[] saida = new byte[blocos * hLen];
        for (int i = 1; i <= blocos; i++)
        {
            byte[] primeiro = new byte[salt.Length + 4];
            Array.Copy(salt, 0, primeiro, 0, salt.Length);
            primeiro[salt.Length] = (byte)(i >> 24);
            primeiro[salt.Length + 1] = (byte)(i >> 16);
            primeiro[salt.Length + 2] = (byte)(i >> 8);
            primeiro[salt.Length + 3] = (byte)i;
            byte[] u;
            byte[] t;
            using (HMACSHA256 hmac = new HMACSHA256(senha))
            {
                u = hmac.ComputeHash(primeiro);
                t = (byte[])u.Clone();
                for (int j = 1; j < iteracoes; j++)
                {
                    u = hmac.ComputeHash(u);
                    for (int k = 0; k < hLen; k++) t[k] ^= u[k];
                }
            }
            Array.Copy(t, 0, saida, (i - 1) * hLen, hLen);
        }
        byte[] resultado = new byte[tam];
        Array.Copy(saida, 0, resultado, 0, tam);
        return resultado;
    }

    static bool IguaisTempoConstante(byte[] a, byte[] b)
    {
        if (a == null || b == null || a.Length != b.Length) return false;
        int diff = 0;
        for (int i = 0; i < a.Length; i++) diff |= a[i] ^ b[i];
        return diff == 0;
    }

    static byte[] DescriptografarPayload()
    {
        Assembly asm = Assembly.GetExecutingAssembly();
        byte[] pacote;
        using (Stream s = asm.GetManifestResourceStream("payload.enc"))
        {
            if (s == null) throw new InvalidOperationException("recurso payload.enc ausente");
            using (MemoryStream ms = new MemoryStream())
            {
                s.CopyTo(ms);
                pacote = ms.ToArray();
            }
        }
        if (pacote.Length < 84) throw new InvalidDataException("payload invalido/truncado");
        if (pacote[0] != (byte)'G' || pacote[1] != (byte)'G' || pacote[2] != (byte)'M' || pacote[3] != (byte)'1')
            throw new InvalidDataException("cabecalho do payload invalido");

        byte[] salt = new byte[16];
        byte[] iv = new byte[16];
        byte[] mac = new byte[32];
        Array.Copy(pacote, 4, salt, 0, 16);
        Array.Copy(pacote, 20, iv, 0, 16);
        Array.Copy(pacote, 36, mac, 0, 32);
        int ctLen = pacote.Length - 68;
        byte[] ct = new byte[ctLen];
        Array.Copy(pacote, 68, ct, 0, ctLen);

        byte[] senha = Encoding.UTF8.GetBytes(Pass());
        byte[] dk = Pbkdf2Sha256(senha, salt, Iteracoes, 64);
        byte[] encKey = new byte[32];
        byte[] macKey = new byte[32];
        Array.Copy(dk, 0, encKey, 0, 32);
        Array.Copy(dk, 32, macKey, 0, 32);

        byte[] autenticado = new byte[4 + 16 + 16 + ctLen];
        Array.Copy(pacote, 0, autenticado, 0, 4);
        Array.Copy(salt, 0, autenticado, 4, 16);
        Array.Copy(iv, 0, autenticado, 20, 16);
        Array.Copy(ct, 0, autenticado, 36, ctLen);
        byte[] esperado;
        using (HMACSHA256 h = new HMACSHA256(macKey)) esperado = h.ComputeHash(autenticado);
        if (!IguaisTempoConstante(mac, esperado))
            throw new CryptographicException("payload corrompido ou adulterado (HMAC invalido)");

        using (Aes aes = Aes.Create())
        {
            aes.KeySize = 256;
            aes.Mode = CipherMode.CBC;
            aes.Padding = PaddingMode.PKCS7;
            aes.Key = encKey;
            aes.IV = iv;
            using (ICryptoTransform dec = aes.CreateDecryptor())
            {
                return dec.TransformFinalBlock(ct, 0, ct.Length);
            }
        }
    }

    static int Extrair(byte[] zipBytes, string destino)
    {
        int total = 0;
        string raiz = destino.EndsWith(Path.DirectorySeparatorChar.ToString()) ? destino : destino + Path.DirectorySeparatorChar;
        using (MemoryStream ms = new MemoryStream(zipBytes))
        using (ZipArchive zip = new ZipArchive(ms, ZipArchiveMode.Read))
        {
            foreach (ZipArchiveEntry e in zip.Entries)
            {
                string nome = e.FullName.Replace('\\', '/');
                if (nome.EndsWith("/")) continue;
                if (!nome.StartsWith(Prefixo)) throw new InvalidDataException("entrada fora do prefixo esperado: " + nome);
                string rel = nome.Substring(Prefixo.Length);
                if (rel.Length == 0 || rel.StartsWith("/") || rel.Contains("..") || Path.IsPathRooted(rel))
                    throw new InvalidDataException("caminho invalido no pacote: " + nome);
                string alvo = Path.GetFullPath(Path.Combine(destino, rel.Replace('/', Path.DirectorySeparatorChar)));
                if (!alvo.StartsWith(raiz, StringComparison.OrdinalIgnoreCase))
                    throw new InvalidDataException("caminho fora do destino: " + nome);
                string pasta = Path.GetDirectoryName(alvo);
                if (!string.IsNullOrEmpty(pasta)) Directory.CreateDirectory(pasta);
                using (Stream entrada = e.Open())
                using (FileStream saida = new FileStream(alvo, FileMode.Create, FileAccess.Write, FileShare.None))
                {
                    byte[] buf = new byte[81920];
                    int lidos;
                    while ((lidos = entrada.Read(buf, 0, buf.Length)) > 0) saida.Write(buf, 0, lidos);
                }
                total++;
            }
        }
        return total;
    }

    static int ConferirManifesto(string destino)
    {
        string manifesto = Path.Combine(destino, "ARQUIVOS.sha256");
        if (!File.Exists(manifesto)) throw new FileNotFoundException("ARQUIVOS.sha256 ausente na extracao");
        string[] linhas = File.ReadAllLines(manifesto, Encoding.UTF8);
        int n = 0;
        using (SHA256 sha = SHA256.Create())
        {
            foreach (string linha in linhas)
            {
                if (linha.Trim().Length == 0) continue;
                int sep = linha.IndexOf("  ", StringComparison.Ordinal);
                if (sep != 64) throw new InvalidDataException("linha invalida em ARQUIVOS.sha256");
                string esperado = linha.Substring(0, 64).ToLowerInvariant();
                string rel = linha.Substring(66);
                string arq = Path.Combine(destino, rel.Replace('/', Path.DirectorySeparatorChar));
                if (!File.Exists(arq)) throw new FileNotFoundException("arquivo do manifesto ausente: " + rel);
                byte[] hash;
                using (FileStream fs = File.OpenRead(arq)) hash = sha.ComputeHash(fs);
                string obtido = BitConverter.ToString(hash).Replace("-", "").ToLowerInvariant();
                if (obtido != esperado) throw new InvalidDataException("hash divergente: " + rel);
                n++;
            }
        }
        if (n == 0) throw new InvalidDataException("ARQUIVOS.sha256 vazio");
        return n;
    }

    static int ExecutarPosInstalacao(string destino, bool atalhos, bool silencioso)
    {
        string ps = Path.Combine(Environment.SystemDirectory, @"WindowsPowerShell\v1.0\powershell.exe");
        if (!File.Exists(ps)) ps = "powershell.exe";
        string script = Path.Combine(destino, "instalar.ps1");
        if (!File.Exists(script)) throw new FileNotFoundException("instalar.ps1 ausente na extracao");
        string extra = atalhos ? "-Atalhos -SemPausa" : "-Verificar -SemPausa";
        ProcessStartInfo psi = new ProcessStartInfo();
        psi.FileName = ps;
        psi.Arguments = "-NoProfile -ExecutionPolicy Bypass -File \"" + script + "\" " + extra;
        psi.UseShellExecute = false;
        psi.WorkingDirectory = destino;
        using (Process p = Process.Start(psi))
        {
            p.WaitForExit();
            return p.ExitCode;
        }
    }
}
